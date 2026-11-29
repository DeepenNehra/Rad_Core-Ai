# MEDIVISTA AI — Multimodal Medical Imaging & Clinical Decision Support

<p align="center">
  <strong>Evidence-Grounded Radiology Copilot for All-Body X-Ray, 3D MRI (.nii), CT &amp; Ultrasound</strong><br/>
  <em>8-Stage Traceable AI Evidence Chain · Real 3D Anatomical Viewer · Comprehensive ACR Reports &amp; Draft Rx</em>
</p>

<p align="center">
  <img alt="FastAPI" src="https://img.shields.io/badge/Backend-FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white" />
  <img alt="React" src="https://img.shields.io/badge/Frontend-React%2018%20%2B%20TypeScript-292524?style=flat-square&logo=react&logoColor=FFB7B2" />
  <img alt="Three.js" src="https://img.shields.io/badge/3D%20Viewer-Three.js%20GLB-FFB7B2?style=flat-square" />
  <img alt="Microsoft BiomedCLIP" src="https://img.shields.io/badge/Vision--Language-BioViL--T%20%26%20BiomedCLIP-0f766e?style=flat-square" />
  <img alt="PostgreSQL" src="https://img.shields.io/badge/Database-PostgreSQL%20%2F%20SQLite-336791?style=flat-square&logo=postgresql&logoColor=white" />
</p>

---

## System Architecture

![MEDIVISTA AI System Flow](Medivista_AI_System_Flow.png)

Every uploaded scan executes a deterministic **8-Stage Traceable Evidence Chain**:

```text
1. Ingestion & Auto-Slicing (DICOM / NIfTI .nii / NRRD / 16-bit TIFF / Raster)
   └─▶ 2. Radiometric Windowing & Polarity Calibration
       └─▶ 3. Vision-Language Pathology Screening (52+ Pathologies)
           └─▶ 4. Epistemic Uncertainty Gate (Abstains < 50% Confidence)
               └─▶ 5. Spatial Bounding-Box & Salience Heatmap Grounding
                   └─▶ 6. Structured ACR-Style Radiology Report
                       └─▶ 7. Evidence-Grounded CDS, Draft Rx ("Used For") & Phased Recovery
                           └─▶ 8. JWT-Protected Audit Persistence & Physician Sign-Off
```

---

## Key Capabilities

| Area | Highlights |
| :--- | :--- |
| **Multimodal Coverage (52+ Pathologies)** | **Chest X-Ray** (`BioViL-T`), **All-Body Bone & Fracture X-Ray** (arm, wrist, leg, knee, spine, ribs via `BiomedCLIP` + cortical gradient tracing), **CT Scan**, **MRI Scan**, and **Ultrasound**. |
| **Volumetric & Clinical File Formats** | Native zero-dependency parser for **3D NIfTI (`.nii`, `.nii.gz`)** (e.g., BraTS FLAIR/T1/T2 with peak lesion key-slice selection & voxel metadata), **NRRD (`.nrrd`)**, **Single & Multi-Frame DICOM (`.dcm`, `.dicom`, `.ima`)**, **16-bit TIFF (`.tif`, `.tiff`)**, and **PNG / JPG / WebP / BMP**. |
| **Detailed 7-Section Reports & Rx** | Organ-by-organ anatomical breakdown, modality-accurate regions & impressions, calibrated confidence metrics, and **Physician-Reviewable Rx** listing each medicine's **Therapeutic Class**, explicit **Used For (Clinical Purpose)**, dosage, instructions, precautions, avoidance triggers, and 4-phase care milestones—exportable to `.txt` and hospital **A4 PDF** with embedded AI scan overlays. |
| **Protected Clinician Portal & 3D UI** | Warm tactile *"Softly"* clinical interface featuring an interactive **Three.js GLB 3D Anatomical Viewer** (Full Human Skeleton, Heart & Vessels, Brain Atlas), 30-day JWT + bcrypt authentication, and strictly locked `/workstation` and `/history` routes. |
| **Full ML Cloud Deployment Stack** | Includes lightweight Render deployment (`backend/Dockerfile`) and full PyTorch + Microsoft `BiomedCLIP` Docker Compose stack for **Vultr / Ubuntu** (`docker-compose.vultr.yml` + `Caddyfile` HTTPS + PostgreSQL). |

---

## Repository Structure

```text
MEDIVISTA-AI/
├── backend/
│   ├── main.py                          # FastAPI entrypoint, CORS & startup DB migration
│   ├── Dockerfile                       # Lean cloud Dockerfile (512MB-compatible)
│   ├── Dockerfile.ml                    # Full PyTorch + BiomedCLIP ML Dockerfile (Vultr)
│   ├── requirements.deploy.txt          # Lean API dependencies
│   ├── requirements.ml.txt              # Full vision-language dependencies
│   └── app/
│       ├── api/routes.py                # Auth, /analyze, /health, /modalities, /history, sign-off
│       ├── core/                        # Config (30-day JWT) & bcrypt password security
│       ├── database/                    # SQLAlchemy ORM & auto-migrating SQLite/PostgreSQL session
│       ├── ml/                          # Preprocessing (.nii/.dcm/.nrrd), detector, uncertainty, grounding, report, CDS
│       ├── schemas/                     # Pydantic contracts (including PrescriptionItem therapeutic_class & used_for)
│       └── services/                    # 8-stage pipeline orchestrator
├── frontend/
│   ├── public/models/                   # Real anatomical 3D .glb meshes (skeleton, heart, brain)
│   ├── public/draco/                    # Bundled Three.js Draco mesh decoders
│   └── src/
│       ├── api/client.ts                # Axios client with Bearer JWT attachment
│       ├── components/                  # Header, Medical3DViewer, AuthModal, UploadPanel, ImageViewer, FindingsPanel, ReportPanel, CDSPanel, PatientGuidancePanel, EvidenceChain
│       ├── pages/                       # LandingPage (/), HomePage (/workstation), HistoryPage (/history)
│       ├── utils/reportDownloader.ts    # 7-section A4 Printable PDF (with scan overlays & Rx Used For) + TXT export
│       └── App.tsx                      # RequireAuth route guards & global analog grain overlay
├── tests/                               # API, detector & end-to-end pipeline verification suite
├── data/sample_images/                  # Sample chest X-ray & brain MRI scans
├── docker-compose.vultr.yml             # Vultr production stack (Postgres 16 + BiomedCLIP + Caddy HTTPS)
├── Caddyfile                            # Automatic TLS reverse proxy
├── VULTR_DEPLOY.md                      # Step-by-step Vultr 4GB/8GB deployment guide
├── DEPLOYMENT.md                        # Render / Railway / Vercel setup notes
└── README.md
```

---

## Quickstart (Local Development)

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** and **npm**

### 1. Start Backend (FastAPI)

```bash
cd backend
pip install -r requirements.deploy.txt
uvicorn main:app --reload --port 8000
```

- Swagger API Docs: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/api/v1/health`

### 2. Start Frontend (Vite + React)

```bash
cd frontend
npm install
npm run dev
```

- Web Portal: `http://localhost:3000`
- Demo Clinician Account: `dr.nehra` / `doctor123` (or register any new clinician account via Sign Up)

---

## Cloud Deployment

- **Recommended Full ML + Persistent Postgres (Vultr + Vercel):** Follow [VULTR_DEPLOY.md](VULTR_DEPLOY.md) to run `docker compose -f docker-compose.vultr.yml up -d --build` with `BiomedCLIP` active 24/7 and connect your Vercel frontend via `VITE_API_BASE_URL`.
- **Managed Blueprints (Render / Railway):** See [DEPLOYMENT.md](DEPLOYMENT.md).

---

## Clinical Safety Disclaimer

> **Research & Clinical Decision Support Prototype:** MEDIVISTA AI is not an autonomous diagnostic device. All confidence scores, spatial localizations, radiology drafts, and prescription suggestions pass through an epistemic uncertainty gate and **require mandatory review and sign-off by a licensed clinician** before any medical decision or treatment.
