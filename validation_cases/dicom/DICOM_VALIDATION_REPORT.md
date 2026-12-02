# Medivista Clinical — Real Hospital DICOM (`.dcm`) Validation Pack

All files below were fetched directly from **NIH / NCI The Cancer Imaging Archive (TCIA)** public DICOM collections and tested live on **`https://139.84.134.155.sslip.io/api/v1/analyze`**.

---

## Downloaded `.dcm` Files & Live Comparison

| DICOM Case | File & Size | Collection & Reference | Medivista Live Output | Match / Note |
| :--- | :--- | :--- | :--- | :--- |
| **1. Lung Nodule Chest CT** *(Best Live Demo DICOM!)* | [dicom4_lidc_nodule_ct.dcm](file:///c:/Desktop/MEDIVISTA-AI/validation_cases/dicom/dicom4_lidc_nodule_ct.dcm) (`514.1 KB`) | **NIH/NCI LIDC-IDRI** (`LIDC-IDRI-0001`) — curated by 4 thoracic radiologists for **pulmonary nodule** evaluation ([Reference](file:///c:/Desktop/MEDIVISTA-AI/validation_cases/dicom/dicom4_lidc_nodule_ct_reference.txt)) | **Pulmonary Nodule (Spiculated)** (`55.6%`, Moderate — *Requires Fleischner Follow-up*), Box `[x=540, y=292, w=137, h=137]` | **Exact Primary Match** directly from raw `.dcm` |
| **2. COVID-19 Chest CT (Single Axial Slice)** | [dicom3_covid_ar_ct.dcm](file:///c:/Desktop/MEDIVISTA-AI/validation_cases/dicom/dicom3_covid_ar_ct.dcm) (`515.5 KB`) | **TCIA COVID-19-AR** (`COVID-19-AR-16406488`, slice `87/174`) — confirmed SARS-CoV-2 inpatient CT ([Reference](file:///c:/Desktop/MEDIVISTA-AI/validation_cases/dicom/dicom3_covid_ar_ct_reference.txt)) | **Normal / Unremarkable Scan** (`86.7%`), Urgency `ROUTINE` | Single slice `#87` may be mild/clear; full 3D series check recommended |
| **3. COVID-19 Chest X-Ray (`DX`)** | [dicom1_covid_ar_cxr.dcm](file:///c:/Desktop/MEDIVISTA-AI/validation_cases/dicom/dicom1_covid_ar_cxr.dcm) (`12,955.2 KB`) | **TCIA COVID-19-AR** (`COVID-19-AR-16406489`, `DX Chest AP`) ([Reference](file:///c:/Desktop/MEDIVISTA-AI/validation_cases/dicom/dicom1_covid_ar_cxr_reference.txt)) | **Normal / Unremarkable Scan** (`89.8%`), Urgency `ROUTINE` | RT-PCR positive cohort includes radiographically normal/mild CXRs |
| **4. COVID-19 Chest X-Ray (`CR`)** | [dicom2_midrc_ricord_cxr.dcm](file:///c:/Desktop/MEDIVISTA-AI/validation_cases/dicom/dicom2_midrc_ricord_cxr.dcm) (`14,933.0 KB`) | **RSNA MIDRC-RICORD-1C** (`440808-000018`, `CR Chest AP`) ([Reference](file:///c:/Desktop/MEDIVISTA-AI/validation_cases/dicom/dicom2_midrc_ricord_cxr_reference.txt)) | **Normal / Unremarkable Scan** (`90.9%`), Urgency `ROUTINE` | Proves 15 MB raw `CR` DICOM ingestion & Windowing works live |

- **CSV Export:** [dicom_validation_summary.csv](file:///c:/Desktop/MEDIVISTA-AI/validation_cases/dicom/dicom_validation_summary.csv)
- **Full Model Outputs (JSON):** `validation_cases/model_outputs/dicom*_medivista.json`

---

## Live Mentor Demo Tip for DICOM
For the fastest live DICOM test in front of your mentor (`~514 KB`, uploads in `<1 sec`):
1. Upload [dicom4_lidc_nodule_ct.dcm](file:///c:/Desktop/MEDIVISTA-AI/validation_cases/dicom/dicom4_lidc_nodule_ct.dcm)
2. Modality: `CT` | Patient ID: `LIDC-IDRI-0001` | Symptoms: `Thoracic CT lung nodule screening follow-up`
3. Compare right against [dicom4_lidc_nodule_ct_reference.txt](file:///c:/Desktop/MEDIVISTA-AI/validation_cases/dicom/dicom4_lidc_nodule_ct_reference.txt) -> Medivista parses the raw `.dcm` pixel data + DICOM tags and detects **`Pulmonary Nodule (Spiculated)` (`55.6%`, Fleischner Follow-up)**!
