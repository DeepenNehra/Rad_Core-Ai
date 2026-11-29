import React, { useState } from 'react';
import {
  Pill,
  Ban,
  Clock,
  AlertOctagon,
  ShieldCheck,
  AlertTriangle,
  HeartPulse,
  PhoneCall,
} from 'lucide-react';
import { PatientGuidance } from '../types';

interface PatientGuidancePanelProps {
  guidance: PatientGuidance;
}

export const PatientGuidancePanel: React.FC<PatientGuidancePanelProps> = ({ guidance }) => {
  const [activeTab, setActiveTab] = useState<'prescriptions' | 'avoid' | 'sequential' | 'redflags'>(
    'prescriptions'
  );

  return (
    <div className="bg-white rounded-[2rem] border border-stone-200/80 p-6 shadow-soft flex flex-col h-full">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-3.5 border-b border-stone-100 mb-4 gap-2">
        <div className="flex items-center space-x-2">
          <HeartPulse className="w-4 h-4 text-[#e07a73]" />
          <span className="text-sm font-semibold text-[#292524]">
            Patient guidance, prescriptions &amp; care trajectory
          </span>
          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#E8EFE8] text-[#292524] font-mono">
            Sequential plan
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-stone-100 p-1 rounded-full text-xs">
          <button
            onClick={() => setActiveTab('prescriptions')}
            className={`px-3 py-1 rounded-full flex items-center gap-1.5 transition-all ${
              activeTab === 'prescriptions'
                ? 'bg-white text-[#292524] font-medium shadow-2xs'
                : 'text-[#78716C] hover:text-[#292524]'
            }`}
          >
            <Pill className="w-3.5 h-3.5" />
            <span>Rx draft ({guidance.prescriptions_draft.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('avoid')}
            className={`px-3 py-1 rounded-full flex items-center gap-1.5 transition-all ${
              activeTab === 'avoid'
                ? 'bg-white text-[#292524] font-medium shadow-2xs'
                : 'text-[#78716C] hover:text-[#292524]'
            }`}
          >
            <Ban className="w-3.5 h-3.5" />
            <span>Avoid ({guidance.things_to_avoid.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('sequential')}
            className={`px-3 py-1 rounded-full flex items-center gap-1.5 transition-all ${
              activeTab === 'sequential'
                ? 'bg-white text-[#292524] font-medium shadow-2xs'
                : 'text-[#78716C] hover:text-[#292524]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Phases ({guidance.sequential_care_plan.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('redflags')}
            className={`px-3 py-1 rounded-full flex items-center gap-1.5 transition-all ${
              activeTab === 'redflags'
                ? 'bg-rose-700 text-white font-medium'
                : 'text-rose-700 hover:bg-[#FFE4E1]'
            }`}
          >
            <AlertOctagon className="w-3.5 h-3.5" />
            <span>Red flags</span>
          </button>
        </div>
      </div>

      {/* Tab 1: Prescriptions Draft */}
      {activeTab === 'prescriptions' && (
        <div className="space-y-3 overflow-y-auto max-h-[500px] pr-1 text-xs">
          <div className="p-3.5 bg-[#E8EFE8]/85 border border-stone-200/60 rounded-2xl text-[#292524] text-[11px] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700 flex-shrink-0" />
            <span>
              <strong>Physician-reviewable draft (Rx):</strong> Includes therapeutic class, explicit{' '}
              <em>Used For</em> clinical purpose, dosing schedule, and safety precautions.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {guidance.prescriptions_draft.map((rx, idx) => (
              <div
                key={idx}
                className="bg-[#FDFCF8] rounded-3xl border border-stone-200/80 p-4 hover:border-[#FFB7B2] transition-colors flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-[#e07a73] font-bold text-xs flex-shrink-0">
                          Rx #{idx + 1}
                        </span>
                        <h4 className="font-semibold text-[#292524] text-sm tracking-tight">
                          {rx.medication_name}
                        </h4>
                      </div>
                      {rx.therapeutic_class && (
                        <span className="inline-block mt-1 text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-[#EFEDF4] text-[#78716C]">
                          {rx.therapeutic_class}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center space-x-1.5 text-[10px] flex-shrink-0">
                      <span className="px-2.5 py-0.5 rounded-full bg-white border border-stone-200 text-[#292524] font-mono font-semibold">
                        {rx.dosage}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EFEDF4] text-[#292524]">
                        {rx.route}
                      </span>
                    </div>
                  </div>

                  {/* Used For / Clinical Indication Callout */}
                  <div className="bg-[#E8EFE8]/75 border border-stone-200/60 rounded-2xl p-3 text-[11px] text-[#292524]">
                    <span className="font-semibold uppercase text-[10px] tracking-wider text-emerald-800 block mb-0.5">
                      Used for (Clinical purpose)
                    </span>
                    <p className="leading-relaxed">{rx.used_for || rx.instructions}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] bg-white p-3 rounded-2xl border border-stone-200/70">
                    <div>
                      <span className="text-[#78716C] block text-[10px] uppercase font-medium">
                        Schedule
                      </span>
                      <span className="text-[#292524] font-medium">{rx.frequency}</span>
                    </div>
                    <div>
                      <span className="text-[#78716C] block text-[10px] uppercase font-medium">
                        Duration
                      </span>
                      <span className="text-emerald-800 font-semibold">{rx.duration}</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-[#78716C]">
                    <strong className="text-[#292524]">How to take:</strong> {rx.instructions}
                  </p>
                </div>

                {rx.precaution && (
                  <p className="text-[10px] text-[#292524] italic bg-[#FFE4E1]/50 px-3 py-2 rounded-2xl border border-[#FFB7B2]/70 flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#e07a73] flex-shrink-0 mt-0.5" />
                    <span>
                      <strong>Precaution:</strong> {rx.precaution}
                    </span>
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: What Patient Must Avoid */}
      {activeTab === 'avoid' && (
        <div className="space-y-3 overflow-y-auto max-h-[500px] pr-1 text-xs">
          <div className="p-3.5 bg-[#FFE4E1]/70 border border-[#FFB7B2] rounded-2xl text-[#292524] text-[11px] flex items-center gap-2">
            <Ban className="w-4 h-4 text-rose-700 flex-shrink-0" />
            <span>
              <strong>Strict contraindications &amp; triggers:</strong> Avoid these factors to
              prevent complications or delayed healing.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {guidance.things_to_avoid.map((item, idx) => (
              <div
                key={idx}
                className="bg-[#FDFCF8] p-3.5 rounded-2xl border border-[#FFB7B2]/60 flex items-start space-x-2.5 text-[#292524]"
              >
                <AlertTriangle className="w-4 h-4 text-rose-700 flex-shrink-0 mt-0.5" />
                <span className="text-xs leading-relaxed">{item}</span>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-stone-100">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C] mb-2">
              Supportive lifestyle &amp; nutrition recommendations
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {guidance.lifestyle_and_diet_recommendations.map((rec, idx) => (
                <div
                  key={idx}
                  className="bg-[#E8EFE8]/70 p-3 rounded-2xl border border-stone-200/60 text-xs text-[#292524] flex items-start space-x-2"
                >
                  <span className="text-emerald-700 font-bold">•</span>
                  <span>{rec}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Sequential Care Plan */}
      {activeTab === 'sequential' && (
        <div className="space-y-4 overflow-y-auto max-h-[500px] pr-1 text-xs">
          <div className="p-3.5 bg-[#EFEDF4]/80 border border-stone-200/60 rounded-2xl text-[#292524] text-[11px] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#292524] flex-shrink-0" />
            <span>
              <strong>Phased clinical trajectory:</strong> Chronological milestones from acute
              stabilization to radiological clearance.
            </span>
          </div>

          <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-[#FFB7B2]/70">
            {guidance.sequential_care_plan.map((step) => (
              <div key={step.step_number} className="relative">
                <div className="absolute -left-[27px] top-0 w-6 h-6 rounded-full bg-[#292524] text-[#FDFCF8] font-bold text-xs flex items-center justify-center shadow-2xs tabular-nums">
                  {step.step_number}
                </div>

                <div className="bg-[#FDFCF8] p-4 rounded-3xl border border-stone-200/80 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-1.5 border-b border-stone-100">
                    <h4 className="font-semibold text-[#292524] text-sm">{step.phase}</h4>
                    <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-[#E8EFE8] text-[#292524] font-medium">
                      {step.timeframe}
                    </span>
                  </div>

                  <ul className="space-y-1.5 text-[#78716C] text-xs pt-1">
                    {step.actions.map((act, actIdx) => (
                      <li key={actIdx} className="flex items-start space-x-2">
                        <span className="text-[#e07a73] font-bold">→</span>
                        <span className="text-[#292524]">{act}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Emergency Red Flags */}
      {activeTab === 'redflags' && (
        <div className="space-y-3 overflow-y-auto max-h-[500px] pr-1 text-xs">
          <div className="p-4 bg-[#FFE4E1] border border-[#FFB7B2] rounded-3xl text-[#292524] text-xs">
            <h4 className="font-semibold text-sm mb-1 text-rose-800 flex items-center gap-1.5">
              <AlertOctagon className="w-4 h-4" />
              Emergency Department (ER) admission criteria
            </h4>
            <p className="text-[11px] leading-relaxed text-[#78716C]">
              Seek immediate emergency hospital care if any of the following warning symptoms appear:
            </p>
          </div>

          <div className="space-y-2.5">
            {guidance.red_flag_warning_symptoms.map((rf, idx) => (
              <div
                key={idx}
                className="bg-[#FFE4E1]/40 p-3.5 rounded-2xl border border-[#FFB7B2] flex items-start space-x-3 text-[#292524]"
              >
                <AlertTriangle className="w-4 h-4 text-rose-700 flex-shrink-0 mt-0.5" />
                <span className="text-xs font-medium leading-relaxed">{rf}</span>
              </div>
            ))}
          </div>

          <div className="p-3.5 bg-[#FDFCF8] rounded-2xl border border-stone-200/70 text-[11px] text-[#78716C] flex items-center gap-2">
            <PhoneCall className="w-4 h-4 text-rose-700 flex-shrink-0" />
            <span>
              Emergency services: Dial 108 / 911 and carry the printed clinical PDF report to the ER.
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
