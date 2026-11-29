import React from 'react';
import { Lightbulb, FlaskConical, Pill, BookOpen, ShieldAlert } from 'lucide-react';
import { ClinicalDecisionSupport } from '../types';

interface CDSPanelProps {
  cds: ClinicalDecisionSupport;
}

export const CDSPanel: React.FC<CDSPanelProps> = ({ cds }) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col h-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between pb-3 border-b border-slate-100 mb-4 gap-2">
        <div className="flex items-center space-x-2">
          <Lightbulb className="w-4 h-4 text-teal-700" />
          <span className="text-sm font-display font-bold text-slate-900">
            Clinical Decision Support (CDS)
          </span>
          <span className="text-[11px] px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono font-medium">
            Evidence-Grounded
          </span>
        </div>

        <span className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md font-semibold flex items-center gap-1">
          <ShieldAlert className="w-3 h-3" />
          Non-Autonomous
        </span>
      </div>

      <div className="space-y-4 overflow-y-auto max-h-[460px] pr-1 text-xs">
        <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl">
          <span className="text-[10px] uppercase font-bold text-amber-800 block mb-1">
            Clinical Triage &amp; Urgency Stratification
          </span>
          <p className="text-slate-900 font-medium text-xs leading-snug">
            {cds.urgency_stratification}
          </p>
        </div>

        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-teal-800 mb-2">
            Prioritized Differential Diagnoses
          </h4>
          <div className="space-y-2">
            {cds.differentials.map((diff, idx) => {
              const probPct = Math.round(diff.probability * 100);
              return (
                <div
                  key={idx}
                  className="bg-slate-50 p-3 rounded-xl border border-slate-200"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-semibold text-slate-900 text-xs">
                      {idx + 1}. {diff.diagnosis}
                    </span>
                    <span className="font-mono text-teal-800 font-bold tabular-nums">
                      {probPct}% Prob
                    </span>
                  </div>

                  <div className="w-full bg-slate-200 rounded-full h-1.5 mb-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        probPct >= 70
                          ? 'bg-teal-700'
                          : probPct >= 40
                          ? 'bg-amber-500'
                          : 'bg-slate-400'
                      }`}
                      style={{ width: `${probPct}%` }}
                    />
                  </div>

                  <p className="text-[11px] text-slate-600 leading-tight">{diff.evidence}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-sky-800 mb-2 flex items-center gap-1.5">
            <FlaskConical className="w-3.5 h-3.5" />
            <span>Recommended Diagnostic Workup</span>
          </h4>
          <ul className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5 text-slate-700">
            {cds.suggested_confirmatory_tests.map((test, idx) => (
              <li key={idx} className="flex items-start space-x-2 text-[11px]">
                <span className="text-sky-700 font-bold">•</span>
                <span>{test}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-amber-800 mb-2 flex items-center gap-1.5">
            <Pill className="w-3.5 h-3.5" />
            <span>Clinician-Reviewable Treatment Considerations</span>
          </h4>
          <ul className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5 text-slate-700">
            {cds.treatment_considerations_draft.map((trt, idx) => (
              <li key={idx} className="flex items-start space-x-2 text-[11px]">
                <span className="text-amber-700 font-bold">→</span>
                <span>{trt}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 mb-2 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Accredited Clinical Practice Guidelines</span>
          </h4>
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5 text-[11px]">
            {cds.guidelines_referenced.map((gdl, idx) => (
              <div key={idx} className="flex items-center space-x-2 text-slate-700">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 flex-shrink-0" />
                <span>{gdl}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
