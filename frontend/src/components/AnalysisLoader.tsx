import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';

const STAGES = [
  'Ingesting DICOM / Raster Scan & Metadata',
  'Radiometric & Photometric Calibration',
  'Microsoft Vision-Language Inference',
  'Epistemic Uncertainty & Abstention Gate',
  'Spatial Bounding-Box & Heatmap Projection',
  'Structured Radiology Report Synthesis',
  'Evidence-Grounded CDS & Sequential Care Plan',
  'Persisting Study to Encrypted Archive',
];

export const AnalysisLoader: React.FC = () => {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev < STAGES.length - 1 ? prev + 1 : prev));
    }, 320);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center">
            <Loader2 className="w-5 h-5 text-teal-700 animate-spin" />
          </div>
          <div>
            <h3 className="text-sm font-display font-bold text-slate-900">
              Executing 8-Stage Traceable AI Evidence Chain
            </h3>
            <p className="text-xs text-slate-500">
              Running multimodal inference &amp; epistemic safety verification...
            </p>
          </div>
        </div>
        <span className="text-xs font-mono font-semibold text-teal-700 tabular-nums">
          {Math.round(((activeIdx + 1) / STAGES.length) * 100)}%
        </span>
      </div>

      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
        <div
          className="h-full bg-teal-700 transition-all duration-300"
          style={{ width: `${((activeIdx + 1) / STAGES.length) * 100}%` }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {STAGES.map((stage, idx) => {
          const isDone = idx < activeIdx;
          const isCurrent = idx === activeIdx;
          return (
            <div
              key={stage}
              className={`px-3 py-2 rounded-xl border text-xs flex items-center gap-2.5 transition-all ${
                isDone
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : isCurrent
                  ? 'bg-teal-50 border-teal-300 text-slate-900 font-medium shadow-2xs'
                  : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              ) : isCurrent ? (
                <Loader2 className="w-4 h-4 text-teal-700 animate-spin flex-shrink-0" />
              ) : (
                <span className="w-4 h-4 rounded-full border border-slate-300 flex-shrink-0" />
              )}
              <span className="truncate">{stage}</span>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-center gap-2 text-[11px] text-slate-500 pt-1">
        <ShieldCheck className="w-3.5 h-3.5 text-teal-700" />
        <span>Non-autonomous advisory • Mandatory physician review enforced</span>
      </div>
    </div>
  );
};
