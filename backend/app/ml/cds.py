"""
Clinical Decision Support (CDS) Engine for MEDIVISTA AI.

Generates evidence-grounded differential diagnoses, guideline-referenced
recommendations, urgency stratification, and confirmatory testing workup
tailored to identified imaging pathologies across all 4 modalities.
"""

from __future__ import annotations

import logging
from typing import Any, Dict, List, Optional

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Comprehensive Clinical Knowledge Base across Modalities
# ---------------------------------------------------------------------------

CDS_KNOWLEDGE_BASE: Dict[str, Dict[str, Any]] = {
    # ------------------ X-Ray Chest Pathologies ------------------
    "Consolidation": {
        "differentials": [
            {
                "diagnosis": "Community-Acquired Pneumonia (CAP)",
                "probability": 0.72,
                "evidence": "Lobar alveolar consolidation with air bronchograms in presenting patient.",
            },
            {
                "diagnosis": "Hospital-Acquired / Aspiration Pneumonia",
                "probability": 0.15,
                "evidence": "Dependent gravitational distribution or post-aspiration infiltrate.",
            },
            {
                "diagnosis": "Pulmonary Tuberculosis",
                "probability": 0.08,
                "evidence": "Segmental consolidation; requires evaluation for apical involvement or cavitation.",
            },
            {
                "diagnosis": "Organizing Pneumonia / Bronchoalveolar Neoplasm",
                "probability": 0.05,
                "evidence": "Non-resolving alveolar infiltrate refractory to standard antimicrobials.",
            },
        ],
        "urgency_stratification": "Intermediate to Urgent — Assess CURB-65 / PSI score. Hospital admission recommended if score >= 2.",
        "suggested_confirmatory_tests": [
            "Complete Blood Count (CBC) with differential & ESR/CRP",
            "Sputum gram stain and bacterial / fungal culture with antimicrobial sensitivity",
            "Blood cultures (2 sets drawn prior to initiation of empirical antimicrobials)",
            "Serum Procalcitonin (PCT) level for bacterial load stratification",
            "Urinary Legionella and Streptococcus pneumoniae antigens",
            "High-Resolution Computed Tomography (HRCT) of chest if non-resolving after 48-72h",
        ],
        "treatment_considerations_draft": [
            "Outpatient CAP (no comorbidities): Amoxicillin 1g PO TID OR Doxycycline 100mg PO BID",
            "Outpatient CAP (with comorbidities): Amoxicillin-clavulanate 875/125mg BID + Macrolide (Azithromycin 500mg daily)",
            "Inpatient non-severe: IV Ceftriaxone 1-2g daily + IV/PO Azithromycin 500mg daily",
            "Inpatient severe / ICU: IV Beta-lactam (Ampicillin-sulbactam or Ceftriaxone) + Macrolide / Respiratory Fluoroquinolone",
            "Supportive: Supplemental oxygen to maintain SpO2 >= 92% (88-92% in chronic hypercapnia), targeted fluid hydration",
        ],
        "guidelines_referenced": [
            "ATS / IDSA Clinical Practice Guideline on Community-Acquired Pneumonia (2019 / 2024 Update)",
            "BTS (British Thoracic Society) Guidelines for the Management of Community Acquired Pneumonia in Adults",
            "NICE Clinical Guideline CG191: Pneumonia in adults — diagnosis and management",
        ],
    },
    "Pleural Effusion": {
        "differentials": [
            {
                "diagnosis": "Parapneumonic Effusion / Empyema",
                "probability": 0.52,
                "evidence": "Associated with ipsilateral parenchymal opacity and acute febrile symptoms.",
            },
            {
                "diagnosis": "Congestive Heart Failure (Transudative)",
                "probability": 0.28,
                "evidence": "Often bilateral or associated with cardiomegaly and vascular redistribution.",
            },
            {
                "diagnosis": "Malignant Pleural Effusion",
                "probability": 0.12,
                "evidence": "Exudative accumulation; consider if volume is large or patient has history of malignancy.",
            },
            {
                "diagnosis": "Pulmonary Thromboembolism / Tuberculous Pleuritis",
                "probability": 0.08,
                "evidence": "Can present as small unilateral reactive exudative pleural effusion.",
            },
        ],
        "urgency_stratification": "Intermediate — Risk of progression to loculated empyema or compromised pulmonary mechanics.",
        "suggested_confirmatory_tests": [
            "Diagnostic Thoracentesis with pleural fluid analysis (Protein, LDH, Glucose, pH, Cell count)",
            "Calculation of Light's Criteria to differentiate transudate vs exudate",
            "Pleural fluid Gram stain, bacterial culture, and Mycobacterial AFB stain/PCR",
            "Pleural fluid Cytopathology (rule out metastatic adenocarcinoma / mesothelioma)",
            "Chest Ultrasound (bedside POCUS) to evaluate fluid depth and septation/loculation",
        ],
        "treatment_considerations_draft": [
            "If complicated parapneumonic effusion or frank pus (pH < 7.20 or glucose < 3.3 mmol/L): Urgent chest tube thoracostomy (12-14 Fr pigtail)",
            "If uncomplicated parapneumonic: Continue targeted IV antibiotics for underlying pulmonary source",
            "If cardiogenic transudate: Loop diuretics (Furosemide), sodium restriction, optimize cardiac afterload",
        ],
        "guidelines_referenced": [
            "British Thoracic Society (BTS) Pleural Disease Guideline (2023 Update)",
            "American College of Chest Physicians (CHEST) Guideline: Parapneumonic Effusion & Empyema",
        ],
    },
    "Cardiomegaly": {
        "differentials": [
            {
                "diagnosis": "Dilated / Ischemic Cardiomyopathy",
                "probability": 0.60,
                "evidence": "Enlarged cardiac silhouette (CTR > 0.50) reflecting ventricular dilatation.",
            },
            {
                "diagnosis": "Pericardial Effusion ('Water-Bottle' Cardiac Silhouette)",
                "probability": 0.25,
                "evidence": "Rapid enlargement of cardiac shadow without pulmonary vascular congestion.",
            },
            {
                "diagnosis": "Valvular Heart Disease (Aortic / Mitral Regurgitation)",
                "probability": 0.15,
                "evidence": "Chronic volume overload leading to chamber enlargement.",
            },
        ],
        "urgency_stratification": "Intermediate — Evaluate for acute decompensated heart failure or cardiac tamponade.",
        "suggested_confirmatory_tests": [
            "Transthoracic Echocardiography (TTE) — gold standard for EF, chamber dimensions, pericardium",
            "Serum NT-proBNP or BNP quantitative assay",
            "12-Lead Electrocardiogram (ECG) for rhythm and ischemic/hypertrophy changes",
            "Serum cardiac troponin to rule out acute coronary syndrome",
        ],
        "treatment_considerations_draft": [
            "Assess clinical volume status (JVP, peripheral edema, crackles)",
            "If acute decompensation: IV loop diuretics, preload reduction, hemodynamic stabilization",
            "Guideline-Directed Medical Therapy (GDMT): ACEi/ARNI + Beta-blocker + MRA + SGLT2i",
        ],
        "guidelines_referenced": [
            "ACC / AHA / HFSA Guideline for the Management of Heart Failure",
            "ESC Guidelines for the Diagnosis and Treatment of Acute and Chronic Heart Failure",
        ],
    },
    "Pneumothorax": {
        "differentials": [
            {
                "diagnosis": "Primary / Secondary Spontaneous Pneumothorax",
                "probability": 0.70,
                "evidence": "Peripheral pleural line with absent visceral lung markings laterally.",
            },
            {
                "diagnosis": "Tension Pneumothorax (Critical Emergency)",
                "probability": 0.20,
                "evidence": "Evaluate urgently for contralateral mediastinal shift, tracheal deviation, and hypotension.",
            },
            {
                "diagnosis": "Traumatic / Iatrogenic Pneumothorax",
                "probability": 0.10,
                "evidence": "Associated rib fractures, prior central line placement, or lung biopsy.",
            },
        ],
        "urgency_stratification": "CRITICAL / URGENT — Immediate evaluation for tension physiology required.",
        "suggested_confirmatory_tests": [
            "Immediate bedside assessment of hemodynamics, tracheal alignment, and breath sounds",
            "Bedside thoracic ultrasound (POCUS) — confirm absent lung sliding and stratosphere sign",
            "Low-dose CT chest if diagnosis equivocal or complex apical bullae suspected",
        ],
        "treatment_considerations_draft": [
            "If Tension Pneumothorax suspected: IMMEDIATE needle decompression (14G cannula at 2nd intercostal space MCL or 5th ICS anterior axillary line) followed by tube thoracostomy",
            "If large (>2cm at level of hilum) or symptomatic: Small-bore chest drain (10-14 Fr) insertion with Heimlich valve or underwater seal",
            "If small (<2cm) and asymptomatic: High-flow supplemental oxygen (100% via non-rebreather) to enhance nitrogen resorption and monitor closely",
        ],
        "guidelines_referenced": [
            "British Thoracic Society (BTS) Guideline for Pleural Disease: Spontaneous Pneumothorax",
            "American College of Chest Physicians (ACCP) Consensus Statement on Pneumothorax",
        ],
    },
    "Pulmonary Edema": {
        "differentials": [
            {
                "diagnosis": "Cardiogenic Pulmonary Edema",
                "probability": 0.75,
                "evidence": "Perihilar alveolar opacities ('bat-wing' distribution), cephalization, Kerley B lines.",
            },
            {
                "diagnosis": "Non-Cardiogenic Edema / Acute Respiratory Distress Syndrome (ARDS)",
                "probability": 0.20,
                "evidence": "Diffuse alveolar infiltrates without elevated left ventricular filling pressures.",
            },
            {
                "diagnosis": "Fluid Overload / End-Stage Renal Disease",
                "probability": 0.05,
                "evidence": "Hypervolemic state due to renal insufficiency and sodium retention.",
            },
        ],
        "urgency_stratification": "URGENT — Risk of acute hypoxemic respiratory failure.",
        "suggested_confirmatory_tests": [
            "Arterial Blood Gas (ABG) for PaO2/FiO2 ratio and acid-base status",
            "Bedside Echocardiography (assess LV ejection fraction, wall motion, E/e' ratio)",
            "Serum NT-proBNP and Troponin I/T",
            "Serum electrolytes, BUN, Creatinine",
        ],
        "treatment_considerations_draft": [
            "High-flow supplemental oxygen / Non-Invasive Positive Pressure Ventilation (CPAP / BiPAP)",
            "IV Loop Diuretics (Furosemide 40-80mg IV bolus)",
            "IV Vasodilators (Nitroglycerin infusion if systolic BP > 110 mmHg)",
            "Avoid Beta-blocker uptitration during acute decompensated phase",
        ],
        "guidelines_referenced": [
            "ESC / ACC Guidelines for Acute Heart Failure and Cardiogenic Shock",
            "Berlin Definition and Guidelines for Acute Respiratory Distress Syndrome (ARDS)",
        ],
    },

    # ------------------ CT Pathologies ------------------
    "Mediastinal Lymphadenopathy": {
        "differentials": [
            {
                "diagnosis": "Malignant Hilar / Mediastinal Nodal Metastasis (Lung Cancer Spread)",
                "probability": 0.54,
                "evidence": "Enlarged mediastinal / subcarinal lymph nodes accompanying thoracic mass.",
            },
            {
                "diagnosis": "Granulomatous Lymphadenopathy (Sarcoidosis / Tuberculosis)",
                "probability": 0.28,
                "evidence": "Bilateral symmetric or calcified hilar nodal enlargement.",
            },
            {
                "diagnosis": "Thoracic Lymphoma",
                "probability": 0.18,
                "evidence": "Confluent anterior or middle mediastinal nodal conglomerate.",
            },
        ],
        "urgency_stratification": "High Priority — Perform EBUS-TBNA nodal staging alongside PET-CT.",
        "suggested_confirmatory_tests": [
            "18F-FDG PET-CT scan for nodal metabolic activity",
            "Endobronchial Ultrasound-Guided Transbronchial Needle Aspiration (EBUS-TBNA)",
        ],
        "treatment_considerations_draft": [
            "Histopathological nodal staging prior to definitive surgical vs chemoradiation plan",
        ],
        "guidelines_referenced": [
            "NCCN Non-Small Cell Lung Cancer Staging Guidelines (IASLC Nodal Map)",
        ],
    },
    "Lung Cancer / Bronchogenic Carcinoma": {
        "differentials": [
            {
                "diagnosis": "Primary Non-Small Cell Lung Cancer (Adenocarcinoma / Squamous Cell Carcinoma)",
                "probability": 0.68,
                "evidence": "Spiculated / lobulated solid pulmonary mass within lung parenchyma with potential satellite foci.",
            },
            {
                "diagnosis": "Small Cell Lung Carcinoma (SCLC) / Neuroendocrine Tumor",
                "probability": 0.14,
                "evidence": "Rapidly proliferating thoracic mass, often with hilar/mediastinal nodal involvement.",
            },
            {
                "diagnosis": "Pulmonary Metastases from Extrathoracic Primary",
                "probability": 0.12,
                "evidence": "Multiple discrete solid parenchymal nodules across lung zones.",
            },
            {
                "diagnosis": "Infectious / Necrotizing Granuloma (TB / Fungal Aspergilloma)",
                "probability": 0.06,
                "evidence": "Mass-like parenchymal consolidation mimicking lung neoplasm.",
            },
        ],
        "urgency_stratification": "CRITICAL / HIGH PRIORITY — Urgent Thoracic Oncology & Pulmonology staging workup (NCCN / Lung-RADS 4B/4X).",
        "suggested_confirmatory_tests": [
            "Contrast-Enhanced CT Chest + Upper Abdomen (Liver/Adrenals) with 1mm thin slices",
            "Whole-Body 18F-FDG PET-CT scan for metabolic activity and nodal/distant M-staging",
            "CT-guided transthoracic core needle biopsy or EBUS-TBNA for histopathology",
            "Comprehensive Molecular Biomarker Panel (EGFR, ALK, ROS1, KRAS, BRAF, MET, RET, PD-L1)",
            "Brain MRI with IV contrast (staging for CNS metastasis if locally advanced)",
        ],
        "treatment_considerations_draft": [
            "Multidisciplinary Tumor Board review immediately following tissue + PET-CT staging",
            "Early localized Stage I-II: Surgical lobectomy / anatomic resection or Stereotactic Body Radiotherapy (SBRT)",
            "Locally advanced / Metastatic NSCLC: Biomarker-directed targeted therapy (e.g., Osimertinib if EGFR+) or Chemo-Immunotherapy",
            "Mandatory smoking cessation and baseline Pulmonary Function Tests (PFTs / DLCO) prior to resection",
        ],
        "guidelines_referenced": [
            "NCCN Clinical Practice Guidelines in Oncology: Non-Small Cell Lung Cancer (NSCLC 2024)",
            "American College of Radiology (ACR) Lung-RADS Version 2022 (Category 4B/4X)",
            "Fleischner Society Guidelines for Management of Solid Pulmonary Nodules / Masses",
        ],
    },
    "Pulmonary Nodule / Mass": {
        "differentials": [
            {
                "diagnosis": "Primary Bronchogenic Carcinoma (Adenocarcinoma / SCC)",
                "probability": 0.55,
                "evidence": "Spiculated or solid parenchymal nodule with irregular borders.",
            },
            {
                "diagnosis": "Benign Granuloma (Histoplasmosis / TB / Sarcoidosis)",
                "probability": 0.30,
                "evidence": "Well-circumscribed nodule; prior granulomatous infection.",
            },
            {
                "diagnosis": "Solitary Metastatic Focus",
                "probability": 0.15,
                "evidence": "In patient with known extrathoracic primary malignancy.",
            },
        ],
        "urgency_stratification": "Intermediate — Apply Fleischner Society 2017 risk stratification guidelines.",
        "suggested_confirmatory_tests": [
            "Comparison with prior imaging studies (assess volume doubling time)",
            "Contrast-Enhanced CT Chest with thin-slice (1mm) reconstructions",
            "18F-FDG PET-CT scan if nodule > 8mm for metabolic activity assessment",
            "CT-guided transthoracic needle biopsy or navigational bronchoscopy for tissue diagnosis",
        ],
        "treatment_considerations_draft": [
            "If solid nodule > 8mm and high risk: Multidisciplinary tumor board review, PET-CT, tissue biopsy or surgical resection",
            "If 6-8mm: Follow-up CT at 6-12 months, then at 18-24 months per Fleischner criteria",
            "Smoking cessation counseling and pulmonary function testing",
        ],
        "guidelines_referenced": [
            "Fleischner Society Guidelines for Management of Incidental Pulmonary Nodules (2017)",
            "American College of Radiology (ACR) Lung-RADS Version 2022",
        ],
    },
    "Ground-Glass Opacity (GGO)": {
        "differentials": [
            {
                "diagnosis": "Atypical / Viral Pneumonia (COVID-19, Influenza, CMV, PCP)",
                "probability": 0.55,
                "evidence": "Bilateral peripheral and subpleural ground-glass attenuation.",
            },
            {
                "diagnosis": "Alveolar Hemorrhage Syndrome / Vasculitis",
                "probability": 0.20,
                "evidence": "Associated with hemoptysis, glomerulonephritis, or anticoagulation.",
            },
            {
                "diagnosis": "Drug-Induced Pneumonitis / Hypersensitivity Pneumonitis",
                "probability": 0.15,
                "evidence": "Temporal relationship with cytotoxic drugs, immunotherapy, or organic antigens.",
            },
            {
                "diagnosis": "Minimally Invasive Adenocarcinoma / Lepidic Growth",
                "probability": 0.10,
                "evidence": "Persistent non-resolving subsolid/pure ground-glass nodule.",
            },
        ],
        "urgency_stratification": "Intermediate — Risk of rapid oxygen desaturation in infectious or inflammatory etiologies.",
        "suggested_confirmatory_tests": [
            "Viral multiplex respiratory PCR panel (COVID-19, Influenza A/B, RSV)",
            "Induced sputum or Bronchoalveolar Lavage (BAL) for Pneumocystis jirovecii (Grocott stain/PCR)",
            "Autoimmune serologies (ANCA, ANA, Anti-GBM) if diffuse alveolar hemorrhage suspected",
        ],
        "treatment_considerations_draft": [
            "Targeted antimicrobial/antiviral therapy based on clinical picture and PCR",
            "If PCP suspected in immunocompromised: High-dose TMP-SMX (Co-trimoxazole) + Corticosteroids if PaO2 < 70 mmHg",
            "If hypersensitivity or drug toxicity: Discontinue offending agent; systemic corticosteroid evaluation",
        ],
        "guidelines_referenced": [
            "Infectious Diseases Society of America (IDSA) Guidelines on Viral Pneumonia",
            "ERS / ATS Guidelines on Management of Interstitial Lung Diseases",
        ],
    },
    "Intracranial Hemorrhage": {
        "differentials": [
            {
                "diagnosis": "Hypertensive Intracerebral Hemorrhage (Basal Ganglia / Lobar)",
                "probability": 0.60,
                "evidence": "Hyperdense parenchymal hematoma with surrounding mass effect.",
            },
            {
                "diagnosis": "Hemorrhagic Transformation of Ischemic Infarct",
                "probability": 0.20,
                "evidence": "Petechial or confluent hematoma within known vascular territory.",
            },
            {
                "diagnosis": "Ruptured Cerebral Aneurysm / Arteriovenous Malformation (AVM)",
                "probability": 0.15,
                "evidence": "Subarachnoid or lobar hematoma with vascular nidus.",
            },
            {
                "diagnosis": "Cerebral Amyloid Angiopathy",
                "probability": 0.05,
                "evidence": "Recurrent lobar hemorrhages in elderly normotensive patient.",
            },
        ],
        "urgency_stratification": "CRITICAL EMERGENCY — Immediate neurosurgical and neuro-ICU consultation required.",
        "suggested_confirmatory_tests": [
            "Immediate non-contrast CT head to calculate ICH volume (ABC/2 method)",
            "CT Angiography (CTA) of head/neck — check for 'spot sign' predicting hematoma expansion",
            "Stat Coagulation profile (PT/INR, aPTT, Fibrinogen, Platelet count)",
            "Neurological checks every 15-30 minutes with Glasgow Coma Scale (GCS)",
        ],
        "treatment_considerations_draft": [
            "Blood Pressure control: Target systolic BP 130-140 mmHg using IV labetalol or nicardipine infusion",
            "Urgent reversal of anticoagulation (4-Factor PCC for Warfarin, Idarucizumab for Dabigatran, Andexanet for Factor Xa inhibitors)",
            "Intracranial Pressure (ICP) management: Head elevation 30 degrees, IV Mannitol or Hypertonic saline (3% NaCl)",
            "Emergency neurosurgical evaluation for surgical evacuation or EVD placement",
        ],
        "guidelines_referenced": [
            "AHA / ASA Guideline for the Management of Patients With Spontaneous Intracerebral Hemorrhage",
            "Neurocritical Care Society Guidelines on Management of Acute Intracranial Hemorrhage",
        ],
    },
    "Pulmonary Embolism": {
        "differentials": [
            {
                "diagnosis": "Acute Pulmonary Thromboembolism (PE)",
                "probability": 0.85,
                "evidence": "Intraluminal filling defect within pulmonary arterial tree.",
            },
            {
                "diagnosis": "Chronic Thromboembolic Pulmonary Hypertension (CTEPH)",
                "probability": 0.10,
                "evidence": "Eccentric filling defects, vascular webs, mosaic attenuation.",
            },
            {
                "diagnosis": "Tumor Embolism / Non-Thrombotic Embolism",
                "probability": 0.05,
                "evidence": "Rare intravascular metastatic dissemination or fat/air embolus.",
            },
        ],
        "urgency_stratification": "CRITICAL / URGENT — Stratify hemodynamically into High, Intermediate, or Low Risk.",
        "suggested_confirmatory_tests": [
            "CT Pulmonary Angiography (CTPA) — definitive diagnostic modality",
            "Transthoracic Echocardiogram (TTE) to assess RV strain, McConnel's sign, TAPSE",
            "Serum Troponin and NT-proBNP for myocardial stretch and necrosis stratification",
            "Bilateral lower extremity venous duplex ultrasound for source DVT",
        ],
        "treatment_considerations_draft": [
            "If High-risk PE (Shock / Hypotension SBP < 90 mmHg): Systemic thrombolysis (Alteplase 100mg IV over 2h) or catheter-directed embolectomy",
            "If Intermediate- or Low-risk: Therapeutic anticoagulation initiated immediately (LMWH, Fondaparinux, or direct DOAC: Apixaban / Rivaroxaban)",
            "Oxygenation, hemodynamic inotropic support (Norepinephrine if in shock), avoid fluid boluses",
        ],
        "guidelines_referenced": [
            "ESC / ERS Guidelines for the Diagnosis and Management of Acute Pulmonary Embolism",
            "CHEST Guideline and Expert Panel Report: Antithrombotic Therapy for VTE Disease",
        ],
    },

    # ------------------ MRI Pathologies ------------------
    "Brain Tumor / Neoplasm": {
        "differentials": [
            {
                "diagnosis": "High-Grade Glioma (Glioblastoma, IDH-wildtype)",
                "probability": 0.55,
                "evidence": "Heterogeneously enhancing intra-axial mass with central necrosis and surrounding vasogenic edema.",
            },
            {
                "diagnosis": "Metastatic Brain Neoplasm (Solitary or Multiple)",
                "probability": 0.30,
                "evidence": "Well-circumscribed enhancing lesion at gray-white matter junction with disproportionate edema.",
            },
            {
                "diagnosis": "Primary CNS Lymphoma / Meningioma",
                "probability": 0.10,
                "evidence": "Homogeneous dense enhancement, restricted diffusion, or dural-tail sign.",
            },
            {
                "diagnosis": "Cerebral Pyogenic Abscess",
                "probability": 0.05,
                "evidence": "Ring-enhancing lesion with smooth thin capsule and intense central DWI restriction.",
            },
        ],
        "urgency_stratification": "URGENT — Risk of brain herniation, mass effect, or status epilepticus.",
        "suggested_confirmatory_tests": [
            "MRI Brain with and without IV Gadolinium (Perfusion-weighted, Diffusion-weighted, MR Spectroscopy)",
            "Systemic staging CT (Chest, Abdomen, Pelvis) or whole-body PET-CT to evaluate primary site",
            "Neurosurgical consult for stereotactic biopsy or craniotomy for maximal safe surgical resection",
            "Molecular pathology testing on biopsy: IDH1/2 mutation, MGMT promoter methylation, 1p/19q codeletion",
        ],
        "treatment_considerations_draft": [
            "Vasogenic edema control: Dexamethasone 4-8mg IV/PO q6h with PPI gastroprotection",
            "Seizure prophylaxis: Levetiracetam (Keppra) 500-1000mg BID if symptomatic seizures or cortical involvement",
            "Urgent neurosurgical multidisciplinary oncology referral",
        ],
        "guidelines_referenced": [
            "EANO (European Association of Neuro-Oncology) Guidelines for Diffuse Gliomas",
            "NCCN Clinical Practice Guidelines in Oncology: Central Nervous System Cancers",
        ],
    },
    "Acute Ischemic Stroke": {
        "differentials": [
            {
                "diagnosis": "Acute Ischemic Infarction (Large-Vessel / Lacunar)",
                "probability": 0.85,
                "evidence": "Restricted diffusion (bright on DWI, dark on ADC map) matching arterial territory.",
            },
            {
                "diagnosis": "Transient Ischemic Attack / Reversible Deficit",
                "probability": 0.10,
                "evidence": "Clinical focal neurological deficit with resolved or small ischemic core.",
            },
            {
                "diagnosis": "Stroke Mimic (Hemiplegic Migraine, Seizure / Todd's Paresis)",
                "probability": 0.05,
                "evidence": "Atypical temporal evolution or lack of concordant vascular territory restriction.",
            },
        ],
        "urgency_stratification": "TIME-CRITICAL EMERGENCY ('Time is Brain') — Determine onset time immediately.",
        "suggested_confirmatory_tests": [
            "Stat MRI DWI/FLAIR mismatch assessment OR multimodal perfusion CT",
            "CT / MR Angiography of head and neck (assess Large Vessel Occlusion: ICA, MCA M1/M2)",
            "Continuous cardiac telemetry monitoring for Atrial Fibrillation",
            "Transthoracic / Transesophageal Echocardiogram and Carotid Doppler ultrasound",
        ],
        "treatment_considerations_draft": [
            "If within 4.5 hours of last known normal: IV Thrombolysis (Tenecteplase 0.25 mg/kg or Alteplase 0.9 mg/kg)",
            "If Large Vessel Occlusion within 24 hours (DAWN/DEFUSE-3 criteria): Urgent Endovascular Thrombectomy (EVT)",
            "Antiplatelet therapy: Aspirin 300mg / Dual antiplatelet after 24h post-thrombolytic CT exclusion of hemorrhage",
            "Permissive hypertension: Allow BP up to 220/120 (or 185/110 if thrombolysis planned)",
        ],
        "guidelines_referenced": [
            "AHA / ASA Guidelines for the Early Management of Patients With Acute Ischemic Stroke",
            "ESO (European Stroke Organisation) Guidelines on Endovascular Thrombectomy",
        ],
    },

    # ------------------ Ultrasound Pathologies ------------------
    "Simple Cyst (Hepatic/Renal)": {
        "differentials": [
            {
                "diagnosis": "Benign Simple Renal / Hepatic Cyst (Bosniak I)",
                "probability": 0.92,
                "evidence": "Anechoic lesion with posterior acoustic enhancement, imperceptible wall, no internal septa.",
            },
            {
                "diagnosis": "Minimally Complicated Cyst (Bosniak II)",
                "probability": 0.06,
                "evidence": "Fine hairline thin septation or tiny non-enhancing calcification.",
            },
            {
                "diagnosis": "Cystic Renal Cell Carcinoma / Hydatid Cyst",
                "probability": 0.02,
                "evidence": "Requires evaluation if thick walls, nodular enhancement, or endemic exposure.",
            },
        ],
        "urgency_stratification": "ROUTINE — Benign imaging characteristics with virtually zero malignant potential.",
        "suggested_confirmatory_tests": [
            "No routine follow-up required for classic simple cysts (Bosniak I criteria)",
            "Renal Protocol Contrast-Enhanced CT or MRI only if thick septa or solid wall nodules are observed",
            "Serum creatinine and urinalysis to ensure normal renal baseline",
        ],
        "treatment_considerations_draft": [
            "Reassurance to patient of benign non-neoplastic etiology",
            "Symptomatic management only if cyst is exceptionally large (>10cm) causing local compression",
            "Percutaneous aspiration and sclerotherapy reserved strictly for symptomatic mass effect",
        ],
        "guidelines_referenced": [
            "ACR Appropriateness Criteria: Indeterminate Renal Masses and Simple Cysts",
            "Bosniak Classification of Cystic Renal Masses (Version 2019 Update)",
        ],
    },
    "Cholelithiasis (Gallstone)": {
        "differentials": [
            {
                "diagnosis": "Uncomplicated Cholelithiasis (Symptomatic Biliary Colic)",
                "probability": 0.78,
                "evidence": "Mobile echogenic focus with clean posterior acoustic shadowing in dependent lumen.",
            },
            {
                "diagnosis": "Choledocholithiasis (Common Bile Duct Calculus)",
                "probability": 0.14,
                "evidence": "Gallbladder calculi with possible secondary CBD dilation (>6mm).",
            },
            {
                "diagnosis": "Gallbladder Polyp / Adenomyomatosis",
                "probability": 0.08,
                "evidence": "Non-mobile mucosal projection without acoustic shadowing or comet-tail artifact.",
            },
        ],
        "urgency_stratification": "ROUTINE to INTERMEDIATE — Elective surgical referral unless signs of cholecystitis develop.",
        "suggested_confirmatory_tests": [
            "Liver Function Tests (Total and direct Bilirubin, ALT, AST, Alkaline Phosphatase, GGT)",
            "Serum Lipase and Amylase (rule out acute gallstone pancreatitis)",
            "MRCP (Magnetic Resonance Cholangiopancreatography) if CBD is dilated or LFTs elevated",
        ],
        "treatment_considerations_draft": [
            "If symptomatic biliary colic: NSAIDs (Diclofenac / Ketorolac) for acute pain control",
            "Surgical consultation for Elective Laparoscopic Cholecystectomy to prevent recurrent colic/pancreatitis",
            "Patient education on low-fat diet and warning signs of acute infection (fever, persistent RUQ pain, jaundice)",
        ],
        "guidelines_referenced": [
            "WSES (World Society of Emergency Surgery) Guidelines for Biliary Calculi",
            "EASL Clinical Practice Guidelines on the Prevention, Diagnosis and Treatment of Gallstones",
        ],
    },
    # ------------------ Orthopedic / Bone X-Ray Pathologies ------------------
    "Bone Fracture": {
        "differentials": [
            {
                "diagnosis": "Acute Cortical / Displaced Bone Fracture",
                "probability": 0.78,
                "evidence": "Focal cortical step-off disruption and radiolucent fracture line across osseous shaft.",
            },
            {
                "diagnosis": "Hairline / Non-Displaced Stress Fracture",
                "probability": 0.14,
                "evidence": "Subtle trabecular disruption with focal periosteal reaction or soft-tissue swelling.",
            },
            {
                "diagnosis": "Pathologic Fracture / Osteolytic Lesion",
                "probability": 0.08,
                "evidence": "Evaluate underlying bone mineralization if mechanism of trauma was minimal.",
            },
        ],
        "urgency_stratification": "URGENT — Immobilize affected limb/segment immediately and evaluate distal neurovascular status (pulse, capillary refill, sensation).",
        "suggested_confirmatory_tests": [
            "Orthogonal 2-view radiographs (AP + Lateral) including joints above and below the fracture",
            "Neurovascular & compartment syndrome physical exam (5 P's: Pain, Pallor, Paresthesia, Pulselessness, Paralysis)",
            "Non-contrast CT scan if intra-articular involvement or complex comminution is suspected",
            "Serum Calcium, Phosphate, Vitamin D (25-OH), and Alkaline Phosphatase if low-energy trauma",
        ],
        "treatment_considerations_draft": [
            "Immediate splinting / immobilization in anatomical neutral alignment + limb elevation",
            "Multimodal analgesia (Paracetamol + short-course NSAID only after orthopedic clearance; avoid prolonged high-dose NSAIDs if non-union risk)",
            "Orthopedic Surgery consultation to decide closed reduction & casting vs. surgical ORIF (Open Reduction Internal Fixation)",
            "If open fracture: Stat IV Cefazolin + Tetanus toxoid booster verification",
        ],
        "guidelines_referenced": [
            "AO / OTA Fracture and Dislocation Classification Compendium",
            "American Academy of Orthopaedic Surgeons (AAOS) Clinical Practice Guidelines",
            "Ottawa Clinical Decision Rules for Extremity Radiography",
        ],
    },
    "Joint Dislocation": {
        "differentials": [
            {
                "diagnosis": "Acute Traumatic Joint Dislocation / Subluxation",
                "probability": 0.84,
                "evidence": "Loss of congruity between articular bone surfaces.",
            },
            {
                "diagnosis": "Fracture-Dislocation (Associated Avulsion Fragment)",
                "probability": 0.16,
                "evidence": "Evaluate articular rim for marginal osteochondral avulsion fracture.",
            },
        ],
        "urgency_stratification": "URGENT — Prompt closed reduction after neurovascular assessment to prevent avascular necrosis or nerve traction injury.",
        "suggested_confirmatory_tests": [
            "Pre- and post-reduction orthogonal radiographs",
            "MRI if persistent instability or ligament/labral tear suspected",
        ],
        "treatment_considerations_draft": [
            "Procedural sedation & gentle closed reduction by orthopedic/emergency clinician",
            "Post-reduction immobilization (sling/splint) and repeat neurovascular check",
        ],
        "guidelines_referenced": [
            "AAOS Acute Joint Dislocation Management Guidelines",
        ],
    },

    "Acute Cholecystitis": {
        "differentials": [
            {
                "diagnosis": "Acute Calculous Cholecystitis",
                "probability": 0.88,
                "evidence": "Gallbladder wall thickening (>3mm), pericholecystic fluid, impacted stone, positive sonographic Murphy's sign.",
            },
            {
                "diagnosis": "Acute Acalculous Cholecystitis",
                "probability": 0.07,
                "evidence": "Severe wall inflammation in critically ill/fasting patient without demonstrable calculi.",
            },
            {
                "diagnosis": "Acute Cholangitis / Peptic Ulcer Perforation",
                "probability": 0.05,
                "evidence": "Overlapping RUQ peritoneal signs; assess for Charcot's triad.",
            },
        ],
        "urgency_stratification": "URGENT — Apply Tokyo Guidelines (TG18) severity criteria. Requires inpatient surgical admission.",
        "suggested_confirmatory_tests": [
            "Complete Blood Count (leukocytosis with left shift) and CRP",
            "Comprehensive Metabolic Panel and Liver Function Tests",
            "Blood cultures prior to antibiotic initiation",
            "Hepatobiliary Iminodiacetic Acid (HIDA) cholescintigraphy if ultrasound is indeterminate",
        ],
        "treatment_considerations_draft": [
            "Inpatient admission, NPO (nil per os), and IV isotonic fluid resuscitation",
            "Empirical IV Antimicrobial therapy: Ceftriaxone 1g daily + Metronidazole 500mg TID OR Piperacillin-tazobactam 4.5g TID",
            "Early Laparoscopic Cholecystectomy (recommended within 72 hours of symptom onset)",
            "Percutaneous cholecystostomy tube drainage if patient is unfit/high-risk for emergency surgery",
        ],
        "guidelines_referenced": [
            "Tokyo Guidelines 2018 (TG18) for Management of Acute Cholecystitis and Cholangitis",
            "World Society of Emergency Surgery (WSES) Guidelines on Acute Calculous Cholecystitis",
        ],
    },
}

# ---------------------------------------------------------------------------
# Default Clinical Fallback for unmapped findings
# ---------------------------------------------------------------------------

DEFAULT_CDS: Dict[str, Any] = {
    "differentials": [
        {
            "diagnosis": "Pathological finding as identified by multimodal vision model",
            "probability": 0.70,
            "evidence": "Consistent with radiological features extracted by foundation model backbone.",
        },
        {
            "diagnosis": "Secondary reactive or non-specific inflammatory change",
            "probability": 0.20,
            "evidence": "Localized tissue response or physiological variation.",
        },
        {
            "diagnosis": "Artifact or atypical anatomical variant",
            "probability": 0.10,
            "evidence": "Acquisition parameter or positioning effect requiring correlation.",
        },
    ],
    "urgency_stratification": "ROUTINE — Correlate with patient symptoms, vitals, and laboratory indicators.",
    "suggested_confirmatory_tests": [
        "Clinical review and comprehensive physical examination",
        "Targeted follow-up imaging in appropriate clinical window",
        "Routine baseline hematology and metabolic panel",
    ],
    "treatment_considerations_draft": [
        "Review current medications and clinical trajectory",
        "Symptomatic management as indicated by attending clinician",
        "Seek formal sub-specialty consultation if symptoms persist or escalate",
    ],
    "guidelines_referenced": [
        "American College of Radiology (ACR) Appropriateness Criteria",
        "National Institute for Health and Care Excellence (NICE) Imaging & Clinical Guidelines",
    ],
}


# ---------------------------------------------------------------------------
# CDS Engine Class
# ---------------------------------------------------------------------------

class CDSEngine:
    """
    Synthesizes clinical decision support recommendations from AI findings,
    patient demographic context, and accredited clinical practice guidelines.
    """

    def __init__(self) -> None:
        self.kb = CDS_KNOWLEDGE_BASE

    def _match_finding_to_kb(self, finding_label: str) -> Dict[str, Any]:
        """
        Match a finding label against the CDS knowledge base, preferring exact
        longest key matches and multi-token overlap before single-token fallback.
        """
        label_lower = finding_label.lower()
        for key, entry in sorted(self.kb.items(), key=lambda kv: len(kv[0]), reverse=True):
            if key.lower() in label_lower or label_lower in key.lower():
                return entry

        best_entry: Optional[Dict[str, Any]] = None
        best_hits = 0
        for key, entry in self.kb.items():
            tokens = [t.strip().lower() for t in key.replace("/", " ").replace("-", " ").split() if len(t.strip()) > 3]
            hits = sum(1 for tok in tokens if tok in label_lower)
            if hits > best_hits:
                best_hits = hits
                best_entry = entry

        return best_entry if best_entry is not None and best_hits > 0 else DEFAULT_CDS

    def _determine_urgency_stratification(self, findings: List[Dict[str, Any]]) -> str:
        """
        Select highest clinical urgency stratification among detected findings.
        """
        has_critical = any(f.get("is_critical", False) for f in findings)
        if has_critical:
            for f in findings:
                if f.get("is_critical", False):
                    kb_entry = self._match_finding_to_kb(f.get("label", ""))
                    return kb_entry.get(
                        "urgency_stratification",
                        "CRITICAL EMERGENCY — Immediate medical / surgical review required.",
                    )
            return "CRITICAL EMERGENCY — Immediate medical / surgical review required."

        # Check for high confidence non-critical findings
        for f in findings:
            if float(f.get("confidence", 0.0)) >= 0.75:
                kb_entry = self._match_finding_to_kb(f.get("label", ""))
                urgency = kb_entry.get("urgency_stratification")
                if urgency:
                    return urgency

        return "ROUTINE — Correlate with clinical findings and outpatient workup."

    def generate(
        self,
        findings: List[Dict[str, Any]],
        modality: str = "X-Ray",
        patient_info: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """
        Generates clinical decision support payload conforming to
        the ClinicalDecisionSupport Pydantic schema.
        """
        patient_info = patient_info or {}
        differentials: List[Dict[str, Any]] = []
        all_tests: List[str] = []
        all_treatments: List[str] = []
        all_guidelines: List[str] = []

        if not findings:
            return {
                "differentials": [
                    {
                        "diagnosis": "Normal / Unremarkable Examination",
                        "probability": 0.95,
                        "evidence": "No discrete pathology or structural abnormality identified on imaging.",
                    }
                ],
                "urgency_stratification": "ROUTINE — No urgent acute radiological interventions needed.",
                "suggested_confirmatory_tests": [
                    "Routine follow-up per primary clinical indication",
                    "Repeat imaging only if new symptoms develop",
                ],
                "treatment_considerations_draft": [
                    "Continue baseline supportive care and clinical observation",
                ],
                "guidelines_referenced": [
                    "American College of Radiology (ACR) Practice Parameters",
                ],
                "human_oversight_required": True,
            }

        # Process primary and secondary findings
        for finding in findings:
            label = finding.get("label", "")
            kb_entry = self._match_finding_to_kb(label)
            if kb_entry is DEFAULT_CDS and len(findings) > 1:
                continue

            # Add differentials with finding-specific weighting
            for diff in kb_entry.get("differentials", []):
                # Avoid duplicate diagnoses
                if not any(d["diagnosis"] == diff["diagnosis"] for d in differentials):
                    differentials.append({
                        "diagnosis": diff["diagnosis"],
                        "probability": diff["probability"],
                        "evidence": diff["evidence"],
                    })

            # Collect suggested tests
            for test in kb_entry.get("suggested_confirmatory_tests", []):
                if test not in all_tests:
                    all_tests.append(test)

            # Collect treatments
            for trt in kb_entry.get("treatment_considerations_draft", []):
                if trt not in all_treatments:
                    all_treatments.append(trt)

            # Collect guidelines
            for gdl in kb_entry.get("guidelines_referenced", []):
                if gdl not in all_guidelines:
                    all_guidelines.append(gdl)

        # Sort differentials by descending probability
        differentials.sort(key=lambda x: x["probability"], reverse=True)

        urgency_stratification = self._determine_urgency_stratification(findings)

        # Append age-specific considerations if relevant
        patient_age = patient_info.get("age")
        if patient_age and patient_age >= 65:
            if "Assess geriatric frailty and renal drug dosing adjustments" not in all_treatments:
                all_treatments.append("Geriatric consideration: Adjust antimicrobial/fluid dosages based on estimated GFR; monitor electrolyte balance closely.")

        return {
            "differentials": differentials[:5],  # top 5 ranked
            "urgency_stratification": urgency_stratification,
            "suggested_confirmatory_tests": all_tests[:6],
            "treatment_considerations_draft": all_treatments[:6],
            "guidelines_referenced": all_guidelines[:4],
            "human_oversight_required": True,
        }

    def generate_patient_guidance(
        self,
        findings: List[Dict[str, Any]],
        modality: str = "X-Ray",
        patient_info: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """
        Synthesizes comprehensive patient care instructions, avoidance triggers,
        warning red flags, sequential recovery milestones, and physician-reviewable prescriptions.
        """
        patient_info = patient_info or {}
        top_label = findings[0].get("label", "").lower() if findings else "normal"

        # 1. Disease-tailored Prescriptions
        prescriptions: List[Dict[str, Any]] = []
        things_to_avoid: List[str] = []
        lifestyle_suggestions: List[str] = []
        red_flags: List[str] = []
        sequential_plan: List[Dict[str, Any]] = []

        if "consolidation" in top_label or "pneumonia" in top_label or "infiltration" in top_label:
            prescriptions = [
                {
                    "medication_name": "Amoxicillin + Clavulanic Acid (Augmentin)",
                    "therapeutic_class": "Beta-Lactam / Beta-Lactamase Inhibitor Antibiotic",
                    "used_for": "Used for treating the primary bacterial lung infection causing lobar consolidation and alveolar air-space pus/fluid buildup.",
                    "dosage": "625 mg (or 875/125 mg)",
                    "frequency": "Twice daily (every 12 hours) after meals",
                    "duration": "7 consecutive days",
                    "route": "Oral tablet",
                    "instructions": "Complete full antimicrobial course even if symptoms resolve early. Take at the start of a meal to minimize stomach upset.",
                    "precaution": "Contraindicated in severe penicillin allergy or prior amoxicillin-associated cholestatic jaundice."
                },
                {
                    "medication_name": "Azithromycin (Zithromax)",
                    "therapeutic_class": "Macrolide Antibiotic",
                    "used_for": "Used for covering atypical respiratory bacteria (Mycoplasma, Chlamydia pneumoniae, Legionella) that cause stubborn pneumonia and persistent cough.",
                    "dosage": "500 mg",
                    "frequency": "Once daily (1 hour before or 2 hours after meals)",
                    "duration": "3 - 5 days",
                    "route": "Oral tablet",
                    "instructions": "Swallow whole with full glass of water; space antacids at least 2 hours apart.",
                    "precaution": "Use caution in patients with baseline QT prolongation or concomitant antiarrhythmic drugs."
                },
                {
                    "medication_name": "Paracetamol (Acetaminophen)",
                    "therapeutic_class": "Antipyretic & Non-Opioid Analgesic",
                    "used_for": "Used for reducing high fever, chills, and sharp pleuritic chest wall pain so the patient can breathe deeply comfortably.",
                    "dosage": "650 mg",
                    "frequency": "Every 6 hours as needed for fever > 38.0°C or pleuritic pain",
                    "duration": "As needed (Max 3000 mg / 24 hours)",
                    "route": "Oral tablet",
                    "instructions": "Take with water when febrile or experiencing chest wall ache.",
                    "precaution": "Do not exceed 3000 mg in 24 hours; avoid alcohol or other paracetamol-containing cold medicines."
                },
                {
                    "medication_name": "N-Acetylcysteine (Mucolytic)",
                    "therapeutic_class": "Mucolytic & Expectorant Agent",
                    "used_for": "Used for breaking down thick, sticky airway mucus plugs so infected sputum clears easily from the lungs.",
                    "dosage": "600 mg effervescent tablet",
                    "frequency": "Once daily dissolved in 200 ml water",
                    "duration": "5 - 7 days",
                    "route": "Oral solution",
                    "instructions": "Dissolve completely in room-temperature water and drink immediately.",
                    "precaution": "Use with caution in active peptic ulcer disease or reactive bronchospasm."
                },
                {
                    "medication_name": "Pantoprazole",
                    "therapeutic_class": "Proton Pump Inhibitor (PPI)",
                    "used_for": "Used for protecting the stomach lining against acid irritation and gastritis caused by antibiotics and pain medications.",
                    "dosage": "40 mg",
                    "frequency": "Once daily in the morning 30 minutes before breakfast",
                    "duration": "7 days",
                    "route": "Oral tablet",
                    "instructions": "Take whole before the first meal of the day.",
                    "precaution": "Do not crush or chew enteric-coated tablet."
                }
            ]

            things_to_avoid = [
                "🚫 Active & Passive Tobacco Smoke / Vaping: Severely impairs ciliary clearance and doubles consolidation resolution time.",
                "🚫 Vigorous Physical Exertion & Heavy Lifting: Restrict activity to avoid hypoxemic strain and tachycardia.",
                "🚫 Supine Flat Bed Rest: Lying flat promotes posterior alveolar collapse; keep torso elevated 30-45°.",
                "🚫 Strong OTC Cough Suppressants (e.g., high-dose Codeine / Dextromethorphan): Suppressing the productive cough prevents clearance of infected purulent sputum.",
                "🚫 Chilled Liquids & Extremely Dry Air: Cold air triggers bronchospasm; use warm fluids and gentle room humidification.",
                "🚫 Dehydration: Inadequate hydration thickens airway mucus plugs making breathing harder."
            ]

            lifestyle_suggestions = [
                "💧 High Fluid Intake: Drink 2.5 to 3.0 liters of warm fluids (water, clear broths, herbal teas) daily to thin mucus.",
                "🛌 Semi-Fowler Resting Position: Sleep with 2-3 pillows elevating the head and chest to optimize ventilation-perfusion matching.",
                "🫁 Deep Breathing & Incentive Spirometry: Perform 10 slow, deep diaphragmatic inspirations every waking hour to expand atelectatic alveoli.",
                "🍲 Nutrient-Dense Light Diet: Emphasize easily digestible proteins (lentils, poultry, eggs), zinc, vitamin C, and fresh vegetables.",
                "🌡️ Vital Signs Log: Maintain a written log of body temperature and resting pulse oximetry (SpO2) every 6 hours."
            ]

            red_flags = [
                "🚨 Resting Oxygen Saturation (SpO2) dropping below 92% on ambient room air.",
                "🚨 Respiratory rate exceeding 28 breaths per minute or feeling unable to speak a full sentence.",
                "🚨 Hemoptysis (coughing up fresh bright red blood or dark clots).",
                "🚨 High persistent fever > 39.0°C (102.2°F) failing to respond to antipyretics within 2 hours.",
                "🚨 Confusion, severe lethargy, inability to maintain fluid intake, or blue discoloration of lips/fingers (cyanosis)."
            ]

            sequential_plan = [
                {
                    "step_number": 1,
                    "phase": "Immediate Stabilization & Triage",
                    "timeframe": "Hours 0 — 24",
                    "actions": [
                        "Obtain baseline vitals (Blood pressure, Heart rate, SpO2, Temperature).",
                        "Initiate primary oral antimicrobial and mucolytic regimen immediately after clinical sign-off.",
                        "Collect sputum sample for Gram stain and culture before or at first dose if possible.",
                        "Establish continuous SpO2 monitoring and set up semi-recumbent resting station."
                    ]
                },
                {
                    "step_number": 2,
                    "phase": "Active Antimicrobial Therapy & Symptom De-escalation",
                    "timeframe": "Days 2 — 5",
                    "actions": [
                        "Expect defervescence (fever reduction) within 48 to 72 hours of starting antibiotics.",
                        "If fever persists or dyspnea worsens by Day 3, return immediately for physician reassessment / blood work.",
                        "Perform incentive spirometry hourly; encourage active productive expectoration.",
                        "Maintain strict medication compliance — do not miss or delay doses."
                    ]
                },
                {
                    "step_number": 3,
                    "phase": "Convalescence & Gradual Mobilization",
                    "timeframe": "Days 6 — 14",
                    "actions": [
                        "Complete the full 7-day antibiotic course even if feeling fully recovered.",
                        "Transition from bed rest to short, gentle indoor walking sessions (5-10 minutes).",
                        "Monitor for secondary medication side effects (rash, diarrhea, oral thrush).",
                        "Continue hydration and avoid all environmental smoke or dusty areas."
                    ]
                },
                {
                    "step_number": 4,
                    "phase": "Radiological Clearance & Preventive Immunization",
                    "timeframe": "Weeks 4 — 6",
                    "actions": [
                        "Schedule repeat chest radiograph (PA view) at 6 weeks to confirm complete resolution of lobar consolidation and rule out underlying endobronchial lesion.",
                        "Evaluate candidacy for Pneumococcal conjugate vaccine (PCV20) and annual Influenza immunization.",
                        "Smoking cessation referral if patient is an active smoker."
                    ]
                }
            ]

        elif "effusion" in top_label:
            prescriptions = [
                {
                    "medication_name": "Targeted Broad-Spectrum Antibiotic (e.g. Ceftriaxone / Co-Amoxiclav)",
                    "therapeutic_class": "Broad-Spectrum Systemic Antimicrobial",
                    "used_for": "Used for eliminating bacterial infection in the lung and pleural space that drives parapneumonic exudative fluid accumulation.",
                    "dosage": "As per microbiological sensitivity",
                    "frequency": "Hospital-directed dosing",
                    "duration": "10 - 14 days",
                    "route": "Oral / IV",
                    "instructions": "Initiate promptly once pleural fluid/blood cultures are drawn and adjust based on culture sensitivity.",
                    "precaution": "Check renal clearance and allergy history prior to IV administration."
                },
                {
                    "medication_name": "Paracetamol + Codeine (Mild analgesic)",
                    "therapeutic_class": "Analgesic Combination",
                    "used_for": "Used for controlling sharp pleuritic chest pain during deep breathing and preventing shallow breathing/lung collapse.",
                    "dosage": "500mg / 30mg",
                    "frequency": "Every 8 hours as needed",
                    "duration": "3 - 5 days",
                    "route": "Oral",
                    "instructions": "Take after light food only when pain restricts deep breathing.",
                    "precaution": "Monitor for drowsiness, constipation, or respiratory depression in elderly patients."
                }
            ]
            things_to_avoid = [
                "🚫 Strenuous aerobic exercise or heavy thoracic loading.",
                "🚫 Air travel until pleural fluid status is clinically reassessed.",
                "🚫 Delaying medical consultation if breathlessness worsens on lying down."
            ]
            lifestyle_suggestions = [
                "🛌 Rest lying on the affected side to maximize ventilation in the healthy contralateral lung.",
                "💧 Monitor daily weight and fluid balance carefully.",
                "🥗 Maintain high-protein nutrition to offset fluid protein depletion."
            ]
            red_flags = [
                "🚨 Severe orthopnea (inability to breathe while lying flat).",
                "🚨 Sudden sharp increase in pleuritic chest pain with rapid shallow breathing.",
                "🚨 New high fever with shivering/rigors indicating empyema formation."
            ]
            sequential_plan = [
                {
                    "step_number": 1,
                    "phase": "Diagnostic Fluid Sampling",
                    "timeframe": "Hours 0 — 24",
                    "actions": [
                        "Ultrasound-guided diagnostic thoracentesis with pleural fluid biochemical analysis.",
                        "Calculate Light's criteria (Protein, LDH) to confirm exudate vs transudate."
                    ]
                },
                {
                    "step_number": 2,
                    "phase": "Source Control & Drainage",
                    "timeframe": "Days 2 — 5",
                    "actions": [
                        "If fluid pH < 7.20 or frank pus: place small-bore chest tube.",
                        "Administer targeted systemic antimicrobials."
                    ]
                },
                {
                    "step_number": 3,
                    "phase": "Resolution Monitoring",
                    "timeframe": "Week 2",
                    "actions": [
                        "Repeat bedside thoracic ultrasound to verify fluid resorption.",
                        "Assess re-expansion of underlying lung parenchyma."
                    ]
                }
            ]

        elif "lung cancer" in top_label or "bronchogenic" in top_label or "carcinoma" in top_label or "pulmonary" in top_label or "nodule" in top_label or "lung" in top_label:
            prescriptions = [
                {
                    "medication_name": "Budesonide / Formoterol (or Symptomatic Bronchodilator)",
                    "therapeutic_class": "Inhaled Corticosteroid / Bronchodilator (Airway Symptom Relief)",
                    "used_for": "Used for easing persistent dry cough, airway irritation, or mild exertional shortness of breath while urgent CT/PET-CT and lung biopsy staging are completed.",
                    "dosage": "As clinically indicated",
                    "frequency": "Twice daily or as directed",
                    "duration": "Short term pending thoracic oncology / pulmonology review",
                    "route": "Inhalation",
                    "instructions": "Rinse mouth thoroughly after each inhaled corticosteroid dose to prevent oral thrush.",
                    "precaution": "Symptom relief only; does not replace contrast CT chest, PET-CT, or tissue biopsy staging."
                },
                {
                    "medication_name": "Paracetamol (Acetaminophen — Chest/Pleuritic Ache)",
                    "therapeutic_class": "Non-Opioid Analgesic",
                    "used_for": "Used for relieving dull thoracic wall or pleuritic discomfort safely without masking fever or bleeding risk prior to CT-guided biopsy.",
                    "dosage": "500 - 650 mg",
                    "frequency": "Every 6 - 8 hours as needed",
                    "duration": "Short term during diagnostic workup",
                    "route": "Oral tablet",
                    "instructions": "Take with water; avoid aspirin/NSAIDs before biopsy unless cleared by pulmonology.",
                    "precaution": "Do not exceed 3000 mg in 24 hours."
                }
            ]
            things_to_avoid = [
                "🚫 ALL tobacco products, vaping, secondhand smoke, and occupational carcinogens (radon, asbestos, diesel exhaust).",
                "🚫 Blood-Thinning NSAIDs / Aspirin Without Clearance: May need temporary hold before CT-guided lung biopsy or bronchoscopy.",
                "🚫 Delaying Contrast Chest CT, PET-CT, or Tissue Biopsy Appointments.",
                "🚫 Unverified alternative/herbal remedies that delay definitive oncology staging."
            ]
            lifestyle_suggestions = [
                "🚭 Immediate Enrollment in Structured Smoking Cessation Support.",
                "🥗 High-Protein Antioxidant Nutrition: Balanced protein (eggs, lentils, lean poultry, fish) and cruciferous vegetables to preserve strength during workup.",
                "🫁 Baseline Pulmonary Function & Oxygen Tracking: Record resting breathlessness and SpO2 before thoracic oncology consult."
            ]
            red_flags = [
                "🚨 Hemoptysis (coughing up blood or blood-streaked sputum).",
                "🚨 Rapidly worsening shortness of breath, chest pain, or resting SpO2 < 92%.",
                "🚨 Unexplained weight loss (>5%), persistent hoarseness, or facial/neck swelling (SVC compression sign)."
            ]
            sequential_plan = [
                {
                    "step_number": 1,
                    "phase": "Urgent Thoracic Staging & Prior Imaging Comparison",
                    "timeframe": "Days 1 — 3",
                    "actions": [
                        "Obtain contrast-enhanced CT Chest & Upper Abdomen plus 18F-FDG PET-CT to stage primary mass, satellite nodules, and hilar/mediastinal nodes.",
                        "Urgent Pulmonology / Thoracic Oncology referral."
                    ]
                },
                {
                    "step_number": 2,
                    "phase": "Tissue Biopsy & Molecular Profiling",
                    "timeframe": "Days 4 — 14",
                    "actions": [
                        "Perform CT-guided core biopsy or EBUS-TBNA for definitive histopathology.",
                        "Run comprehensive genomic biomarkers (EGFR, ALK, ROS1, KRAS, PD-L1) and baseline PFTs."
                    ]
                },
                {
                    "step_number": 3,
                    "phase": "Multidisciplinary Tumor Board Definitive Therapy",
                    "timeframe": "Weeks 2 — 6",
                    "actions": [
                        "Finalize Stage-guided plan: curative surgical lobectomy/SBRT vs targeted therapy / chemo-immunotherapy.",
                        "Initiate pulmonary rehabilitation and nutritional optimization."
                    ]
                }
            ]

        elif "fracture" in top_label or "dislocation" in top_label or "osteoarthritis" in top_label:
            prescriptions = [
                {
                    "medication_name": "Paracetamol (Acetaminophen)",
                    "therapeutic_class": "Non-Opioid Analgesic (Bone-Safe First Line)",
                    "used_for": "Used for relieving acute fracture or dislocation pain without slowing early osteoblast bone-callus remodeling.",
                    "dosage": "650 mg",
                    "frequency": "Every 6 - 8 hours as needed for acute fracture pain",
                    "duration": "5 - 7 days (Max 3000 mg / 24h)",
                    "route": "Oral tablet",
                    "instructions": "Take with water after light food for consistent pain control during splinting/casting.",
                    "precaution": "Do not exceed 3000 mg daily hepatic limit; avoid alcohol."
                },
                {
                    "medication_name": "Calcium Carbonate + Vitamin D3 (Cholecalciferol)",
                    "therapeutic_class": "Bone Mineralization & Osteogenic Supplement",
                    "used_for": "Used for supplying essential calcium ions and vitamin D3 needed to harden the bridging bone callus and speed fracture union.",
                    "dosage": "500 mg Calcium / 1000 IU Vit D3",
                    "frequency": "Once or twice daily after meals",
                    "duration": "6 - 12 weeks during bone union",
                    "route": "Oral tablet",
                    "instructions": "Take after lunch/dinner to maximize calcium intestinal absorption.",
                    "precaution": "Monitor serum calcium if patient has prior kidney stones (nephrolithiasis) or hypercalcemia."
                },
                {
                    "medication_name": "Trypsin-Chymotrypsin / Serratiopeptidase (Optional Anti-Edema)",
                    "therapeutic_class": "Proteolytic Anti-Inflammatory & Anti-Edema Enzyme",
                    "used_for": "Used for shrinking post-traumatic soft-tissue swelling and hematoma tightness around the fractured bone/cast.",
                    "dosage": "10 mg",
                    "frequency": "Twice daily 30 minutes before meals",
                    "duration": "5 days",
                    "route": "Oral tablet",
                    "instructions": "Swallow enteric tablet whole before food; do not crush.",
                    "precaution": "Use caution in bleeding disorders or concurrent blood-thinning therapy."
                },
                {
                    "medication_name": "Pantoprazole",
                    "therapeutic_class": "Proton Pump Inhibitor (PPI)",
                    "used_for": "Used for preventing gastric acidity and stomach ulcers if short-course NSAIDs are added by the orthopedic surgeon.",
                    "dosage": "40 mg",
                    "frequency": "Once daily before breakfast",
                    "duration": "7 days",
                    "route": "Oral tablet",
                    "instructions": "Take 30 minutes prior to morning meal on an empty stomach.",
                    "precaution": "Take consistently before breakfast while on pain medications."
                }
            ]
            things_to_avoid = [
                "Weight-Bearing & Forceful Movement: Do not put weight, lift, or twist the injured bone/joint until orthopedic clearance.",
                "Tight Non-Medical Wrapping / Oil Massage: Traditional tight bandages or forceful manipulation can cause displacement or compartment syndrome.",
                "Smoking & Alcohol: Nicotine constricts bone micro-vessels and significantly delays bone union / increases non-union risk.",
                "Wet or Damaged Cast/Splint: Keep plaster/fiberglass dry; never insert sharp objects inside a cast to scratch.",
                "Long-Term Unsupervised NSAIDs: High-dose prolonged NSAIDs may slow osteoblast bone healing—consult your orthopedist."
            ]
            lifestyle_suggestions = [
                "Strict Limb Elevation & Ice (First 48h): Elevate injured extremity above heart level to reduce throbbing swelling; apply wrapped ice packs 15 mins every 3 hours.",
                "High-Protein & Calcium-Rich Diet: Include milk, yogurt, paneer, eggs, leafy greens, almonds, and vitamin C (citrus) for collagen matrix repair.",
                "Gentle Finger/Toe Wiggling: Keep un-immobilized distal digits moving gently to maintain venous circulation."
            ]
            red_flags = [
                "Pain out of proportion to injury or escalating despite rest/elevation (Compartment Syndrome warning).",
                "Numbness, tingling ('pins and needles'), pale/bluish discoloration, or coldness in fingers or toes distal to the injury.",
                "Inability to wiggle fingers or toes, or foul smell / fever / pus under a cast."
            ]
            sequential_plan = [
                {
                    "step_number": 1,
                    "phase": "Immediate Immobilization & Neurovascular Check",
                    "timeframe": "Hours 0 — 24",
                    "actions": [
                        "Immobilize the injured region with a temporary splint/sling and keep elevated above heart level.",
                        "Obtain orthogonal 2-view X-rays (AP + Lateral) and confirm intact distal pulse and sensation.",
                        "Consult Orthopedic Surgeon to determine casting vs. reduction/surgical fixation (ORIF)."
                    ]
                },
                {
                    "step_number": 2,
                    "phase": "Definitive Stabilization & Swelling Control",
                    "timeframe": "Days 2 — 7",
                    "actions": [
                        "Apply definitive cast/brace once acute soft-tissue swelling subsides (or complete surgical fixation).",
                        "Monitor daily for cast tightness, skin pressure, or distal numbness.",
                        "Follow analgesia and Calcium/Vitamin D3 supplementation schedule."
                    ]
                },
                {
                    "step_number": 3,
                    "phase": "Bone Callus Formation & Alignment Verification",
                    "timeframe": "Weeks 2 — 6",
                    "actions": [
                        "Repeat check X-rays at Week 2 and Week 6 to verify maintained alignment and bridging bone callus.",
                        "Continue avoiding impact or unapproved weight-bearing until union is visible."
                    ]
                },
                {
                    "step_number": 4,
                    "phase": "Cast Removal & Structured Physiotherapy",
                    "timeframe": "Weeks 6 — 12",
                    "actions": [
                        "Gradual weight-bearing and supervised physiotherapy to restore joint range of motion and muscle strength.",
                        "Return to full sports/heavy labor only after orthopedic confirmation of solid cortical union."
                    ]
                }
            ]

        elif "intracranial" in top_label or "brain" in top_label or "cerebral" in top_label or "glioma" in top_label or "edema" in top_label or "stroke" in top_label or "hemorrhage" in top_label:
            prescriptions = [
                {
                    "medication_name": "Dexamethasone (Specialist Neuro-Initiated)",
                    "therapeutic_class": "Potent Corticosteroid (Cerebral Anti-Edema)",
                    "used_for": "Used for rapidly reducing peritumoral vasogenic brain swelling (edema) and lowering dangerous intracranial pressure/morning headaches around an intracranial lesion.",
                    "dosage": "4 mg (or specialist-directed taper)",
                    "frequency": "Every 6 - 12 hours after neurosurgical evaluation",
                    "duration": "Short acute stabilization with gradual physician-guided taper",
                    "route": "Oral / IV",
                    "instructions": "Take morning/afternoon doses with food to reduce insomnia and gastric irritation; NEVER stop abruptly after multi-day use.",
                    "precaution": "Withhold until acute intracranial hemorrhage or primary CNS lymphoma biopsy needs are cleared by neurosurgery; monitor blood glucose closely."
                },
                {
                    "medication_name": "Levetiracetam (Keppra)",
                    "therapeutic_class": "Antiepileptic / Seizure Prophylaxis Agent",
                    "used_for": "Used for preventing focal or generalized seizures caused by cortical brain irritation from mass effect or surrounding FLAIR edema.",
                    "dosage": "500 mg",
                    "frequency": "Twice daily (every 12 hours)",
                    "duration": "Per neuro-oncology / neurology protocol",
                    "route": "Oral / IV",
                    "instructions": "Maintain consistent 12-hourly schedule with or without food; avoid abrupt discontinuation.",
                    "precaution": "Adjust dose in renal impairment; monitor for mood irritability or excessive somnolence."
                },
                {
                    "medication_name": "Pantoprazole",
                    "therapeutic_class": "Proton Pump Inhibitor (PPI)",
                    "used_for": "Used for preventing steroid-induced stomach ulcers and stress gastritis while receiving Dexamethasone therapy.",
                    "dosage": "40 mg",
                    "frequency": "Once daily before breakfast",
                    "duration": "Throughout corticosteroid course",
                    "route": "Oral tablet",
                    "instructions": "Swallow whole 30 minutes prior to morning meal.",
                    "precaution": "Continue daily until corticosteroid taper is complete."
                }
            ]
            things_to_avoid = [
                "🚫 Driving or Operating Heavy Machinery: Risk of sudden seizures, visual field loss, or altered alertness.",
                "🚫 Blood-Thinning NSAIDs / Aspirin Without Clearance: Increases risk of intratumoral or intracranial bleeding.",
                "🚫 Straining (Heavy Lifting, Valsalva, Constipation): Spikes intracranial venous pressure.",
                "🚫 Alcohol & Sedatives: Lowers seizure threshold and masks neurological deterioration."
            ]
            lifestyle_suggestions = [
                "🛌 Head-of-Bed Elevation (30°): Improves cerebral venous drainage and eases morning pressure headaches.",
                "📝 Seizure & Vision Symptom Log: Record any focal twitching, speech slurring, or headache timing for neurosurgery.",
                "💧 Balanced Hydration & Blood Sugar Checks: Essential if corticosteroids are started."
            ]
            red_flags = [
                "🚨 New-onset generalized or focal seizure lasting > 2 minutes.",
                "🚨 Sudden severe worsening of headache with projectile vomiting or unequal pupils.",
                "🚨 Acute limb weakness, facial droop, slurred speech, or sudden drowsiness/confusion (Herniation warning)."
            ]
            sequential_plan = [
                {
                    "step_number": 1,
                    "phase": "Urgent Neuroimaging Contrast Characterization",
                    "timeframe": "Hours 0 — 24",
                    "actions": [
                        "Obtain urgent MRI Brain with/without IV Gadolinium (T1CE, DWI, Perfusion) to delineate enhancing margins vs. edema.",
                        "Urgent Neurosurgery & Neurology review for mass effect, midline shift, and steroid/antiepileptic initiation."
                    ]
                },
                {
                    "step_number": 2,
                    "phase": "Edema Stabilization & Surgical Planning",
                    "timeframe": "Days 2 — 7",
                    "actions": [
                        "Titrate cerebral edema control and monitor blood glucose/electrolytes closely.",
                        "Plan stereotactic biopsy or maximal safe neurosurgical resection with molecular markers (IDH, MGMT, 1p/19q)."
                    ]
                },
                {
                    "step_number": 3,
                    "phase": "Multidisciplinary Neuro-Oncology Care",
                    "timeframe": "Weeks 2 — 6",
                    "actions": [
                        "Review histopathology at tumor board to guide targeted radiotherapy/chemotherapy if neoplastic.",
                        "Initiate neuro-rehabilitation (speech, motor, occupational therapy) if focal deficits exist."
                    ]
                }
            ]

        elif "cyst" in top_label or "gallstone" in top_label or "cholecyst" in top_label:
            prescriptions = [
                {
                    "medication_name": "Antispasmodic / Analgesic (Drotaverine / Hyoscine)",
                    "therapeutic_class": "Smooth-Muscle Antispasmodic",
                    "used_for": "Used for relaxing painful gallbladder and bile-duct smooth muscle spasms during acute biliary colic episodes.",
                    "dosage": "40 - 80 mg",
                    "frequency": "Three times daily as needed for biliary colic",
                    "duration": "3 - 5 days during acute discomfort",
                    "route": "Oral tablet",
                    "instructions": "Take with water when post-meal right upper abdominal cramping occurs.",
                    "precaution": "Contraindicated in narrow-angle glaucoma, severe hepatic impairment, or urinary retention."
                },
                {
                    "medication_name": "Ursodeoxycholic Acid (UDCA)",
                    "therapeutic_class": "Bile Acid Litholytic Agent",
                    "used_for": "Used for lowering cholesterol saturation in bile to gradually dissolve small radiolucent gallstones when surgery is deferred.",
                    "dosage": "300 mg",
                    "frequency": "Twice daily with meals",
                    "duration": "As directed by gastroenterologist (typically 3-6 months)",
                    "route": "Oral capsule",
                    "instructions": "Take consistently with food and complete scheduled repeat abdominal ultrasounds.",
                    "precaution": "Regular liver function test monitoring required; ineffective for calcified stones."
                }
            ]
            things_to_avoid = [
                "🚫 High-Fat & Deep-Fried Foods: Butter, cheese, greasy fast foods trigger intense gallbladder contraction.",
                "🚫 Large Heavy Meals: Eat smaller, frequent meals instead of heavy dinners.",
                "🚫 Prolonged Fasting / Crash Diets: Rapid weight loss increases cholesterol saturation in bile.",
                "🚫 Refined Sugars and Excessive Dairy Fats: Promotes biliary stasis."
            ]
            lifestyle_suggestions = [
                "🥗 Low-Fat High-Fiber Diet: Whole grains, oats, steamed vegetables, lean chicken breast, and fish.",
                "💧 Abundant Water Intake: 2.5 - 3.0 liters of plain water daily.",
                "🏃 Gradual Weight Management: Aim for safe weight loss (0.5 - 1 kg per week)."
            ]
            red_flags = [
                "🚨 Severe unremitting right upper quadrant abdominal pain lasting > 4 hours.",
                "🚨 High fever with chills and yellowing of eyes/skin (Jaundice) — indicates acute cholangitis.",
                "🚨 Persistent vomiting with inability to retain fluids."
            ]
            sequential_plan = [
                {
                    "step_number": 1,
                    "phase": "Dietary Adjustment & Colic Control",
                    "timeframe": "Week 1",
                    "actions": [
                        "Transition immediately to ultra-low fat dietary regimen.",
                        "Check liver function tests (LFTs) and serum amylase/lipase."
                    ]
                },
                {
                    "step_number": 2,
                    "phase": "Surgical Gastroenterology Consultation",
                    "timeframe": "Weeks 2 — 4",
                    "actions": [
                        "Consult general surgeon for elective laparoscopic cholecystectomy evaluation if symptomatic.",
                        "Discuss benefits of definitive surgical cure vs recurrence risk."
                    ]
                }
            ]

        else:
            # Universal clinical safety fallback guidance
            prescriptions = [
                {
                    "medication_name": "Clinician-Tailored Supportive Therapy",
                    "therapeutic_class": "Individualized Symptomatic Regimen",
                    "used_for": "Used for addressing the patient's primary presenting discomfort only after direct physician verification of imaging findings and vitals.",
                    "dosage": "As tailored by physician",
                    "frequency": "Per doctor directions",
                    "duration": "As indicated",
                    "route": "Oral",
                    "instructions": "Undergo comprehensive in-person medical evaluation before beginning new medications.",
                    "precaution": "Always disclose existing allergies, renal/hepatic history, and ongoing drug regimens."
                }
            ]
            things_to_avoid = [
                "🚫 Self-Medicating with OTC Antibiotics or Corticosteroids without clinician sign-off.",
                "🚫 Ignoring progressive or worsening symptoms.",
                "🚫 Strenuous physical exertion beyond comfortable baseline."
            ]
            lifestyle_suggestions = [
                "💧 Maintain optimal hydration and balanced nutrition.",
                "🛌 Ensure 7-8 hours of quality restorative sleep.",
                "📝 Keep a daily symptom diary noting timing, severity, and triggers."
            ]
            red_flags = [
                "🚨 Sudden onset of severe breathlessness, chest pressure, or syncope.",
                "🚨 High persistent fever or acute focal neurological deficits.",
                "🚨 Severe intractable pain unresponsive to baseline analgesia."
            ]
            sequential_plan = [
                {
                    "step_number": 1,
                    "phase": "Initial Diagnostic Review",
                    "timeframe": "Day 1 — 3",
                    "actions": [
                        "Review AI imaging report with primary care physician or specialist.",
                        "Correlate findings with physical examination and baseline laboratory tests."
                    ]
                },
                {
                    "step_number": 2,
                    "phase": "Follow-Up & Surveillance",
                    "timeframe": "Weeks 2 — 4",
                    "actions": [
                        "Follow scheduled medical appointments.",
                        "Repeat diagnostic imaging if indicated by attending clinician."
                    ]
                }
            ]

        return {
            "things_to_avoid": things_to_avoid,
            "lifestyle_and_diet_recommendations": lifestyle_suggestions,
            "red_flag_warning_symptoms": red_flags,
            "sequential_care_plan": sequential_plan,
            "prescriptions_draft": prescriptions,
        }

