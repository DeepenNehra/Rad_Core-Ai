"""
Structured Radiology Report Writer for MEDIVISTA AI.

Converts a list of AI findings into a clinician-readable radiology report
dict that matches the ``RadiologyReport`` Pydantic schema.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

_MODALITY_SECTIONS: Dict[str, List[str]] = {
    "X-Ray":                    ["Lungs", "Pleura", "Heart & Mediastinum", "Bones & Soft Tissues"],
    "X-Ray (Chest)":            ["Lungs", "Pleura", "Heart & Mediastinum", "Bones & Soft Tissues"],
    "X-Ray (Bone / Fracture)":  ["Bones & Cortical Integrity", "Joint Spaces & Articulations", "Alignment & Axis", "Soft Tissues"],
    "CT":                       ["Parenchyma", "Vasculature", "Mediastinum", "Abdomen"],
    "MRI":                      ["Brain Parenchyma", "Extra-Axial Spaces", "Vasculature", "Spine"],
    "Ultrasound":               ["Hepatobiliary", "Renal", "Vascular", "Soft Tissues"],
}

_MODALITY_EXAM_DESCRIPTIONS: Dict[str, str] = {
    "X-Ray":                    "Chest radiograph, {view} projection",
    "X-Ray (Chest)":            "Chest radiograph, {view} projection",
    "X-Ray (Bone / Fracture)":  "Orthopedic / Musculoskeletal radiograph (AP & Lateral views)",
    "CT":                       "Computed tomography of the {region} {with_contrast}",
    "MRI":                      "Magnetic resonance imaging of the {region} {with_contrast}",
    "Ultrasound":               "Ultrasound examination of the {region}",
}

_MODALITY_TECHNIQUE: Dict[str, str] = {
    "X-Ray": (
        "Standard {view} chest projection performed with the patient in the "
        "{position} position. No prior comparison available unless noted."
    ),
    "X-Ray (Chest)": (
        "Standard {view} chest projection performed with the patient in the "
        "{position} position. No prior comparison available unless noted."
    ),
    "X-Ray (Bone / Fracture)": (
        "Digital musculoskeletal radiograph evaluated for cortical continuity, "
        "trabecular disruption, articular alignment, and adjacent soft-tissue swelling."
    ),
    "CT": (
        "Multi-detector CT acquired with {slice_thickness} mm slice thickness "
        "{contrast_phrase}. Images reconstructed in soft-tissue and lung windows."
    ),
    "MRI": (
        "Multi-sequence MRI performed including T1W, T2W, FLAIR{contrast_phrase}. "
        "No significant motion artefact."
    ),
    "Ultrasound": (
        "Real-time B-mode ultrasound performed with a {frequency} MHz transducer. "
        "Colour Doppler applied where indicated."
    ),
}

_DISCLAIMER = (
    "IMPORTANT — AI ASSISTED REPORT: This report has been generated with the "
    "assistance of an artificial intelligence decision-support system. All findings "
    "and recommendations MUST be reviewed and validated by a qualified, licensed "
    "radiologist or appropriate clinical specialist before any clinical action is "
    "taken. This AI output does not constitute a final medical diagnosis."
)


# ---------------------------------------------------------------------------
# ReportGenerator
# ---------------------------------------------------------------------------


class ReportGenerator:
    """
    Converts structured AI findings into a formatted radiology report.

    Usage::

        rg = ReportGenerator()
        report_dict = rg.generate(
            findings=[...],
            ruled_out=["Pneumothorax"],
            modality="X-Ray",
            patient_info={"age": 45, "gender": "Male", "symptoms": "Cough"},
            metadata={"view": "PA", "position": "erect"},
        )
    """

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def generate(
        self,
        findings: List[dict],
        ruled_out: List[str],
        modality: str,
        patient_info: dict,
        metadata: dict,
    ) -> dict:
        """
        Build and return a report dict matching the ``RadiologyReport`` schema.

        Parameters
        ----------
        findings:
            List of finding dicts from the AI pipeline.
        ruled_out:
            Labels that were actively assessed and found absent.
        modality:
            Imaging modality string — "X-Ray", "CT", "MRI", or "Ultrasound".
        patient_info:
            Dict with keys like ``age``, ``gender``, ``symptoms``.
        metadata:
            Freeform dict with scanner/study metadata (view, contrast, etc.).

        Returns
        -------
        dict
            Keys: examination, technique, comparison, findings,
            impression, urgency_level, disclaimer.
        """
        # Sort findings: critical first, then by descending confidence
        sorted_findings = sorted(
            findings,
            key=lambda f: (not f.get("is_critical", False), -float(f.get("confidence", 0.0))),
        )

        return {
            "examination": self._get_examination_description(modality, metadata, sorted_findings),
            "technique": self._get_technique_description(modality, metadata),
            "comparison": self._build_comparison_text(patient_info, metadata),
            "findings": self._build_findings_narrative(sorted_findings, ruled_out, modality, patient_info),
            "impression": self._build_impression(sorted_findings, modality, patient_info),
            "urgency_level": self._determine_urgency(sorted_findings),
            "disclaimer": _DISCLAIMER,
        }

    # ------------------------------------------------------------------
    # Urgency determination
    # ------------------------------------------------------------------

    def _determine_urgency(self, findings: List[dict]) -> str:
        """
        Return "URGENT", "INTERMEDIATE", or "ROUTINE".

        URGENT      — any finding flagged is_critical=True
        INTERMEDIATE— any high-confidence (>=0.80) finding with Severe/Moderate severity
        ROUTINE     — everything else
        """
        for f in findings:
            if f.get("is_critical", False):
                return "URGENT"

        for f in findings:
            if float(f.get("confidence", 0.0)) >= 0.80:
                severity = str(f.get("severity", "")).lower()
                if "severe" in severity or "moderate" in severity:
                    return "INTERMEDIATE"

        return "ROUTINE"

    # ------------------------------------------------------------------
    # Findings narrative
    # ------------------------------------------------------------------

    def _build_findings_narrative(
        self,
        findings: List[dict],
        ruled_out: List[str],
        modality: str,
        patient_info: Optional[dict] = None,
    ) -> str:
        """
        Build a multi-paragraph clinical findings narrative organised by anatomical section,
        ensuring zero detected pathologies are dropped and clinical context is preserved.
        """
        sections = _MODALITY_SECTIONS.get(modality, ["General Findings"])
        paragraphs: List[str] = []
        assigned_keys: set[int] = set()

        if patient_info and (patient_info.get("symptoms") and patient_info.get("symptoms") != "Not provided"):
            age_str = f"{patient_info['age']}-year-old" if patient_info.get("age") else "Adult"
            sex_str = patient_info.get("gender") or "patient"
            paragraphs.append(
                f"Clinical Correlation Context:\n"
                f"  — Study evaluated for a {age_str} {sex_str} presenting with: "
                f"{str(patient_info['symptoms']).rstrip('.')}."
            )

        def _format_finding_line(f: dict) -> str:
            label = f.get("label", "Abnormality")
            confidence = float(f.get("confidence", 0.0))
            uncertainty = float(f.get("uncertainty", 0.0))
            severity = f.get("severity", "")
            description = f.get("evidence_text") or f.get("description", "")
            is_critical = f.get("is_critical", False)
            location = f.get("anatomical_location") or f.get("location", "")
            bbox = f.get("bounding_box") or {}

            sentence = f"  — {label}"
            if location:
                sentence += f" involving the {location}"
            if severity:
                sentence += f" [Severity: {severity}]"
            sentence += f" — AI Confidence: {confidence * 100:.1f}% (Uncertainty: {uncertainty * 100:.1f}%)"
            if bbox and all(k in bbox for k in ("x", "y", "width", "height")):
                area_px = int(bbox["width"]) * int(bbox["height"])
                sentence += f" | Spatial ROI: {bbox['width']}×{bbox['height']} px ({area_px:,} px²) at [{bbox['x']}, {bbox['y']}]"
            if description:
                sentence += f". Morphological Evidence: {str(description).rstrip('.')}."
            if is_critical:
                sentence += " [CRITICAL FINDING — URGENT PHYSICIAN REVIEW & ESCALATION REQUIRED]"
            return sentence

        for section in sections:
            section_findings = self._assign_findings_to_section(findings, section, modality)
            for item in section_findings:
                assigned_keys.add(id(item))

            if section_findings:
                lines = [f"{section}:"] + [_format_finding_line(f) for f in section_findings]
                paragraphs.append("\n".join(lines))
            else:
                paragraphs.append(f"{section}:\n  — Unremarkable; no acute focal abnormality or structural distortion identified in this compartment.")

        unassigned = [f for f in findings if id(f) not in assigned_keys]
        if unassigned:
            lines = ["Additional Regional Findings:"] + [_format_finding_line(f) for f in unassigned]
            paragraphs.append("\n".join(lines))

        if ruled_out:
            ruled_lines = ["Actively Assessed & Pertinent Negatives:"] + [
                f"  — {item.rstrip('.')}" for item in ruled_out
            ]
            paragraphs.append("\n".join(ruled_lines))

        return "\n\n".join(paragraphs)

    # ------------------------------------------------------------------
    # Impression
    # ------------------------------------------------------------------

    def _build_impression(
        self,
        findings: List[dict],
        modality: str,
        patient_info: Optional[dict] = None,
    ) -> str:
        """
        Return a numbered impression list (most critical finding first) with
        modality-appropriate clinical closing guidance.
        """
        if not findings:
            mod_upper = modality.upper()
            if "BONE" in mod_upper or "FRACTURE" in mod_upper:
                return "1. No acute displaced osseous fracture, cortical step-off, or joint dislocation identified. Correlate clinically if focal point tenderness persists."
            if "MRI" in mod_upper:
                return "1. No acute intracranial space-occupying lesion, mass effect, or large-territory acute ischemic infarct identified on this AI-assisted analysis."
            if "CT" in mod_upper:
                return "1. No acute focal pulmonary nodule, hemorrhage, or high-risk parenchymal abnormality identified on this AI-assisted analysis."
            if "ULTRA" in mod_upper:
                return "1. No acute cystic/calculous abnormality, wall thickening, or free fluid collection identified on this ultrasound study."
            return "1. No significant acute cardiopulmonary abnormality identified on this AI-assisted analysis."

        lines: List[str] = []
        for idx, f in enumerate(findings, start=1):
            label = f.get("label", "Abnormality")
            confidence = float(f.get("confidence", 0.0))
            severity = f.get("severity", "")
            is_critical = f.get("is_critical", False)
            location = f.get("anatomical_location") or f.get("location", "")

            impression = f"{idx}. {label}"
            if location:
                impression += f" — {location}"
            if severity:
                impression += f" ({severity})"
            impression += f" [Confidence: {confidence * 100:.1f}%]"
            if is_critical:
                impression += " — URGENT: Immediate specialist / clinical escalation advised."

            lines.append(impression)

        symptoms = (patient_info or {}).get("symptoms")
        if symptoms and symptoms != "Not provided":
            lines.append(
                f"{len(lines) + 1}. Correlate directly with reported clinical presentation "
                f"(\"{str(symptoms).rstrip('.')}\") and verify via attending radiologist sign-off."
            )
        else:
            lines.append(
                f"{len(lines) + 1}. Clinical correlation with patient history, labs, and physical examination "
                "is recommended prior to therapeutic action. Requires physician validation."
            )
        return "\n".join(lines)

    # ------------------------------------------------------------------
    # Exam & technique descriptions
    # ------------------------------------------------------------------

    def _build_comparison_text(self, patient_info: Optional[dict], metadata: dict) -> str:
        if metadata.get("comparison"):
            return str(metadata["comparison"])
        hist = (patient_info or {}).get("clinical_history")
        if hist and hist != "No prior historical context":
            return f"No prior imaging on archive. Clinical background: {str(hist).rstrip('.')}."
        return "No prior comparison studies available in archive."

    def _infer_anatomical_region(self, modality: str, metadata: dict, findings: Optional[List[dict]] = None) -> str:
        if metadata.get("region"):
            return str(metadata["region"])
        text = " ".join(
            [
                str(metadata.get("filename", "")),
                str(metadata.get("sequence", "")),
                " ".join(f"{f.get('label', '')} {f.get('anatomical_location', '')}" for f in (findings or [])),
            ]
        ).lower()

        mod_upper = modality.upper()
        if "BONE" in mod_upper or "FRACTURE" in mod_upper:
            return "Musculoskeletal / Extremity"
        if "MRI" in mod_upper:
            if any(k in text for k in ("spine", "disc", "vertebra", "cervical", "lumbar", "cord")):
                return "Spine & Paraspinal Canal"
            if any(k in text for k in ("knee", "acl", "meniscus", "shoulder", "joint")):
                return "Musculoskeletal Joint"
            return "Brain & Cranium"
        if "CT" in mod_upper:
            if any(k in text for k in ("lung", "pulmonary", "bronchogenic", "nodule", "pleural", "chest", "thorax", "carcinoma")):
                return "Chest / Thorax"
            if any(k in text for k in ("brain", "head", "intracranial", "hemorrhage", "stroke")):
                return "Head / Brain"
            if any(k in text for k in ("appendic", "liver", "hepatic", "renal", "kidney", "aorta", "abdom")):
                return "Abdomen & Pelvis"
            return "Chest / Thorax"
        if "ULTRA" in mod_upper:
            if any(k in text for k in ("thyroid", "neck")):
                return "Thyroid / Neck Soft Tissue"
            if any(k in text for k in ("dvt", "venous", "femoral", "popliteal")):
                return "Lower Extremity Venous System"
            return "Abdomen & Hepatobiliary / Renal"
        return "Chest"

    def _get_examination_description(
        self,
        modality: str,
        metadata: dict,
        findings: Optional[List[dict]] = None,
    ) -> str:
        """Return a modality- and anatomy-specific one-line exam description."""
        template = _MODALITY_EXAM_DESCRIPTIONS.get(
            modality,
            "Medical imaging study — {modality}",
        )

        contrast = metadata.get("contrast", False)
        with_contrast = "with IV contrast" if contrast else "without IV contrast"
        view = metadata.get("view", "PA")
        region = self._infer_anatomical_region(modality, metadata, findings)

        desc = template.format(
            view=view,
            region=region,
            with_contrast=with_contrast,
            modality=modality,
        )
        if metadata.get("sequence"):
            desc += f" ({metadata['sequence']})"
        return desc

    def _get_technique_description(self, modality: str, metadata: dict) -> str:
        """Return a modality-specific technique line."""
        template = _MODALITY_TECHNIQUE.get(
            modality,
            "Standard imaging technique applied for {modality}.",
        )

        contrast = metadata.get("contrast", False)
        view = metadata.get("view", "PA")
        position = metadata.get("position", "upright")
        slice_thickness = metadata.get("slice_thickness", 1.25)
        frequency = metadata.get("transducer_frequency", 3.5)

        if contrast:
            contrast_phrase_ct = "following IV administration of non-ionic contrast"
            contrast_phrase_mri = " and post-gadolinium sequences"
        else:
            contrast_phrase_ct = "without contrast administration"
            contrast_phrase_mri = ""

        base_technique = template.format(
            view=view,
            position=position,
            slice_thickness=slice_thickness,
            contrast_phrase=contrast_phrase_ct if modality == "CT" else contrast_phrase_mri,
            frequency=frequency,
            modality=modality,
        )

        if metadata.get("is_volumetric") and metadata.get("volume_shape"):
            vshape = "×".join(str(x) for x in metadata["volume_shape"])
            extra = [f"3D volumetric acquisition ({vshape})"]
            if metadata.get("voxel_spacing_mm"):
                sp = "×".join(str(s) for s in metadata["voxel_spacing_mm"])
                extra.append(f"voxel spacing {sp} mm")
            if metadata.get("sequence"):
                extra.append(f"sequence {metadata['sequence']}")
            if metadata.get("selected_slice") and metadata.get("total_slices"):
                extra.append(
                    f"peak diagnostic slice #{metadata['selected_slice']}/{metadata['total_slices']} analyzed"
                )
            return f"{base_technique} Volumetric parameters: {', '.join(extra)}."

        return base_technique

    # ------------------------------------------------------------------
    # Private section assignment
    # ------------------------------------------------------------------

    _SECTION_KEYWORD_MAP: Dict[str, List[str]] = {
        # X-Ray sections
        "Lungs": [
            "consolidation", "nodule", "mass", "cancer", "carcinoma", "bronchogenic",
            "malignancy", "tumor", "metastatic", "pneumonia", "atelectasis",
            "emphysema", "fibrosis", "effusion", "pneumothorax", "lung",
            "pulmonary", "opacity", "infiltrate",
        ],
        "Pleura": ["pleural", "effusion", "thickening", "pneumothorax"],
        "Heart & Mediastinum": ["cardiomegaly", "mediastinum", "heart", "aorta", "hilum"],
        "Bones & Soft Tissues": ["rib", "fracture", "spine", "vertebra", "soft tissue", "bone"],
        # Orthopedic X-Ray sections
        "Bones & Cortical Integrity": ["fracture", "cortical", "bone", "osteolytic", "compression", "clavicle", "rib", "shaft"],
        "Joint Spaces & Articulations": ["dislocation", "subluxation", "osteoarthritis", "joint", "articular", "narrowing"],
        "Alignment & Axis": ["alignment", "displacement", "angulation", "dislocation"],
        "Soft Tissues": ["soft tissue", "swelling", "effusion", "thyroid", "hernia"],
        # CT sections
        "Parenchyma": [
            "consolidation", "nodule", "mass", "cancer", "carcinoma", "bronchogenic",
            "malignancy", "tumor", "metastatic", "spiculated", "lesion", "ground glass",
            "fibrosis", "emphysema", "bronchiectasis", "lung", "pulmonary",
        ],
        "Vasculature": ["embolism", "pe", "aneurysm", "aorta", "vascular", "vessel"],
        "Mediastinum": ["mediastinum", "lymph node", "lymphadenopathy", "thymus"],
        "Abdomen": ["liver", "spleen", "kidney", "pancreas", "bowel", "adrenal", "abdomen"],
        # MRI sections
        "Brain Parenchyma": [
            "infarct", "stroke", "tumour", "tumor", "neoplasm", "glioma",
            "metastasis", "haemorrhage", "hemorrhage", "brain", "edema",
            "vasogenic", "hyperintensity", "lesion", "plaque", "hydrocephalus",
            "ventricle", "midline",
        ],
        "Extra-Axial Spaces": ["subdural", "epidural", "subarachnoid", "extra-axial"],
        "Vasculature": ["aneurysm", "avm", "vascular", "mra"],
        "Spine": ["disc", "herniation", "spinal", "cord", "vertebra"],
        # Ultrasound sections
        "Hepatobiliary": ["liver", "gallbladder", "bile", "hepatic", "cholecystitis", "cholelithiasis", "gallstone", "cystic", "cyst", "ascites", "morison", "biliary"],
        "Renal": ["kidney", "renal", "hydronephrosis", "calculus", "nephrolith"],
        "Vascular": ["aorta", "doppler", "thrombus", "dvt", "vein", "venous"],
        "Soft Tissues": ["soft tissue", "lymph node", "thyroid", "hernia", "swelling"],
    }

    def _assign_findings_to_section(
        self,
        findings: List[dict],
        section: str,
        modality: str,
    ) -> List[dict]:
        """Return findings that best match an anatomical section."""
        keywords = self._SECTION_KEYWORD_MAP.get(section, [])
        matched: List[dict] = []
        for f in findings:
            label_lower = str(f.get("label", "")).lower()
            desc_lower = str(f.get("evidence_text") or f.get("description", "")).lower()
            search_text = label_lower + " " + desc_lower
            if any(kw in search_text for kw in keywords):
                matched.append(f)
        return matched
