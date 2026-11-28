import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Database,
  Activity,
  FileText,
} from 'lucide-react';
import { Medical3DViewer } from '../components/Medical3DViewer';
import { AuthFormCard } from '../components/AuthModal';
import { useAuth } from '../context/AuthContext';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 overflow-x-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Column: Clinical Overview + Real 3D Anatomical Showcase */}
        <div className="lg:col-span-7 min-w-0 space-y-5">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-700 flex-shrink-0" />
              <span>Microsoft BioViL-T &amp; BiomedCLIP • Authenticated Clinical Portal</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight leading-tight">
              Grounded Medical Imaging &amp; Clinical Decision Support
            </h1>

            <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
              Upload Chest or Orthopedic Bone X-Rays (fractures anywhere on the body), CT scans,
              MRIs, or Ultrasounds. Sign in with your clinician credentials to unlock the diagnostic
              workstation, report drafting, and patient case archive.
            </p>
          </div>

          {/* Interactive Real GLB 3D Anatomical Model */}
          <Medical3DViewer />

          {/* Concise Clinical Feature Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 mb-1">
                <Activity className="w-4 h-4 text-teal-700 flex-shrink-0" />
                <span>All-Body X-Ray &amp; 4 Modalities</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Supports Chest X-Ray, Bone/Fracture X-Ray, CT, MRI &amp; Ultrasound (52 pathologies).
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 mb-1">
                <FileText className="w-4 h-4 text-sky-700 flex-shrink-0" />
                <span>Report, Rx &amp; PDF Export</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                ACR-style Findings, differential diagnosis, draft Rx, avoidances, and A4 PDF print.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 mb-1">
                <Database className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                <span>Persistent Archive</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Protected by JWT + bcrypt with digital MD sign-off and persistent database storage.
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Locked Login / Signup Gate (NO unauthenticated workstation preview) */}
        <div className="lg:col-span-5 min-w-0 flex flex-col items-center lg:sticky lg:top-24">
          {isAuthenticated && user ? (
            <div className="bg-white border border-slate-200 rounded-2xl shadow-lg p-6 w-full max-w-md space-y-5">
              <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 flex-shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                    Active Clinician Session
                  </span>
                  <h2 className="font-display text-lg font-bold text-slate-900 truncate">
                    {user.full_name}
                  </h2>
                  <p className="text-xs text-slate-500 truncate">
                    {user.role} • {user.department}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  onClick={() => navigate('/workstation')}
                  className="w-full py-3 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
                >
                  <span>Open Clinical Workstation</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => navigate('/history')}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <Database className="w-4 h-4 text-teal-700" />
                  <span>View Protected Case History</span>
                </button>
              </div>
            </div>
          ) : (
            <AuthFormCard embedded onSuccess={() => navigate('/workstation')} />
          )}
        </div>
      </div>
    </div>
  );
};
