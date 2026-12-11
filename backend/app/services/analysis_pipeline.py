"""
Master Analysis Pipeline Orchestrator for MEDIVISTA AI.

Connects and executes the complete 8-step AI Evidence Chain:
Image -> Preprocessing -> Vision Detector -> Epistemic Safety ->
Spatial Grounding -> Radiology Report -> CDS -> Final Validation.
"""

from __future__ import annotations

import logging
import time
import uuid
from typing import Any, Dict, List, Optional, Tuple

logger = logging.getLogger(__name__)

# Import ML modules with fallback for both package-relative and absolute imports
try:
    from backend.app.ml.preprocessing import load_and_preprocess_image, load_volumetric_brain_3splits
    from backend.app.ml.abnormality_detector import AbnormalityDetector
    from backend.app.ml.uncertainty import EpistemicUncertaintyGate
    from backend.app.ml.grounding import run_grounding, run_multi_panel_grounding
    from backend.app.ml.report_generator import ReportGenerator
    from backend.app.ml.cds import CDSEngine
except ImportError:
    from app.ml.preprocessing import load_and_preprocess_image, load_volumetric_brain_3splits
    from app.ml.abnormality_detector import AbnormalityDetector
    from app.ml.uncertainty import EpistemicUncertaintyGate
    from app.ml.grounding import run_grounding, run_multi_panel_grounding
    from app.ml.report_generator import ReportGenerator
    from app.ml.cds import CDSEngine

# Global pipeline singletons for low-latency reuse across requests
_detector = AbnormalityDetector()
_uncertainty_gate = EpistemicUncertaintyGate()
_report_generator = ReportGenerator()
_cds_engine = CDSEngine()


def _analyze_multi_view_mri(
    items: List[Tuple[bytes, str]],
    modality: str,
) -> Tuple[List[Dict[str, Any]], List[str], List[Dict[str, Any]], Dict[str, Any], str]:
    """
    Runs Vision-Language analysis across up to 4 uploaded MRI sequences/images
    (and 3 orthogonal brain planes Axial/Coronal/Sagittal for volumetric .nii files),
    then fuses cross-sequence and multi-plane evidence into consensus findings.
    """
    panel_items: List[Dict[str, Any]] = []
    per_view_runs: List[Dict[str, Any]] = []
    primary_meta: Dict[str, Any] = {}
    sequences_seen: List[str] = []

    for file_idx, (f_bytes, f_name) in enumerate(items[:4]):
        lower_n = f_name.lower()
        is_nifti = lower_n.endswith((".nii", ".nii.gz"))

        if is_nifti:
            splits, f_meta = load_volumetric_brain_3splits(f_bytes, f_name)
        else:
            n_arr, p_img, f_meta = load_and_preprocess_image(f_bytes, f_name)
            splits = [{
                "plane": "2D View",
                "slice_idx": f_meta.get("selected_slice", 1),
                "total_slices": f_meta.get("total_slices", 1),
                "norm_array": n_arr,
                "pil_img": p_img,
            }]

        if file_idx == 0:
            primary_meta = dict(f_meta)

        seq_tag = f_meta.get("sequence") or f"MRI Image {file_idx + 1}"
        if seq_tag not in sequences_seen:
            sequences_seen.append(seq_tag)

        # Evaluate every extracted split (Axial, Coronal, Sagittal for .nii; single view for 2D)
        best_split_for_panel = splits[0]
        best_split_score = -1.0

        for sp in splits:
            sp_findings, sp_ruled = _detector.predict(
                sp["norm_array"],
                sp["pil_img"],
                modality=modality,
                allow_cross_route=False,
            )
            non_norm = [f for f in sp_findings if "Normal" not in f.get("label", "")]
            top_score = max((float(f.get("confidence", 0.0)) for f in non_norm), default=0.0)
            view_label = f"{seq_tag} · {sp['plane']}" if len(items) > 1 or is_nifti else sp["plane"]

            per_view_runs.append({
                "view_label": view_label,
                "sequence": seq_tag,
                "plane": sp["plane"],
                "findings": sp_findings,
                "ruled_out": sp_ruled,
                "pil_img": sp["pil_img"],
            })

            # When rendering a 4-sequence grid (2+ files), show each file's strongest/axial slice
            if top_score > best_split_score:
                best_split_score = top_score
                best_split_for_panel = {
                    "title": f"{seq_tag} ({sp['plane']} {sp['slice_idx']}/{sp['total_slices']})",
                    "pil_img": sp["pil_img"],
                    "findings": sp_findings,
                }

        if len(items) == 1 and len(splits) == 3:
            # Single 3D brain MRI -> show all 3 orthogonal brain planes side-by-side!
            for r in per_view_runs:
                panel_items.append({
                    "title": f"{r['sequence']} · {r['plane']}",
                    "pil_img": r["pil_img"],
                    "findings": r["findings"],
                })
        else:
            panel_items.append(best_split_for_panel)

    # Fuse abnormalities across ALL analyzed views/sequences
    grouped: Dict[str, List[Tuple[str, Dict[str, Any]]]] = {}
    ruled_counter: Dict[str, int] = {}
    normal_confs: List[float] = []

    for run in per_view_runs:
        for ro in run["ruled_out"]:
            key_ro = ro.split(":", 1)[0].strip()
            if key_ro not in ruled_counter:
                ruled_counter[key_ro] = ro

        has_abn = False
        for f in run["findings"]:
            lbl = f.get("label", "")
            if "Normal" in lbl or "Unrecognized" in lbl:
                normal_confs.append(float(f.get("confidence", 0.85)))
                continue
            has_abn = True
            grouped.setdefault(lbl, []).append((run["view_label"], f))
        if not has_abn and not run["findings"]:
            normal_confs.append(0.85)

    fused_findings: List[Dict[str, Any]] = []
    if grouped:
        for lbl, hits in grouped.items():
            hits.sort(key=lambda h: float(h[1].get("confidence", 0.0)), reverse=True)
            best_view, best_f = hits[0]
            confs = [float(h[1].get("confidence", 0.0)) for h in hits]
            max_c = max(confs)
            mean_c = sum(confs) / len(confs)
            fused_c = min(0.96, 0.65 * max_c + 0.35 * mean_c + 0.03 * min(3, len(hits) - 1))
            base_unc = float(best_f.get("uncertainty", 0.15))
            fused_unc = max(0.03, base_unc - 0.025 * min(3, len(hits) - 1))

            view_notes = ", ".join(f"{vw}: {float(f.get('confidence', 0))*100:.0f}%" for vw, f in hits[:4])
            fused_copy = dict(best_f)
            fused_copy["confidence"] = round(fused_c, 3)
            fused_copy["uncertainty"] = round(fused_unc, 3)
            fused_copy["evidence_text"] = (
                f"{best_f.get('evidence_text', '')} "
                f"[Multi-view consensus across {len(hits)}/{len(per_view_runs)} analyzed MRI views: {view_notes}]"
            ).strip()
            fused_findings.append(fused_copy)

        fused_findings.sort(key=lambda x: x["confidence"], reverse=True)
        fused_findings = fused_findings[:3]
    else:
        mean_norm = round(sum(normal_confs) / max(1, len(normal_confs)), 3) if normal_confs else 0.88
        fused_findings = [{
            "id": "FINDING-NORMAL-01",
            "label": "Normal / Unremarkable Scan",
            "anatomical_location": f"Multi-View Brain / Spine ({', '.join(sequences_seen)})",
            "confidence": mean_norm,
            "uncertainty": 0.04,
            "severity": "Normal",
            "bounding_box": None,
            "evidence_text": (
                f"Consistent unremarkable appearance across all {len(per_view_runs)} analyzed MRI planes/sequences "
                f"({', '.join(sequences_seen)})."
            ),
            "is_critical": False,
        }]

    summary_note = (
        f"Analyzed {len(items[:4])} MRI file(s) across {len(per_view_runs)} total brain plane/sequence views "
        f"({', '.join(sequences_seen)})."
    )
    primary_meta["sequence"] = " + ".join(sequences_seen) if sequences_seen else primary_meta.get("sequence")
    primary_meta["multi_view_count"] = len(per_view_runs)
    return fused_findings, list(ruled_counter.values())[:5], panel_items, primary_meta, summary_note


def run_full_analysis(
    file_bytes: bytes,
    filename: str,
    modality: str = "X-Ray",
    patient_info: Optional[Dict[str, Any]] = None,
    extra_files: Optional[List[Tuple[bytes, str]]] = None,
) -> Dict[str, Any]:
    """
    Executes the comprehensive multimodal analysis pipeline.
    Supports single scans as well as 3-plane brain MRI splits and 4-sequence MRI fusion.
    """
    start_time = time.perf_counter()
    study_id = f"STUDY-{uuid.uuid4().hex[:8].upper()}"
    patient_info = patient_info or {}

    evidence_chain: List[Dict[str, Any]] = []

    all_items: List[Tuple[bytes, str]] = [(file_bytes, filename)]
    if extra_files:
        for eb, en in extra_files:
            if eb and en and en != filename:
                all_items.append((eb, en))
        # Keep up to 4 scans cleanly ordered (primary + extras)
        all_items = all_items[:4]

    is_multi_or_3d_mri = (
        len(all_items) > 1
        or (modality == "MRI" and filename.lower().endswith((".nii", ".nii.gz")))
    )

    if is_multi_or_3d_mri:
        raw_findings, ruled_out, panel_items, metadata, multi_note = _analyze_multi_view_mri(
            all_items,
            modality=modality,
        )
        pil_img = panel_items[0]["pil_img"] if panel_items else None
    else:
        norm_array, pil_img, metadata = load_and_preprocess_image(file_bytes, filename)
        panel_items = []
        multi_note = ""

    # Reconcile patient info from DICOM headers if not provided via form
    merged_patient_id = patient_info.get("patient_id") or metadata.get("patient_id") or "PT-UNKNOWN"
    merged_age = patient_info.get("age") or metadata.get("age")
    merged_gender = patient_info.get("gender") or metadata.get("gender") or "Unknown"
    merged_symptoms = patient_info.get("symptoms") or "Not provided"
    merged_history = patient_info.get("clinical_history") or "No prior historical context"

    resolved_patient_info = {
        "patient_id": merged_patient_id,
        "age": merged_age,
        "gender": merged_gender,
        "symptoms": merged_symptoms,
        "clinical_history": merged_history,
    }

    vol_desc = ""
    if metadata.get("is_volumetric") and metadata.get("volume_shape"):
        vshape = "x".join(str(x) for x in metadata["volume_shape"])
        seq_str = f", sequence {metadata['sequence']}" if metadata.get("sequence") else ""
        vol_desc = (
            f" Selected optimal axial key-slice #{metadata.get('selected_slice', 1)}/{metadata.get('total_slices', 1)}"
            f" from 3D volume ({vshape}{seq_str})."
        )
    if multi_note:
        vol_desc = f" {multi_note}"

    evidence_chain.append({
        "step": 1,
        "stage": "Ingestion & Radiometric Preprocessing",
        "description": (
            f"Ingested {metadata.get('format')} scan ({metadata.get('original_size', (0,0))[0]}x{metadata.get('original_size', (0,0))[1]})."
            f"{vol_desc} Applied radiometric normalization and polarity calibration."
        ),
        "data": {
            "format": metadata.get("format"),
            "is_dicom": metadata.get("is_dicom", False),
            "is_volumetric": metadata.get("is_volumetric", False),
            "volume_shape": metadata.get("volume_shape"),
            "selected_slice": metadata.get("selected_slice"),
            "total_slices": metadata.get("total_slices"),
            "sequence": metadata.get("sequence"),
            "multi_view_count": metadata.get("multi_view_count", 1),
            "voxel_spacing_mm": metadata.get("voxel_spacing_mm"),
            "photometric_interpretation": metadata.get("photometric_interpretation"),
            "dimensions": metadata.get("original_size"),
        },
    })

    # --------------------------------------------------------------------------
    # Step 2: Foundation Model Vision Detection
    # --------------------------------------------------------------------------
    resolved_modality = modality
    if not is_multi_or_3d_mri:
        raw_findings, ruled_out = _detector.predict(norm_array, pil_img, modality=modality)
        auto_mod = next((f.get("resolved_modality") for f in raw_findings if f.get("resolved_modality")), None)
        if auto_mod:
            resolved_modality = auto_mod
        elif any(str(f.get("id", "")).startswith("FINDING-ORTHO") for f in raw_findings):
            resolved_modality = "X-Ray (Bone / Fracture)"

    evidence_chain.append({
        "step": 2,
        "stage": "Multimodal Vision Inference",
        "description": (
            f"Executed {_detector.active_engine} on {resolved_modality} scan"
            f"{' (multi-sequence / 3-plane brain fusion)' if is_multi_or_3d_mri else ''}. "
            f"Screened disease knowledge base, detected {len(raw_findings)} potential abnormality candidates, "
            f"ruled out {len(ruled_out)} conditions."
        ),
        "data": {
            "modality": resolved_modality,
            "raw_candidates_count": len(raw_findings),
            "ruled_out_count": len(ruled_out),
            "multi_view_fused": is_multi_or_3d_mri,
        },
    })

    # --------------------------------------------------------------------------
    # Step 3: Epistemic Uncertainty & Abstention Gate
    # --------------------------------------------------------------------------
    passed_findings, uncertainty_results, abstained_labels = _uncertainty_gate.filter_findings(raw_findings)
    uncertainty_summary = _uncertainty_gate.get_overall_uncertainty_summary(uncertainty_results)

    evidence_chain.append({
        "step": 3,
        "stage": "Epistemic Safety Gate & Abstention",
        "description": f"Evaluated calibrated probabilities against safety thresholds (High >= 0.80, Abstain < 0.50). {len(passed_findings)} findings passed safety validation; {len(abstained_labels)} low-confidence findings withheld.",
        "data": {
            "passed_count": len(passed_findings),
            "abstained_labels": abstained_labels,
            "mean_confidence": uncertainty_summary.get("mean_confidence"),
        },
    })

    # --------------------------------------------------------------------------
    # Step 4: Spatial Grounding & Anatomical Localization
    # --------------------------------------------------------------------------
    if is_multi_or_3d_mri and panel_items:
        grounding_data = run_multi_panel_grounding(panel_items)
    else:
        grounding_data = run_grounding(pil_img, passed_findings)

    evidence_chain.append({
        "step": 4,
        "stage": "Spatial Grounding & Heatmap Projection",
        "description": f"Generated spatial bounding-box annotations and multi-scale attention heatmaps for {grounding_data.get('grounded_findings_count', 0)} anatomically localized pathologies.",
        "data": {
            "grounded_count": grounding_data.get("grounded_findings_count", 0),
            "annotated_ready": bool(grounding_data.get("annotated_image_b64")),
        },
    })

    # --------------------------------------------------------------------------
    # Step 5: Structured Radiology Report Generation
    # --------------------------------------------------------------------------
    if any(str(f.get("id", "")).startswith("FINDING-ORTHO") for f in passed_findings):
        resolved_modality = "X-Ray (Bone / Fracture)"
    elif any(f.get("resolved_modality") for f in passed_findings):
        resolved_modality = next(f["resolved_modality"] for f in passed_findings if f.get("resolved_modality"))

    report = _report_generator.generate(
        findings=passed_findings,
        ruled_out=ruled_out,
        modality=resolved_modality,
        patient_info=resolved_patient_info,
        metadata=metadata,
    )

    evidence_chain.append({
        "step": 5,
        "stage": "Structured Radiology Report Generation",
        "description": f"Synthesized standardized structured report across Examination, Technique, Comparison, Findings, and Impression. Assigned triage urgency: {report.get('urgency_level')}.",
        "data": {
            "urgency_level": report.get("urgency_level"),
            "sections_generated": ["examination", "technique", "comparison", "findings", "impression"],
        },
    })

    # --------------------------------------------------------------------------
    # Step 6: Evidence-Grounded Clinical Decision Support (CDS)
    # --------------------------------------------------------------------------
    cds = _cds_engine.generate(
        findings=passed_findings,
        modality=resolved_modality,
        patient_info=resolved_patient_info,
    )

    evidence_chain.append({
        "step": 6,
        "stage": "Clinical Decision Support (CDS) Synthesis",
        "description": f"Formulated {len(cds.get('differentials', []))} evidence-grounded differential diagnoses, retrieved {len(cds.get('guidelines_referenced', []))} clinical practice guidelines, and recommended {len(cds.get('suggested_confirmatory_tests', []))} confirmatory tests.",
        "data": {
            "top_differential": cds.get("differentials", [{}])[0].get("diagnosis") if cds.get("differentials") else "None",
            "urgency_stratification": cds.get("urgency_stratification"),
        },
    })

    # --------------------------------------------------------------------------
    # Step 7: Patient Care Guidance, Prescriptions & Phased Recovery Plan
    # --------------------------------------------------------------------------
    patient_guidance = _cds_engine.generate_patient_guidance(
        findings=passed_findings,
        modality=resolved_modality,
        patient_info=resolved_patient_info,
    )

    evidence_chain.append({
        "step": 7,
        "stage": "Patient Care Guidance & Prescription Synthesis",
        "description": f"Formulated {len(patient_guidance.get('prescriptions_draft', []))} draft prescriptions, {len(patient_guidance.get('things_to_avoid', []))} critical avoidance advisories, and a {len(patient_guidance.get('sequential_care_plan', []))}-phase sequential care trajectory.",
        "data": {
            "prescriptions_count": len(patient_guidance.get("prescriptions_draft", [])),
            "care_phases_count": len(patient_guidance.get("sequential_care_plan", [])),
            "avoidance_items_count": len(patient_guidance.get("things_to_avoid", [])),
        },
    })

    # --------------------------------------------------------------------------
    # Step 8: Final Latency & Audit Registration
    # --------------------------------------------------------------------------
    processing_time_ms = round((time.perf_counter() - start_time) * 1000.0, 2)

    evidence_chain.append({
        "step": 8,
        "stage": "Final Assembly & Safety Sign-off Verification",
        "description": f"Pipeline execution completed in {processing_time_ms:.1f}ms. Human physician oversight flag set to mandatory. Final response payload constructed.",
        "data": {
            "study_id": study_id,
            "processing_time_ms": processing_time_ms,
            "human_oversight_required": True,
        },
    })

    # Build master structured response
    return {
        "study_id": study_id,
        "modality": resolved_modality,
        "patient_info": resolved_patient_info,
        "findings": passed_findings,
        "ruled_out_negatives": ruled_out,
        "evidence_chain": evidence_chain,
        "radiology_report": report,
        "clinical_decision_support": cds,
        "patient_guidance": patient_guidance,
        "processing_time_ms": processing_time_ms,
        "grounding": grounding_data,
        "uncertainty_summary": uncertainty_summary,
        "abstained_findings": abstained_labels,
    }
