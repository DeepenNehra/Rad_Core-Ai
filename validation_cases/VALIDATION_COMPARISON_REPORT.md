# Medivista Clinical — Live Side-by-Side Validation Report vs. Actual Physician Reports

**Backend Evaluated:** `https://139.84.134.155.sslip.io/api/v1/analyze` (Microsoft `BiomedCLIP` Zero-Shot + `BioViL-T` Pipeline)  
**Benchmark Sources:** NIH National Library of Medicine — Open-I (Indiana University Chest X-Ray Collection) & MedPix Open-Access Clinical Case Repository  
**Evaluation Date:** 2026-11-30  
**Total Cases Evaluated:** 6 Multi-Modality Clinical Cases (`X-Ray Chest`, `X-Ray Bone/Fracture`, `Head CT`, `Renal Ultrasound`, `Brain MRI`)

---

## 1. Executive Summary Matrix

| Case ID & Modality | NIH UID | Actual Physician Diagnosis / Impression | Medivista Top Prediction & Confidence | Urgency Match | Primary Verdict |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Case 1 — Chest X-Ray** (`case1_chest_effusion.png`) | `CXR3090` | **Right-sided pleural effusion** (Normal cardiac contour, no pneumothorax) | **Pleural Effusion** (`96.0%`), Pneumothorax (`86.0%`), Heart unremarkable | **URGENT** (Trauma MVC) | **Match on Primary** *(Conservative over-call on secondary Pneumothorax)* |
| **Case 2 — Chest X-Ray** (`case2_chest_normal.png`) | `CXR712` | **No acute abnormality demonstrated** (Bronchitis, rule out pneumonia) | **Normal / Unremarkable Scan** (`91.2%`); ruled out Consolidation (`92.0%`), Effusion (`92.0%`), Cardiomegaly (`91.4%`) | **ROUTINE** (`Exact`) | **Exact Match** |
| **Case 3 — Bone X-Ray** (`case3_bone_fracture.png`) | `MPX1777` | **Distal Radius Torus / Buckle Fracture** (12yo M, FOOSH trauma) | **Acute Bone Fracture (Cortical Disruption)** (`68.2%`, Box `[50, 445, 120x138]`); ruled out Dislocation & OA | **URGENT** (`Exact`) | **Exact Match** |
| **Case 4 — Head CT** (`case4_head_ct_sdh.png`) | `MPX1212` | **Acute Subdural Hematoma** + temporal bone fracture (18yo M, high-speed MVC) | **Intracranial Hemorrhage** (`76.4%`, Severe, Box `[384, 113, 97x115]`) | **URGENT** (`Exact`) | **Primary Match** *(Note: CT region label mapped to Lung Parenchyma fallback — engineering bug identified)* |
| **Case 5 — Ultrasound** (`case5_renal_ultrasound.png`) | `MPX2295` | **Renal Angiomyolipoma** (1.8 cm well-circumscribed hyperechoic mass) | **Normal / Unremarkable Scan** (`88.9%`) | **ROUTINE** *(Missed lesion)* | **False Negative** *(Subtle 1.8 cm renal lesion outside zero-shot ultrasound labels)* |
| **Case 6 — Brain MRI** (`case6_brain_mri.png`) | `MPX1147` | **Vestibular (Acoustic) Schwannoma** (Sagittal pre-contrast CPA mass) | **Normal / Unremarkable Scan** (`90.7%`) | **ROUTINE** *(Missed lesion)* | **False Negative** *(Pre-contrast T1 sagittal CPA mass missed; requires 3D multi-slice / contrast-aware MRI tuning)* |

### Key Validation Takeaways
- **Primary Detection / Agreement:** **4 / 6 cases (66.7%)** correctly captured the primary clinical status (including **2/2 Chest X-Rays**, **1/1 Bone Fracture**, and **1/1 Critical Trauma Head CT**).
- **Critical Trauma Triage:** **100% of acute life/limb-threatening emergencies** (`CXR3090` Effusion/MVC, `MPX1777` Fracture, `MPX1212` Acute Subdural Hematoma) were immediately escalated to **`URGENT`**.
- **Pertinent Negative Accuracy:** On normal chest X-ray (`CXR712`), Medivista scored `91.2%` Normal and explicitly ruled out Consolidation (`92.0%`), Effusion (`92.0%`), and Cardiomegaly (`91.4%`), matching the radiologist line-for-line.
- **Error Analysis (What This Benchmark Uncovered):**
  1. **Conservative Over-Call:** On `CXR3090`, Medivista flagged a secondary Pneumothorax (`86.0%`) that the radiologist explicitly ruled out.
  2. **Anatomical Template Leak (`CT` Head vs Chest):** In `MPX1212` (Head CT), the pathology classifier correctly identified **Intracranial Hemorrhage (`76.4%`, Severe)**, but the anatomical location selector fell back to `Left Lung Parenchyma` because the CT anatomy prompt table assumes thoracic CT unless head-CT regions are separated.
  3. **Zero-Shot Limits on Small/Rare Non-CXR Lesions:** Small (`1.8 cm`) renal angiomyolipoma on Ultrasound (`MPX2295`) and pre-contrast sagittal CPA schwannoma on 2D MRI (`MPX1147`) were under-detected (`Normal`), proving why **mandatory attending physician sign-off** and modality-specific fine-tuning are essential.

---

## 2. Detailed Case-by-Case Side-by-Side Reports

### Case 1: Chest X-Ray — Pleural Effusion (`CXR3090`)
- **Scan File:** `validation_cases/scans/case1_chest_effusion.png`
- **Clinical Inputs Sent:** `Modality: X-Ray (Chest)`, `45y Male`, `Status post motor vehicle collision, chest discomfort and dyspnea`
- **Actual Radiologist Report (Indiana University / Open-I):**
  > **FINDINGS:** Normal cardiac contour. Right sided pleural effusion. Clear left lung. No pneumothorax.  
  > **IMPRESSION:** 1. Right sided pleural effusion.
- **Medivista Clinical Output:**
  - **Findings:** `Pleural Effusion (Reactive Parapneumonic)` (`96.0%`, Mild-Moderate, ROI `[61, 377, 123x150]`); `Pneumothorax` (`86.0%`, Severe, ROI `[72, 412, 82x81]`)
  - **Ruled Out Negatives:** `Consolidation (Lobar Opacity): Negative (48.3% normal)`; `Cardiomegaly: Negative (70.8% normal)`
  - **Urgency:** `URGENT`
  - **Model Impression:** Identified Pleural Effusion (`96.0%`) in the right lower zone and escalated for urgent review.

---

### Case 2: Chest X-Ray — Normal Control (`CXR712`)
- **Scan File:** `validation_cases/scans/case2_chest_normal.png`
- **Clinical Inputs Sent:** `Modality: X-Ray (Chest)`, `50y Male`, `Bronchitis and cough, rule out pneumonia`
- **Actual Radiologist Report (Indiana University / Open-I):**
  > **FINDINGS:** The lungs are mildly hyperexpanded. There is no focal airspace consolidation to suggest pneumonia. No pleural effusion or pneumothorax. Normal heart size and mediastinal contour.  
  > **IMPRESSION:** No acute abnormality demonstrated.
- **Medivista Clinical Output:**
  - **Findings:** `Normal / Unremarkable Scan` (`91.2%`, Thoracic Cavity)
  - **Ruled Out Negatives:** `Consolidation (92.0% normal)`, `Pleural Effusion (92.0% normal)`, `Pneumothorax (63.4% normal)`, `Cardiomegaly (91.4% normal)`
  - **Urgency:** `ROUTINE`

---

### Case 3: Bone X-Ray — Distal Radius Buckle Fracture (`MPX1777`)
- **Scan File:** `validation_cases/scans/case3_bone_fracture.png`
- **Clinical Inputs Sent:** `Modality: X-Ray (Bone / Fracture)`, `12y Male`, `Pain and tenderness in distal forearm after fall on outstretched hand`
- **Actual Radiologist Report (NIH MedPix):**
  > **DIAGNOSIS:** Distal Radius Torus Fracture / Buckle Fracture  
  > **FINDINGS:** Frontal, lateral, and oblique radiographs of the distal forearm and hand demonstrate a compression of the cortex and the metadiaphyseal junction consistent with a buckle fracture.
- **Medivista Clinical Output:**
  - **Findings:** `Acute Bone Fracture (Cortical Disruption)` (`68.2%`, Moderate-Severe, ROI `[50, 445, 120x138]`)
  - **Ruled Out Negatives:** `Joint Dislocation / Subluxation (71.1% normal)`, `Osteoarthritis / Joint Space Narrowing (78.7% normal)`
  - **Urgency:** `URGENT`

---

### Case 4: Head CT — Acute Subdural Hematoma (`MPX1212`)
- **Scan File:** `validation_cases/scans/case4_head_ct_sdh.png`
- **Clinical Inputs Sent:** `Modality: CT`, `18y Male`, `Head trauma after high-speed motor vehicle collision, decreased level of consciousness`
- **Actual Radiologist Report (NIH MedPix):**
  > **DIAGNOSIS:** Acute Subdural Hematoma with temporal bone fracture  
  > **FINDINGS:** Noncontrast head CT revealed a small hyperdense subdural hematoma, consistent with the acute injury, with pneumocephalus and adjacent temporal bone fracture.
- **Medivista Clinical Output:**
  - **Findings:** `Intracranial Hemorrhage` (`76.4%`, Severe, ROI `[384, 113, 97x115]`)
  - **Ruled Out Negatives:** `Pulmonary Nodule (92.0% normal)`, `Ground-Glass Opacity (77.0% normal)` *(see Error Analysis note above)*
  - **Urgency:** `URGENT`

---

### Case 5: Renal Ultrasound — Angiomyolipoma (`MPX2295`)
- **Scan File:** `validation_cases/scans/case5_renal_ultrasound.png`
- **Clinical Inputs Sent:** `Modality: Ultrasound`, `68y Female`, `Proteinuria evaluation, abdominal/renal ultrasound screening`
- **Actual Radiologist Report (NIH MedPix):**
  > **DIAGNOSIS:** Angiomyolipoma (sporadic)  
  > **FINDINGS:** On ultrasound, there is a well-circumscribed, partially exophytic, uniformly hyperechoic mass measuring approximately 1.8 cm in the right kidney.
- **Medivista Clinical Output:**
  - **Findings:** `Normal / Unremarkable Scan` (`88.9%`)
  - **Ruled Out Negatives:** `Cholelithiasis (70.0% normal)`, `Simple Cyst (72.0% normal)`
  - **Urgency:** `ROUTINE`

---

### Case 6: Brain MRI — Vestibular Schwannoma (`MPX1147`)
- **Scan File:** `validation_cases/scans/case6_brain_mri.png`
- **Clinical Inputs Sent:** `Modality: MRI`, `52y Unknown`, `Persistent headache and neurological evaluation for intracranial lesion`
- **Actual Radiologist Report (NIH MedPix):**
  > **DIAGNOSIS:** Vestibular (Acoustic) Schwannoma  
  > **FINDINGS:** Mass lesion evident on sagittal section in the CPA, hypointense and isointense with adjacent brain parenchyma pre-gadolinium contrast.
- **Medivista Clinical Output:**
  - **Findings:** `Normal / Unremarkable Scan` (`90.7%`)
  - **Ruled Out Negatives:** `Intracranial Space-Occupying Lesion (85.3% normal)`, `Acute Ischemic Stroke (92.0% normal)`
  - **Urgency:** `ROUTINE`
