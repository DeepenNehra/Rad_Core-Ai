import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Cpu,
  Layers,
  Brain,
  HeartPulse,
  Radio,
  ArrowLeft,
  Download,
  Printer,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Activity,
  Bone,
} from 'lucide-react';
import { UploadPanel } from '../components/UploadPanel';
import { AnalysisLoader } from '../components/AnalysisLoader';
import { ImageViewer } from '../components/ImageViewer';
import { FindingsPanel } from '../components/FindingsPanel';
import { ReportPanel } from '../components/ReportPanel';
import { CDSPanel } from '../components/CDSPanel';
import { PatientGuidancePanel } from '../components/PatientGuidancePanel';
import { EvidenceChain } from '../components/EvidenceChain';
import { api } from '../api/client';
import { StudyAnalysisResponse } from '../types';
import { MriSlicePanel } from '../utils/niftiMultiSlice';
import { printClinicalReport, downloadReportText } from '../utils/reportDownloader';
import { useAuth } from '../context/AuthContext';

const MODALITY_CARDS = [
  {
    key: 'X-Ray',
    title: 'X-Ray (Auto: Chest & Bone)',
    count: '22 Pathologies',
    model: 'BioViL-T + BiomedCLIP Auto-Router',
    summary:
      'Automatically distinguishes Chest vs. Limb/Bone X-rays: Pneumonia, Effusion, Cardiomegaly, Pneumothorax & any-body Bone Fractures.',
    icon: Layers,
    accent: 'text-teal-700 border-teal-200 bg-teal-50',
  },
  {
    key: 'X-Ray (Bone / Fracture)',
    title: 'Bone & Fracture X-Ray (All Body)',
    count: '8 Ortho Pathologies',
    model: 'microsoft/BiomedCLIP + Cortex Trace',
    summary:
      'Supports arm, wrist, hand, femur, tibia, knee, ankle, shoulder, clavicle, ribs & spine: Acute Fracture, Hairline/Stress, Dislocation, OA.',
    icon: Bone,
    accent: 'text-amber-700 border-amber-200 bg-amber-50',
  },
  {
    key: 'CT',
    title: 'CT Scan',
    count: '12 Pathologies',
    model: 'microsoft/BiomedCLIP-PubMedBERT',
    summary:
      'Lung Cancer / Bronchogenic Carcinoma, Pulmonary Nodule, Ground-Glass Opacity, Pleural Effusion, Mediastinal Lymphadenopathy, Intracranial Hemorrhage.',
    icon: Cpu,
    accent: 'text-sky-700 border-sky-200 bg-sky-50',
  },
  {
    key: 'MRI',
    title: 'MRI Scan',
    count: '10 Pathologies',
    model: 'microsoft/BiomedCLIP-PubMedBERT',
    summary:
      'Brain Tumor/Neoplasm, Vasogenic Edema, Acute Ischemic Stroke, Lumbar Disc Herniation, ACL Tear, Hydrocephalus.',
    icon: Brain,
    accent: 'text-indigo-700 border-indigo-200 bg-indigo-50',
  },
  {
    key: 'Ultrasound',
    title: 'Ultrasound',
    count: '10 Pathologies',
    model: 'microsoft/BiomedCLIP-PubMedBERT',
    summary:
      'Simple Cyst, Cholelithiasis (Gallstones), Acute Cholecystitis, Ascites, Deep Vein Thrombosis, Thyroid Nodule.',
    icon: Radio,
    accent: 'text-emerald-700 border-emerald-200 bg-emerald-50',
  },
];

export const HomePage: React.FC = () => {
  const location = useLocation();
  const { isAuthenticated, openAuthModal } = useAuth();
  const [analysisResult, setAnalysisResult] = useState<StudyAnalysisResponse | null>(null);
  const [mriPanels, setMriPanels] = useState<MriSlicePanel[]>([]);
  const [selectedModality, setSelectedModality] = useState<string>('X-Ray');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSigningOff, setIsSigningOff] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Allow HistoryPage to open a persisted study directly in the workstation
  useEffect(() => {
    const state = location.state as { loadedStudy?: StudyAnalysisResponse } | null;
    if (state?.loadedStudy) {
      setAnalysisResult(state.loadedStudy);
      setMriPanels([]);
      setErrorMessage(null);
    }
  }, [location.state]);

  const handleAnalyze = async (formData: FormData, panels?: MriSlicePanel[]) => {
    setIsLoading(true);
    setErrorMessage(null);
    setMriPanels(panels || []);
    try {
      const data = await api.analyzeStudy(formData);
      setAnalysisResult(data);
      if (data?.modality) {
        setSelectedModality(data.modality);
      }
    } catch (err: any) {
      console.error('Analysis failed:', err);
      const detail =
        err.response?.data?.detail || err.message || 'Analysis pipeline execution failed';
      setErrorMessage(detail);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOff = async () => {
    if (!analysisResult) return;
    if (!isAuthenticated) {
      openAuthModal();
      return;
    }
    setIsSigningOff(true);
    try {
      const updated = await api.signOffStudy(analysisResult.study_id);
      setAnalysisResult({
        ...analysisResult,
        signed_off_by: updated.signed_off_by,
        signed_off_at: updated.signed_off_at,
      });
    } catch (err: any) {
      setErrorMessage(err.response?.data?.detail || 'Could not record physician sign-off');
    } finally {
      setIsSigningOff(false);
    }
  };

  const handleReset = () => {
    setAnalysisResult(null);
    setMriPanels([]);
    setErrorMessage(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Top Workstation Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-teal-50 border border-teal-200 flex items-center justify-center">
              <Activity className="w-4 h-4 text-teal-700" />
            </span>
            <h1 className="text-lg sm:text-xl font-display font-bold text-slate-900 tracking-tight">
              Doctor Diagnostic Workstation
            </h1>
          </div>
          <p className="text-xs text-slate-600 max-w-3xl leading-relaxed">
            Clinically grounded vision-language triage covering{' '}
            <strong className="text-slate-900">All-Body X-Ray (Chest + Orthopedic Fractures)</strong>,{' '}
            <strong className="text-slate-900">CT, MRI &amp; Ultrasound</strong>. 50+ pathologies
            with spatial localization, safety abstention, ACR-style reporting, and Rx guidance.
          </p>
        </div>

        {analysisResult && (
          <button
            onClick={handleReset}
            className="flex-shrink-0 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs text-slate-800 font-semibold flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-teal-700" />
            <span>New Study Analysis</span>
          </button>
        )}
      </div>

      {/* Error Alert */}
      {errorMessage && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center space-x-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>
              <strong>Pipeline Error:</strong> {errorMessage}
            </span>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="text-rose-700 hover:text-rose-900 text-xs underline flex-shrink-0 font-medium"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Ingestion vs Results View */}
      {!analysisResult ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Upload Panel (5 cols) */}
          <div className="lg:col-span-5">
            <UploadPanel
              onAnalyze={handleAnalyze}
              isLoading={isLoading}
              selectedModality={selectedModality}
              onModalityChange={setSelectedModality}
            />
          </div>

          {/* Right Panel: Live Loader OR Foundation Architecture Overview (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            {isLoading ? (
              <AnalysisLoader />
            ) : (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-display font-bold text-slate-900 flex items-center gap-2">
                      <HeartPulse className="w-4 h-4 text-teal-700" />
                      <span>Multimodal Foundation Stack (All-Body Coverage)</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Select any modality below to configure the active clinical pipeline.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {MODALITY_CARDS.map((card, idx) => {
                    const Icon = card.icon;
                    const isSelected = selectedModality === card.key;
                    return (
                      <button
                        key={card.key}
                        type="button"
                        onClick={() => setSelectedModality(card.key)}
                        className={`text-left p-4 rounded-xl border transition-all ${idx === 0 ? 'md:col-span-2' : ''
                          } ${isSelected
                            ? 'bg-teal-50/70 border-teal-600 shadow-sm ring-1 ring-teal-600/20'
                            : 'bg-slate-50/60 border-slate-200 hover:border-teal-400 hover:bg-white'
                          }`}
                      >
                        <div className="flex items-center justify-between mb-2 gap-2">
                          <div className="flex items-center gap-2">
                            <div
                              className={`w-7 h-7 rounded-lg border flex items-center justify-center flex-shrink-0 ${card.accent}`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </div>
                            <span className="font-semibold text-slate-900 text-sm">
                              {card.title}
                            </span>
                          </div>
                          <span className="text-[10px] text-teal-800 font-mono font-medium bg-white px-2 py-0.5 rounded-md border border-slate-200 flex-shrink-0">
                            {card.count}
                          </span>
                        </div>
                        <p className="text-[11px] text-teal-700 font-mono mb-1.5">{card.model}</p>
                        <p className="text-slate-600 text-[11px] leading-relaxed">
                          {card.summary}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Traceable Evidence Chain Strip */}
                <div className="pt-4 border-t border-slate-200">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                    8-Stage Traceable AI Evidence Chain
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-slate-700">
                    {[
                      'DICOM / Scan',
                      'Calibration',
                      'Vision Inference',
                      'Safety Gate',
                      'Spatial BBox',
                      'ACR Report',
                      'CDS & Rx',
                      'Audit DB',
                    ].map((step, i, arr) => (
                      <React.Fragment key={step}>
                        <span className="bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200 text-slate-800 font-medium">
                          {step}
                        </span>
                        {i < arr.length - 1 && <span className="text-slate-400">→</span>}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Full Doctor Workstation Multi-Panel View */
        <div className="space-y-6">
          {/* Top Metadata & Action Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 text-xs shadow-sm">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <div>
                <span className="text-slate-500">Study ID:</span>{' '}
                <span className="font-mono font-bold text-slate-900">
                  {analysisResult.study_id}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Modality:</span>{' '}
                <span className="font-semibold text-teal-700">{analysisResult.modality}</span>
              </div>
              <div>
                <span className="text-slate-500">Patient:</span>{' '}
                <span className="text-slate-900 font-medium">
                  {analysisResult.patient_info.patient_id} ({analysisResult.patient_info.age ?? 'N/A'}
                  y, {analysisResult.patient_info.gender})
                </span>
              </div>
              <div>
                <span className="text-slate-500">Latency:</span>{' '}
                <span className="font-mono text-teal-700 font-semibold tabular-nums">
                  {(analysisResult.processing_time_ms || 0).toFixed(1)} ms
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {analysisResult.signed_off_by ? (
                <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Signed: {analysisResult.signed_off_by}</span>
                </span>
              ) : (
                <button
                  onClick={handleSignOff}
                  disabled={isSigningOff}
                  className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 font-semibold flex items-center gap-1.5 transition-colors"
                  title="Clinician Sign-Off (JWT Protected)"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{isSigningOff ? 'Signing...' : 'Verify & Sign Off'}</span>
                </button>
              )}

              <button
                onClick={() => downloadReportText(analysisResult)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 font-medium transition-colors flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-teal-700" />
                <span>TXT</span>
              </button>

              <button
                onClick={() => printClinicalReport(analysisResult)}
                className="px-3.5 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold shadow-sm transition-all flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Download Report &amp; Rx (PDF)</span>
              </button>
            </div>
          </div>

          {/* Row 1: Scan Viewer + Structured Findings */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7">
              <ImageViewer
                grounding={analysisResult.grounding}
                findings={analysisResult.findings}
                modality={analysisResult.modality}
                mriPanels={mriPanels}
              />
            </div>
            <div className="lg:col-span-5">
              <FindingsPanel
                findings={analysisResult.findings}
                ruledOut={analysisResult.ruled_out_negatives}
                abstained={analysisResult.abstained_findings}
                uncertaintySummary={analysisResult.uncertainty_summary}
              />
            </div>
          </div>

          {/* Row 2: Structured Report + CDS */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            <ReportPanel
              report={analysisResult.radiology_report}
              fullAnalysis={analysisResult}
              signedOffBy={analysisResult.signed_off_by}
            />
            <CDSPanel cds={analysisResult.clinical_decision_support} />
          </div>

          {/* Row 3: Patient Care Guidance */}
          {analysisResult.patient_guidance && (
            <PatientGuidancePanel guidance={analysisResult.patient_guidance} />
          )}

          {/* Row 4: Traceable Evidence Chain */}
          {analysisResult.evidence_chain?.length > 0 && (
            <EvidenceChain
              chain={analysisResult.evidence_chain}
              processingTimeMs={analysisResult.processing_time_ms || 0}
            />
          )}
        </div>
      )}
    </div>
  );
};
