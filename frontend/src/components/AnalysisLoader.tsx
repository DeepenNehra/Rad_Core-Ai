import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';

const STAGES = [
  'Ingesting DICOM / NIfTI / Raster Scan',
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
    <div className="bg-white border border-stone-200/80 rounded-[2rem] p-6 shadow-soft space-y-5">
      <div className="flex items-center justify-between border-b border-stone-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#FFE4E1] flex items-center justify-center">
            <Loader2 className="w-5 h-5 text-[#292524] animate-spin" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#292524]">
              Executing 8-stage traceable AI evidence chain
            </h3>
            <p className="text-xs text-[#78716C]">
              Running multimodal inference &amp; epistemic safety verification...
            </p>
          </div>
        </div>
        <span className="text-xs font-mono font-semibold text-[#292524] tabular-nums">
          {Math.round(((activeIdx + 1) / STAGES.length) * 100)}%
        </span>
      </div>

      <div className="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-[#FFB7B2] transition-all duration-300 rounded-full"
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
              className={`px-3.5 py-2.5 rounded-2xl border text-xs flex items-center gap-2.5 transition-all ${
                isDone
                  ? 'bg-[#E8EFE8] border-stone-200/70 text-[#292524]'
                  : isCurrent
                  ? 'bg-[#FFE4E1]/60 border-[#FFB7B2] text-[#292524] font-medium shadow-2xs'
                  : 'bg-[#FDFCF8] border-stone-200/60 text-[#78716C]'
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0" />
              ) : isCurrent ? (
                <Loader2 className="w-4 h-4 text-[#292524] animate-spin flex-shrink-0" />
              ) : (
                <span className="w-4 h-4 rounded-full border border-stone-300 flex-shrink-0" />
              )}
              <span className="truncate">{stage}</span>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-center gap-2 text-[11px] text-[#78716C] pt-1">
        <ShieldCheck className="w-3.5 h-3.5 text-[#292524]" />
        <span>Non-autonomous advisory · Mandatory physician review enforced</span>
      </div>
    </div>
  );
};
