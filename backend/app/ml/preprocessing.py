import gzip
import io
import re
import struct
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from PIL import Image

try:
    import pydicom
    HAS_PYDICOM = True
except ImportError:
    HAS_PYDICOM = False


# NIfTI-1 / NIfTI-2 datatype code -> numpy dtype (without endian prefix)
_NIFTI_DTYPES: Dict[int, str] = {
    2: "u1",    # uint8
    4: "i2",    # int16
    8: "i4",    # int32
    16: "f4",   # float32
    64: "f8",   # float64
    256: "i1",  # int8
    512: "u2",  # uint16
    768: "u4",  # uint32
}

_NRRD_DTYPES: Dict[str, str] = {
    "signed char": "i1",
    "int8": "i1",
    "int8_t": "i1",
    "uchar": "u1",
    "unsigned char": "u1",
    "uint8": "u1",
    "uint8_t": "u1",
    "short": "i2",
    "int16": "i2",
    "int16_t": "i2",
    "ushort": "u2",
    "unsigned short": "u2",
    "uint16": "u2",
    "uint16_t": "u2",
    "int": "i4",
    "int32": "i4",
    "int32_t": "i4",
    "uint": "u4",
    "unsigned int": "u4",
    "uint32": "u4",
    "uint32_t": "u4",
    "float": "f4",
    "float32": "f4",
    "double": "f8",
    "float64": "f8",
}


def extract_dicom_metadata(dcm: Any) -> Dict[str, Any]:
    """Extracts clinical patient metadata and technical exposure parameters from a DICOM dataset."""
    meta: Dict[str, Any] = {
        "patient_id": getattr(dcm, "PatientID", "PT-UNKNOWN"),
        "patient_name": str(getattr(dcm, "PatientName", "ANONYMOUS")),
        "gender": getattr(dcm, "PatientSex", "Unknown"),
        "modality": getattr(dcm, "Modality", "CR"),
        "study_date": getattr(dcm, "StudyDate", ""),
        "photometric_interpretation": getattr(dcm, "PhotometricInterpretation", "MONOCHROME2"),
        "kvp": getattr(dcm, "KVP", 120.0),
        "tube_current_ma": getattr(dcm, "XRayTubeCurrent", 320.0),
        "exposure_time_ms": getattr(dcm, "ExposureTime", 4.0),
    }

    raw_age = getattr(dcm, "PatientAge", None)
    if raw_age:
        age_match = re.search(r"\d+", str(raw_age))
        if age_match:
            meta["age"] = int(age_match.group())
    else:
        meta["age"] = None

    return meta


def _infer_sequence_hint(filename: str) -> Optional[str]:
    """Infers MRI / CT protocol sequence from standard research/clinical filenames (e.g. BraTS)."""
    lower = filename.lower()
    if "flair" in lower:
        return "T2-FLAIR"
    if "t1ce" in lower or "t1gd" in lower or "t1_c" in lower or "post" in lower:
        return "T1 Post-Contrast (Gadolinium)"
    if "t1" in lower:
        return "T1-Weighted"
    if "t2" in lower:
        return "T2-Weighted"
    if "dwi" in lower or "adc" in lower:
        return "Diffusion-Weighted (DWI / ADC)"
    if "swi" in lower:
        return "Susceptibility-Weighted (SWI)"
    return None


def _percentile_window_uint8(arr: np.ndarray, low_pct: float = 0.5, high_pct: float = 99.6) -> np.ndarray:
    """Robustly stretches dynamic range to uint8 [0, 255] ignoring background & extreme outliers."""
    arr_f = np.nan_to_num(arr.astype(np.float32), nan=0.0, posinf=0.0, neginf=0.0)
    nonzero = arr_f[arr_f > (np.min(arr_f) + 1e-6)]
    if nonzero.size > 64:
        lo = float(np.percentile(nonzero, low_pct))
        hi = float(np.percentile(nonzero, high_pct))
    else:
        lo = float(np.min(arr_f))
        hi = float(np.max(arr_f))

    if hi <= lo:
        lo = float(np.min(arr_f))
        hi = float(np.max(arr_f))
    if hi <= lo:
        return np.zeros(arr_f.shape, dtype=np.uint8)

    clipped = np.clip((arr_f - lo) / (hi - lo), 0.0, 1.0)
    return (clipped * 255.0).astype(np.uint8)


def _select_best_volume_slice(vol: np.ndarray, z_axis: int = 2) -> Tuple[np.ndarray, int, int]:
    """
    Selects the most diagnostically informative 2D slice from a 3D volumetric MRI/CT tensor
    by balancing foreground tissue area, peak hyperintensity (e.g., FLAIR lesion contrast),
    and structural variance inside the central 18%-84% anatomical span.
    """
    if vol.ndim > 3:
        vol = vol[..., 0]
    if z_axis != 2:
        vol = np.moveaxis(vol, z_axis, 2)

    nx, ny, nz = vol.shape
    if nz <= 1:
        return vol[:, :, 0], 0, max(1, nz)

    z_start = max(0, int(nz * 0.18))
    z_end = min(nz, max(z_start + 1, int(nz * 0.84)))

    global_min = float(np.min(vol))
    global_max = float(np.max(vol))
    fg_thresh = global_min + 0.06 * max(1e-6, global_max - global_min)

    candidates = range(z_start, z_end)
    areas, p99s, stds = [], [], []
    for z in candidates:
        sl = vol[:, :, z].astype(np.float32)
        fg = sl[sl > fg_thresh]
        area = float(fg.size) / float(max(1, nx * ny))
        p99 = float(np.percentile(fg, 99.0)) if fg.size > 16 else global_min
        std = float(np.std(fg)) if fg.size > 16 else 0.0
        areas.append(area)
        p99s.append(p99)
        stds.append(std)

    max_area = max(areas) or 1.0
    max_p99 = max(p99s) or 1.0
    max_std = max(stds) or 1.0

    best_idx = z_start
    best_score = -1.0
    for offset, z in enumerate(candidates):
        score = (
            0.40 * (areas[offset] / max_area)
            + 0.35 * (p99s[offset] / max_p99)
            + 0.25 * (stds[offset] / max_std)
        )
        if score > best_score:
            best_score = score
            best_idx = z

    return vol[:, :, best_idx], int(best_idx), int(nz)


def _decode_nifti_volume(file_bytes: bytes, filename: str) -> Tuple[np.ndarray, Dict[str, Any]]:
    """
    Zero-dependency parser for NIfTI-1 & NIfTI-2 (.nii and .nii.gz) 3D/4D medical volumes.
    Returns the full 3D float32 volume and metadata.
    """
    raw = file_bytes
    if raw[:2] == b"\x1f\x8b" or filename.lower().endswith(".gz"):
        raw = gzip.decompress(raw)

    if len(raw) < 348:
        raise ValueError("File is too small to be a valid NIfTI header.")

    le_size = struct.unpack("<i", raw[0:4])[0]
    be_size = struct.unpack(">i", raw[0:4])[0]
    if le_size in (348, 540):
        endian = "<"
        hdr_size = le_size
    elif be_size in (348, 540):
        endian = ">"
        hdr_size = be_size
    else:
        raise ValueError("Unrecognized NIfTI header signature (expected NIfTI-1 or NIfTI-2).")

    if hdr_size == 348:
        dims = struct.unpack(f"{endian}8h", raw[40:56])
        datatype_code, bitpix = struct.unpack(f"{endian}2h", raw[70:74])
        pixdim = struct.unpack(f"{endian}8f", raw[76:108])
        vox_offset = int(struct.unpack(f"{endian}f", raw[108:112])[0]) or 352
        scl_slope, scl_inter = struct.unpack(f"{endian}2f", raw[112:120])
        magic = raw[344:348].decode("ascii", errors="ignore").strip("\x00")
    else:
        datatype_code, bitpix = struct.unpack(f"{endian}2h", raw[12:16])
        dims = struct.unpack(f"{endian}8q", raw[16:80])
        pixdim = struct.unpack(f"{endian}8d", raw[104:168])
        vox_offset = int(struct.unpack(f"{endian}q", raw[168:176])[0]) or 544
        scl_slope, scl_inter = struct.unpack(f"{endian}2d", raw[176:192])
        magic = raw[4:8].decode("ascii", errors="ignore").strip("\x00")

    ndim = max(1, min(7, int(dims[0])))
    shape = tuple(max(1, int(dims[i + 1])) for i in range(ndim))

    if datatype_code not in _NIFTI_DTYPES:
        raise ValueError(f"Unsupported NIfTI datatype code: {datatype_code} (bitpix={bitpix}).")

    np_dtype = np.dtype(f"{endian}{_NIFTI_DTYPES[datatype_code]}")
    expected_voxels = int(np.prod(shape))
    payload = raw[vox_offset : vox_offset + expected_voxels * np_dtype.itemsize]
    if len(payload) < expected_voxels * np_dtype.itemsize:
        raise ValueError("Truncated NIfTI voxel payload.")

    arr = np.frombuffer(payload, dtype=np_dtype).reshape(shape, order="F").astype(np.float32)
    if np.isfinite(scl_slope) and scl_slope not in (0.0, 1.0):
        arr = arr * float(scl_slope)
    if np.isfinite(scl_inter) and scl_inter != 0.0:
        arr = arr + float(scl_inter)
    if arr.ndim > 3:
        arr = arr[..., 0]

    seq_hint = _infer_sequence_hint(filename)
    spacing = tuple(round(float(pixdim[i]), 2) for i in range(1, min(4, len(pixdim))) if pixdim[i] > 0)

    nifti_meta: Dict[str, Any] = {
        "format": f"NIfTI ({magic or 'n+1'})",
        "is_volumetric": True,
        "volume_shape": [int(x) for x in shape[:3]],
        "voxel_spacing_mm": list(spacing) if spacing else None,
        "sequence": seq_hint,
        "contrast": bool(seq_hint and "Contrast" in seq_hint),
        "slice_thickness": spacing[2] if len(spacing) >= 3 else 1.0,
    }
    return arr, nifti_meta


def _decode_nifti_bytes(file_bytes: bytes, filename: str) -> Tuple[np.ndarray, Dict[str, Any]]:
    """Extracts canonical best axial 2D slice from a NIfTI volume."""
    arr, nifti_meta = _decode_nifti_volume(file_bytes, filename)
    if arr.ndim == 2:
        slice_2d, best_z, total_z = arr, 0, 1
    else:
        slice_2d, best_z, total_z = _select_best_volume_slice(arr, z_axis=2)

    slice_2d = np.rot90(slice_2d, k=1)
    nifti_meta["selected_slice"] = best_z + 1
    nifti_meta["total_slices"] = total_z
    return slice_2d, nifti_meta


def _decode_nrrd_bytes(file_bytes: bytes, filename: str) -> Tuple[np.ndarray, Dict[str, Any]]:
    """Parses raw/gzip NRRD volumetric medical scans (3D Slicer / MSD)."""
    sep_idx = file_bytes.find(b"\n\n")
    sep_len = 2
    crlf_idx = file_bytes.find(b"\r\n\r\n")
    if crlf_idx != -1 and (sep_idx == -1 or crlf_idx < sep_idx):
        sep_idx = crlf_idx
        sep_len = 4
    if sep_idx == -1:
        raise ValueError("Invalid NRRD header: missing blank separator line.")

    header_text = file_bytes[:sep_idx].decode("ascii", errors="ignore")
    data_bytes = file_bytes[sep_idx + sep_len :]

    fields: Dict[str, str] = {}
    for line in header_text.splitlines():
        if ":" in line and not line.startswith("#"):
            k, v = line.split(":", 1)
            fields[k.strip().lower()] = v.strip()

    type_name = fields.get("type", "float").lower()
    if type_name not in _NRRD_DTYPES:
        raise ValueError(f"Unsupported NRRD scalar type: {type_name}")

    sizes = [int(x) for x in fields.get("sizes", "").split()]
    if len(sizes) < 2:
        raise ValueError("Invalid NRRD sizes specification.")

    encoding = fields.get("encoding", "raw").lower()
    if encoding in ("gzip", "gz"):
        data_bytes = gzip.decompress(data_bytes)
    elif encoding != "raw":
        raise ValueError(f"Unsupported NRRD encoding '{encoding}' (expected raw or gzip).")

    endian_str = "<" if fields.get("endian", "little").lower() != "big" else ">"
    np_dtype = np.dtype(f"{endian_str}{_NRRD_DTYPES[type_name]}")
    expected = int(np.prod(sizes))
    arr = np.frombuffer(data_bytes[: expected * np_dtype.itemsize], dtype=np_dtype).reshape(tuple(sizes), order="F").astype(np.float32)

    if arr.ndim == 2:
        slice_2d, best_z, total_z = arr, 0, 1
    else:
        slice_2d, best_z, total_z = _select_best_volume_slice(arr, z_axis=2)

    slice_2d = np.rot90(slice_2d, k=1)
    seq_hint = _infer_sequence_hint(filename)
    return slice_2d, {
        "format": "NRRD Volumetric",
        "is_volumetric": True,
        "volume_shape": [int(x) for x in sizes[:3]],
        "selected_slice": best_z + 1,
        "total_slices": total_z,
        "sequence": seq_hint,
        "contrast": bool(seq_hint and "Contrast" in seq_hint),
    }


def _finalize_slice_output(
    pixel_array: np.ndarray,
    metadata: Dict[str, Any],
    invert_monochrome1: bool = False,
) -> Tuple[np.ndarray, Image.Image, Dict[str, Any]]:
    """Normalizes 2D diagnostic array to displayable RGB PIL image and [0, 1] model tensor."""
    if invert_monochrome1:
        pixel_array = np.amax(pixel_array) - pixel_array
        metadata["photometric_interpretation"] = "MONOCHROME2 (Corrected)"

    norm_255 = _percentile_window_uint8(pixel_array)
    pil_img = Image.fromarray(norm_255).convert("RGB")

    # Upscale compact MRI/CT matrices (e.g. 240x240 BraTS) so spatial bounding boxes stay crisp
    w, h = pil_img.size
    if max(w, h) < 720:
        scale_up = 720.0 / float(max(w, h))
        pil_img = pil_img.resize(
            (max(1, int(round(w * scale_up))), max(1, int(round(h * scale_up)))),
            Image.Resampling.LANCZOS,
        )
    elif max(w, h) > 1024:
        pil_img.thumbnail((1024, 1024), Image.Resampling.LANCZOS)

    norm_array = np.array(pil_img.convert("L"), dtype=np.float32) / 255.0
    return norm_array, pil_img, metadata


def load_and_preprocess_image(
    file_bytes: bytes,
    filename: str
) -> Tuple[np.ndarray, Image.Image, Dict[str, Any]]:
    """
    Master Multimodal Ingestion & Preprocessing Engine.
    Supports DICOM (.dcm, .dicom, .ima), NIfTI (.nii, .nii.gz), NRRD (.nrrd),
    16-bit TIFF (.tif, .tiff), and standard rasters (.png, .jpg, .jpeg, .webp, .bmp).
    """
    lower_name = filename.lower()
    metadata: Dict[str, Any] = {
        "filename": filename,
        "format": "UNKNOWN",
        "original_size": (0, 0),
        "is_dicom": False,
        "is_volumetric": False,
        "patient_id": "PT-UNKNOWN",
        "age": None,
        "gender": "Unknown",
        "photometric_interpretation": "MONOCHROME2",
    }

    # 1. NIfTI Volumetric MRI/CT (.nii, .nii.gz)
    if lower_name.endswith((".nii", ".nii.gz")):
        slice_2d, nii_meta = _decode_nifti_bytes(file_bytes, filename)
        metadata.update(nii_meta)
        metadata["original_size"] = (int(slice_2d.shape[1]), int(slice_2d.shape[0]))
        return _finalize_slice_output(slice_2d, metadata)

    # 2. NRRD Volumetric Scans (.nrrd)
    if lower_name.endswith(".nrrd"):
        slice_2d, nrrd_meta = _decode_nrrd_bytes(file_bytes, filename)
        metadata.update(nrrd_meta)
        metadata["original_size"] = (int(slice_2d.shape[1]), int(slice_2d.shape[0]))
        return _finalize_slice_output(slice_2d, metadata)

    # 3. DICOM Ingestion (.dcm, .dicom, .ima or 'DICM' header magic)
    has_dicm_magic = len(file_bytes) > 132 and file_bytes[128:132] == b"DICM"
    if HAS_PYDICOM and (lower_name.endswith((".dcm", ".dicom", ".ima")) or has_dicm_magic):
        try:
            dcm = pydicom.dcmread(io.BytesIO(file_bytes), force=True)
            if hasattr(dcm, "pixel_array"):
                pixel_array = dcm.pixel_array.astype(np.float32)

                dcm_meta = extract_dicom_metadata(dcm)
                metadata.update(dcm_meta)
                metadata["is_dicom"] = True
                metadata["format"] = "DICOM"

                slope = float(getattr(dcm, "RescaleSlope", 1.0))
                intercept = float(getattr(dcm, "RescaleIntercept", 0.0))
                if slope != 1.0 or intercept != 0.0:
                    pixel_array = pixel_array * slope + intercept

                # Handle multi-frame 3D DICOM stack vs RGB/2D frame
                if pixel_array.ndim == 3 and pixel_array.shape[2] not in (3, 4):
                    metadata["is_volumetric"] = True
                    metadata["volume_shape"] = [int(pixel_array.shape[1]), int(pixel_array.shape[2]), int(pixel_array.shape[0])]
                    slice_2d, best_z, total_z = _select_best_volume_slice(pixel_array, z_axis=0)
                    metadata["selected_slice"] = best_z + 1
                    metadata["total_slices"] = total_z
                    pixel_array = slice_2d
                elif pixel_array.ndim == 3 and pixel_array.shape[2] in (3, 4):
                    pixel_array = np.mean(pixel_array[..., :3], axis=2)

                metadata["original_size"] = (int(pixel_array.shape[1]), int(pixel_array.shape[0]))
                is_mono1 = metadata["photometric_interpretation"] == "MONOCHROME1"
                return _finalize_slice_output(pixel_array, metadata, invert_monochrome1=is_mono1)
        except Exception as e:
            metadata["dicom_error"] = str(e)

    # 4. High-bit TIFF, WebP, BMP, PNG, JPEG Ingestion
    raw_pil = Image.open(io.BytesIO(file_bytes))
    if getattr(raw_pil, "n_frames", 1) > 1:
        mid_frame = raw_pil.n_frames // 2
        metadata["is_volumetric"] = True
        metadata["selected_slice"] = mid_frame + 1
        metadata["total_slices"] = int(raw_pil.n_frames)
        raw_pil.seek(mid_frame)

    metadata["format"] = raw_pil.format or "RASTER"
    metadata["original_size"] = raw_pil.size
    metadata["is_dicom"] = False

    # Preserve 16-bit / float TIFF radiometric depth instead of truncating at 255
    if raw_pil.mode in ("I;16", "I;16B", "I;16L", "I", "F"):
        arr_high = np.array(raw_pil, dtype=np.float32)
        return _finalize_slice_output(arr_high, metadata)

    pil_img = raw_pil.convert("RGB")
    width, height = pil_img.size
    if max(width, height) > 1024:
        pil_img.thumbnail((1024, 1024), Image.Resampling.LANCZOS)

    gray_img = pil_img.convert("L")
    norm_array = np.array(gray_img, dtype=np.float32) / 255.0
    return norm_array, pil_img, metadata


def load_volumetric_brain_3splits(
    file_bytes: bytes,
    filename: str,
) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    """
    Extracts 3 orthogonal anatomical brain splits (Axial, Coronal, Sagittal)
    from a 3D NIfTI (.nii/.nii.gz) MRI volume centered on peak lesion contrast.
    Falls back to a single 2D slice entry for non-NIfTI / 2D inputs.
    """
    lower_name = filename.lower()
    if not lower_name.endswith((".nii", ".nii.gz")):
        norm_arr, pil_img, meta = load_and_preprocess_image(file_bytes, filename)
        return ([{
            "plane": "2D View",
            "slice_idx": meta.get("selected_slice", 1),
            "total_slices": meta.get("total_slices", 1),
            "norm_array": norm_arr,
            "pil_img": pil_img,
        }], meta)

    arr, meta = _decode_nifti_volume(file_bytes, filename)
    meta["filename"] = filename
    meta["is_dicom"] = False
    meta["patient_id"] = "PT-UNKNOWN"
    meta["age"] = None
    meta["gender"] = "Unknown"
    meta["photometric_interpretation"] = "MONOCHROME2"

    if arr.ndim < 3 or min(arr.shape[:3]) < 4:
        sl = np.rot90(arr if arr.ndim == 2 else arr[:, :, 0], k=1)
        meta["original_size"] = (int(sl.shape[1]), int(sl.shape[0]))
        meta["selected_slice"] = 1
        meta["total_slices"] = 1
        norm_arr, pil_img, meta = _finalize_slice_output(sl, meta)
        return ([{
            "plane": "Axial",
            "slice_idx": 1,
            "total_slices": 1,
            "norm_array": norm_arr,
            "pil_img": pil_img,
        }], meta)

    ax_raw, best_z, nz = _select_best_volume_slice(arr, z_axis=2)
    cor_raw, best_y, ny = _select_best_volume_slice(arr, z_axis=1)
    sag_raw, best_x, nx = _select_best_volume_slice(arr, z_axis=0)

    meta["selected_slice"] = best_z + 1
    meta["total_slices"] = nz
    meta["original_size"] = (int(ax_raw.shape[0]), int(ax_raw.shape[1]))

    plane_specs = [
        ("Axial", np.rot90(ax_raw, k=1), best_z + 1, nz),
        ("Coronal", np.rot90(cor_raw, k=1), best_y + 1, ny),
        ("Sagittal", np.rot90(sag_raw, k=1), best_x + 1, nx),
    ]

    splits: List[Dict[str, Any]] = []
    for plane_name, sl_2d, s_idx, s_tot in plane_specs:
        p_norm, p_pil, _ = _finalize_slice_output(sl_2d, dict(meta))
        splits.append({
            "plane": plane_name,
            "slice_idx": s_idx,
            "total_slices": s_tot,
            "norm_array": p_norm,
            "pil_img": p_pil,
        })

    return splits, meta
