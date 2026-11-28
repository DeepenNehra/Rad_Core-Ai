import React from 'react';
import { Lightbulb, FlaskConical, Pill, BookOpen, ShieldAlert } from 'lucide-react';
import { ClinicalDecisionSupport } from '../types';

interface CDSPanelProps {
  cds: ClinicalDecisionSupport;
}

export const CDSPanel: React.FC<CDSPanelProps> = ({ cds }) => {
  return (
    <div className="bg-white rounded-[2rem] border border-stone-200/80 p-6 shadow-soft flex flex-col h-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between pb-3.5 border-b border-stone-100 mb-4 gap-2">
        <div className="flex items-center space-x-2">
          <Lightbulb className="w-4 h-4 text-[#e07a73]" />
          <span className="text-sm font-semibold text-[#292524]">
            Clinical decision support (CDS)
          </span>
          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#E8EFE8] text-[#292524] font-mono font-medium">
            Evidence-grounded
          </span>
        </div>

        <span className="text-[10px] text-[#292524] bg-[#FFE4E1]/70 px-2.5 py-1 rounded-full font-medium flex items-center gap-1">
          <ShieldAlert className="w-3 h-3 text-[#e07a73]" />
          Non-autonomous
        </span>
      </div>

      <div className="space-y-4 overflow-y-auto max-h-[510px] pr-1 text-xs">
        <div className="p-4 bg-[#FFE4E1]/45 border border-[#FFB7B2]/60 rounded-3xl">
          <span className="text-[10px] uppercase font-semibold text-[#78716C] block mb-1">
            Clinical triage &amp; urgency stratification
          </span>
          <p className="text-[#292524] font-medium text-xs leading-snug">
            {cds.urgency_stratification}
          </p>
        </div>

        <div>
          <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C] mb-2">
            Prioritized differential diagnoses
          </h4>
          <div className="space-y-2">
            {cds.differentials.map((diff, idx) => {
              const probPct = Math.round(diff.probability * 100);
              return (
                <div
                  key={idx}
                  className="bg-[#FDFCF8] p-3.5 rounded-3xl border border-stone-200/70"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-semibold text-[#292524] text-xs">
                      {idx + 1}. {diff.diagnosis}
                    </span>
                    <span className="font-mono text-[#292524] font-semibold tabular-nums">
                      {probPct}% Prob
                    </span>
                  </div>

                  <div className="w-full bg-stone-200 rounded-full h-1.5 mb-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        probPct >= 70
                          ? 'bg-[#292524]'
                          : probPct >= 40
                          ? 'bg-[#FFB7B2]'
                          : 'bg-stone-400'
                      }`}
                      style={{ width: `${probPct}%` }}
                    />
                  </div>

                  <p className="text-[11px] text-[#78716C] leading-tight">{diff.evidence}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C] mb-2 flex items-center gap-1.5">
            <FlaskConical className="w-3.5 h-3.5 text-[#292524]" />
            <span>Recommended diagnostic workup</span>
          </h4>
          <ul className="bg-[#EFEDF4]/60 p-4 rounded-3xl border border-stone-200/60 space-y-1.5 text-[#292524]">
            {cds.suggested_confirmatory_tests.map((test, idx) => (
              <li key={idx} className="flex items-start space-x-2 text-[11px]">
                <span className="text-[#e07a73] font-bold">•</span>
                <span>{test}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C] mb-2 flex items-center gap-1.5">
            <Pill className="w-3.5 h-3.5 text-[#292524]" />
            <span>Clinician-reviewable treatment considerations</span>
          </h4>
          <ul className="bg-[#FDFCF8] p-4 rounded-3xl border border-stone-200/70 space-y-1.5 text-[#292524]">
            {cds.treatment_considerations_draft.map((trt, idx) => (
              <li key={idx} className="flex items-start space-x-2 text-[11px]">
                <span className="text-[#e07a73] font-bold">→</span>
                <span>{trt}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C] mb-2 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-[#292524]" />
            <span>Accredited clinical practice guidelines</span>
          </h4>
          <div className="bg-[#E8EFE8]/65 p-4 rounded-3xl border border-stone-200/60 space-y-1.5 text-[11px]">
            {cds.guidelines_referenced.map((gdl, idx) => (
              <div key={idx} className="flex items-center space-x-2 text-[#292524]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-700 flex-shrink-0" />
                <span>{gdl}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
