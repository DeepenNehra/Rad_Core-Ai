/**
 * Browser-side NIfTI-1 / NIfTI-2 (.nii / .nii.gz) parser and 4-panel MRI slice extractor.
 * Generates 4 side-by-side radiological PNG views either across up to 4 co-registered
 * MRI sequences (FLAIR, T1, T1ce, T2) OR across multi-planar slices of a single 3D volume.
 */

export interface MriSlicePanel {
  id: string;
  title: string;
  subtitle: string;
  dataUrl: string;
}

interface ParsedNiftiVolume {
  dims: [number, number, number];
  data: Float32Array;
  sequenceTag: string;
  filename: string;
}

export function detectMriSequenceTag(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.includes('flair')) return 'T2-FLAIR';
  if (lower.includes('t1ce') || lower.includes('t1gd') || lower.includes('t1_c') || lower.includes('post')) {
    return 'T1ce (Post-Contrast)';
  }
  if (/\bt1\b|_t1\b/.test(lower)) return 'T1-Weighted';
  if (/\bt2\b|_t2\b/.test(lower)) return 'T2-Weighted';
  if (lower.includes('dwi')) return 'DWI';
  if (lower.includes('adc')) return 'ADC';
  return 'MRI Volume';
}

export function sequencePriority(filename: string): number {
  const lower = filename.toLowerCase();
  if (lower.includes('flair')) return 0;
  if (lower.includes('t1ce') || lower.includes('t1gd')) return 1;
  if (lower.includes('t2')) return 2;
  if (lower.includes('t1')) return 3;
  return 4;
}

export function isNiftiFile(file: File): boolean {
  return /\.(nii|nii\.gz)$/i.test(file.name);
}

async function gunzipIfNeeded(file: File): Promise<ArrayBuffer> {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  const isGzip = (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) || /\.gz$/i.test(file.name);
  if (!isGzip) return buf;

  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Browser DecompressionStream is unavailable for .nii.gz decompression.');
  }
  const ds = new DecompressionStream('gzip');
  const stream = new Blob([buf]).stream().pipeThrough(ds);
  return await new Response(stream).arrayBuffer();
}

function readTypedVoxelArray(
  buffer: ArrayBuffer,
  offset: number,
  count: number,
  datatype: number,
  littleEndian: boolean,
  slope: number,
  inter: number
): Float32Array {
  const view = new DataView(buffer);
  const out = new Float32Array(count);
  const validSlope = Number.isFinite(slope) && slope !== 0 && slope !== 1 ? slope : 1;
  const validInter = Number.isFinite(inter) && inter !== 0 ? inter : 0;

  for (let i = 0; i < count; i++) {
    let val = 0;
    switch (datatype) {
      case 2: // uint8
        val = view.getUint8(offset + i);
        break;
      case 4: // int16
        val = view.getInt16(offset + i * 2, littleEndian);
        break;
      case 8: // int32
        val = view.getInt32(offset + i * 4, littleEndian);
        break;
      case 16: // float32
        val = view.getFloat32(offset + i * 4, littleEndian);
        break;
      case 64: // float64
        val = view.getFloat64(offset + i * 8, littleEndian);
        break;
      case 256: // int8
        val = view.getInt8(offset + i);
        break;
      case 512: // uint16
        val = view.getUint16(offset + i * 2, littleEndian);
        break;
      case 768: // uint32
        val = view.getUint32(offset + i * 4, littleEndian);
        break;
      default:
        throw new Error(`Unsupported NIfTI datatype code: ${datatype}`);
    }
    out[i] = Number.isFinite(val) ? val * validSlope + validInter : 0;
  }

  return out;
}

async function parseNiftiFile(file: File): Promise<ParsedNiftiVolume> {
  const buffer = await gunzipIfNeeded(file);
  if (buffer.byteLength < 348) {
    throw new Error(`Invalid NIfTI file (${file.name}): too small.`);
  }

  const view = new DataView(buffer);
  const leSize = view.getInt32(0, true);
  const beSize = view.getInt32(0, false);

  let littleEndian = true;
  let hdrSize = leSize;
  if (leSize === 348 || leSize === 540) {
    littleEndian = true;
    hdrSize = leSize;
  } else if (beSize === 348 || beSize === 540) {
    littleEndian = false;
    hdrSize = beSize;
  } else {
    throw new Error(`Unrecognized NIfTI header signature in ${file.name}.`);
  }

  let nx = 1;
  let ny = 1;
  let nz = 1;
  let datatype = 16;
  let voxOffset = 352;
  let slope = 1;
  let inter = 0;

  if (hdrSize === 348) {
    nx = Math.max(1, view.getInt16(42, littleEndian));
    ny = Math.max(1, view.getInt16(44, littleEndian));
    nz = Math.max(1, view.getInt16(46, littleEndian));
    datatype = view.getInt16(70, littleEndian);
    voxOffset = Math.max(348, Math.round(view.getFloat32(108, littleEndian)) || 352);
    slope = view.getFloat32(112, littleEndian);
    inter = view.getFloat32(116, littleEndian);
  } else {
    datatype = view.getInt16(12, littleEndian);
    nx = Math.max(1, Number(view.getBigInt64(24, littleEndian)));
    ny = Math.max(1, Number(view.getBigInt64(32, littleEndian)));
    nz = Math.max(1, Number(view.getBigInt64(40, littleEndian)));
    voxOffset = Math.max(540, Number(view.getBigInt64(168, littleEndian)) || 544);
    slope = view.getFloat64(176, littleEndian);
    inter = view.getFloat64(184, littleEndian);
  }

  const voxelCount = nx * ny * nz;
  const data = readTypedVoxelArray(buffer, voxOffset, voxelCount, datatype, littleEndian, slope, inter);

  return {
    dims: [nx, ny, nz],
    data,
    sequenceTag: detectMriSequenceTag(file.name),
    filename: file.name,
  };
}

function selectPeakAxialSlice(vol: ParsedNiftiVolume): number {
  const [nx, ny, nz] = vol.dims;
  if (nz <= 1) return 0;

  const zStart = Math.floor(nz * 0.15);
  const zEnd = Math.max(zStart + 1, Math.ceil(nz * 0.85));

  let globalMin = Infinity;
  let globalMax = -Infinity;
  for (let i = 0; i < vol.data.length; i += 4) {
    const v = vol.data[i];
    if (v < globalMin) globalMin = v;
    if (v > globalMax) globalMax = v;
  }
  const fgThresh = globalMin + 0.06 * Math.max(1e-6, globalMax - globalMin);

  let bestZ = Math.floor(nz / 2);
  let bestScore = -1;
  const stride = nx * ny;

  for (let z = zStart; z < zEnd; z++) {
    const base = z * stride;
    let fgCount = 0;
    let sum = 0;
    let sumSq = 0;
    let maxVal = globalMin;

    for (let i = 0; i < stride; i += 2) {
      const v = vol.data[base + i];
      if (v > fgThresh) {
        fgCount++;
        sum += v;
        sumSq += v * v;
        if (v > maxVal) maxVal = v;
      }
    }

    if (fgCount < 12) continue;
    const mean = sum / fgCount;
    const variance = Math.max(0, sumSq / fgCount - mean * mean);
    const std = Math.sqrt(variance);
    const score = 0.45 * (fgCount / (stride * 0.5)) + 0.3 * (maxVal / (globalMax || 1)) + 0.25 * (std / (globalMax || 1));

    if (score > bestScore) {
      bestScore = score;
      bestZ = z;
    }
  }

  return bestZ;
}

function renderPlaneToDataUrl(
  vol: ParsedNiftiVolume,
  plane: 'axial' | 'coronal' | 'sagittal',
  index: number
): string {
  const [nx, ny, nz] = vol.dims;
  let width = nx;
  let height = ny;

  if (plane === 'coronal') {
    width = nx;
    height = nz;
  } else if (plane === 'sagittal') {
    width = ny;
    height = nz;
  }

  const sliceVals = new Float32Array(width * height);
  const fgVals: number[] = [];

  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      let x = 0;
      let y = 0;
      let z = 0;
      if (plane === 'axial') {
        x = c;
        y = height - 1 - r;
        z = Math.min(nz - 1, Math.max(0, index));
      } else if (plane === 'coronal') {
        x = c;
        y = Math.min(ny - 1, Math.max(0, index));
        z = height - 1 - r;
      } else {
        x = Math.min(nx - 1, Math.max(0, index));
        y = width - 1 - c;
        z = height - 1 - r;
      }
      const val = vol.data[x + y * nx + z * nx * ny];
      sliceVals[r * width + c] = val;
      if (val > 0) fgVals.push(val);
    }
  }

  let lo = 0;
  let hi = 1;
  if (fgVals.length > 16) {
    fgVals.sort((a, b) => a - b);
    lo = fgVals[Math.floor(fgVals.length * 0.01)] ?? 0;
    hi = fgVals[Math.floor(fgVals.length * 0.992)] ?? fgVals[fgVals.length - 1];
  } else {
    let minV = Infinity;
    let maxV = -Infinity;
    for (let i = 0; i < sliceVals.length; i++) {
      if (sliceVals[i] < minV) minV = sliceVals[i];
      if (sliceVals[i] > maxV) maxV = sliceVals[i];
    }
    lo = minV;
    hi = maxV;
  }
  const span = Math.max(1e-6, hi - lo);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const imgData = ctx.createImageData(width, height);
  const px = imgData.data;

  for (let i = 0; i < sliceVals.length; i++) {
    const norm = Math.max(0, Math.min(255, Math.round(((sliceVals[i] - lo) / span) * 255)));
    const p = i * 4;
    px[p] = norm;
    px[p + 1] = norm;
    px[p + 2] = norm;
    px[p + 3] = 255;
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/png');
}

/**
 * Builds at least 4 side-by-side MRI slice images from 1..N uploaded NIfTI files.
 * - Multiple sequences (e.g. FLAIR, T1, T1ce, T2): renders the matched peak axial slice per sequence.
 * - Single 3D volume: renders 4 views (Axial Lower, Axial Peak, Coronal Mid, Sagittal Mid).
 */
export async function buildFourMriSlicePanels(files: File[]): Promise<MriSlicePanel[]> {
  const niftiFiles = files.filter(isNiftiFile).sort((a, b) => sequencePriority(a.name) - sequencePriority(b.name));
  if (niftiFiles.length === 0) return [];

  const parsedVolumes = await Promise.all(niftiFiles.slice(0, 4).map((f) => parseNiftiFile(f)));
  const primary = parsedVolumes[0];
  const peakZ = selectPeakAxialSlice(primary);
  const [nx, ny, nz] = primary.dims;

  const panels: MriSlicePanel[] = [];

  if (parsedVolumes.length >= 2) {
    parsedVolumes.forEach((vol, idx) => {
      const zSlice = Math.min(vol.dims[2] - 1, Math.round((peakZ / Math.max(1, nz - 1)) * (vol.dims[2] - 1)));
      panels.push({
        id: `seq-${idx}-${vol.sequenceTag}`,
        title: vol.sequenceTag,
        subtitle: `Axial Z=${zSlice + 1}/${vol.dims[2]}`,
        dataUrl: renderPlaneToDataUrl(vol, 'axial', zSlice),
      });
    });

    // Ensure at least 4 side-by-side images if only 2 or 3 sequence files were provided
    if (panels.length < 4) {
      const coronalIdx = Math.floor(ny * 0.5);
      panels.push({
        id: 'extra-coronal',
        title: `${primary.sequenceTag} · Coronal`,
        subtitle: `Y=${coronalIdx + 1}/${ny}`,
        dataUrl: renderPlaneToDataUrl(primary, 'coronal', coronalIdx),
      });
    }
    if (panels.length < 4) {
      const sagittalIdx = Math.floor(nx * 0.5);
      panels.push({
        id: 'extra-sagittal',
        title: `${primary.sequenceTag} · Sagittal`,
        subtitle: `X=${sagittalIdx + 1}/${nx}`,
        dataUrl: renderPlaneToDataUrl(primary, 'sagittal', sagittalIdx),
      });
    }
  } else {
    const lowZ = Math.max(0, Math.min(nz - 1, Math.round(peakZ * 0.72)));
    const coronalY = Math.floor(ny * 0.5);
    const sagittalX = Math.floor(nx * 0.5);

    panels.push(
      {
        id: 'axial-low',
        title: `${primary.sequenceTag} · Axial Inf.`,
        subtitle: `Slice Z=${lowZ + 1}/${nz}`,
        dataUrl: renderPlaneToDataUrl(primary, 'axial', lowZ),
      },
      {
        id: 'axial-peak',
        title: `${primary.sequenceTag} · Axial Peak`,
        subtitle: `Slice Z=${peakZ + 1}/${nz}`,
        dataUrl: renderPlaneToDataUrl(primary, 'axial', peakZ),
      },
      {
        id: 'coronal-mid',
        title: `${primary.sequenceTag} · Coronal`,
        subtitle: `Slice Y=${coronalY + 1}/${ny}`,
        dataUrl: renderPlaneToDataUrl(primary, 'coronal', coronalY),
      },
      {
        id: 'sagittal-mid',
        title: `${primary.sequenceTag} · Sagittal`,
        subtitle: `Slice X=${sagittalX + 1}/${nx}`,
        dataUrl: renderPlaneToDataUrl(primary, 'sagittal', sagittalX),
      }
    );
  }

  return panels.filter((p) => Boolean(p.dataUrl));
}
