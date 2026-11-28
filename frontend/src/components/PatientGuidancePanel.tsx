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
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col h-full">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-3 border-b border-slate-100 mb-4 gap-2">
        <div className="flex items-center space-x-2">
          <HeartPulse className="w-4 h-4 text-teal-700" />
          <span className="text-sm font-display font-bold text-slate-900">
            Patient Guidance, Prescriptions &amp; Care Trajectory
          </span>
          <span className="text-[11px] px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 font-mono">
            Sequential Plan
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
          <button
            onClick={() => setActiveTab('prescriptions')}
            className={`px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-all ${
              activeTab === 'prescriptions'
                ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Pill className="w-3.5 h-3.5" />
            <span>Rx Draft ({guidance.prescriptions_draft.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('avoid')}
            className={`px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-all ${
              activeTab === 'avoid'
                ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Ban className="w-3.5 h-3.5" />
            <span>Avoid ({guidance.things_to_avoid.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('sequential')}
            className={`px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-all ${
              activeTab === 'sequential'
                ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Sequential ({guidance.sequential_care_plan.length} Phases)</span>
          </button>
          <button
            onClick={() => setActiveTab('redflags')}
            className={`px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-all ${
              activeTab === 'redflags'
                ? 'bg-rose-600 text-white font-semibold'
                : 'text-rose-700 hover:bg-rose-50'
            }`}
          >
            <AlertOctagon className="w-3.5 h-3.5" />
            <span>Red Flags</span>
          </button>
        </div>
      </div>

      {/* Tab 1: Prescriptions Draft */}
      {activeTab === 'prescriptions' && (
        <div className="space-y-3 overflow-y-auto max-h-[460px] pr-1 text-xs">
          <div className="p-3 bg-teal-50/70 border border-teal-200 rounded-xl text-teal-900 text-[11px] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-700 flex-shrink-0" />
            <span>
              <strong>Physician Reviewable Draft (Rx):</strong> Formulated from clinical presentation
              and guidelines. Requires physician sign-off prior to dispensing.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {guidance.prescriptions_draft.map((rx, idx) => (
              <div
                key={idx}
                className="bg-slate-50 rounded-xl border border-slate-200 p-3.5 hover:border-teal-400 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-teal-700 font-bold text-xs">Rx #{idx + 1}</span>
                      <h4 className="font-bold text-slate-900 text-sm tracking-tight">
                        {rx.medication_name}
                      </h4>
                    </div>
                    <div className="flex items-center space-x-1.5 text-[10px] flex-shrink-0">
                      <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-teal-800 font-mono font-semibold">
                        {rx.dosage}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                        {rx.route}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] mb-2.5 bg-white p-2.5 rounded-lg border border-slate-200">
                    <div>
                      <span className="text-slate-500 block text-[10px] uppercase font-semibold">
                        Schedule
                      </span>
                      <span className="text-slate-900 font-medium">{rx.frequency}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px] uppercase font-semibold">
                        Duration
                      </span>
                      <span className="text-emerald-700 font-semibold">{rx.duration}</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-700 mb-2">
                    <strong className="text-slate-900">Directions:</strong> {rx.instructions}
                  </p>
                </div>

                {rx.precaution && (
                  <p className="text-[10px] text-amber-900 italic bg-amber-50 px-2.5 py-1.5 rounded-lg border border-amber-200 flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0 mt-0.5" />
                    <span>{rx.precaution}</span>
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: What Patient Must Avoid */}
      {activeTab === 'avoid' && (
        <div className="space-y-3 overflow-y-auto max-h-[460px] pr-1 text-xs">
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 text-[11px] flex items-center gap-2">
            <Ban className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>
              <strong>Strict Contraindications &amp; Triggers:</strong> Avoid these factors to
              prevent complications or delayed healing.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {guidance.things_to_avoid.map((item, idx) => (
              <div
                key={idx}
                className="bg-slate-50 p-3 rounded-xl border border-rose-200 flex items-start space-x-2.5 text-slate-800"
              >
                <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                <span className="text-xs leading-relaxed">{item}</span>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 mb-2">
              Supportive Lifestyle &amp; Nutrition Recommendations
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {guidance.lifestyle_and_diet_recommendations.map((rec, idx) => (
                <div
                  key={idx}
                  className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs text-slate-700 flex items-start space-x-2"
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
        <div className="space-y-4 overflow-y-auto max-h-[460px] pr-1 text-xs">
          <div className="p-3 bg-teal-50/70 border border-teal-200 rounded-xl text-teal-900 text-[11px] flex items-center gap-2">
            <Clock className="w-4 h-4 text-teal-700 flex-shrink-0" />
            <span>
              <strong>Phased Clinical Trajectory:</strong> Chronological milestones from acute
              stabilization to radiological clearance.
            </span>
          </div>

          <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-teal-200">
            {guidance.sequential_care_plan.map((step) => (
              <div key={step.step_number} className="relative">
                <div className="absolute -left-[27px] top-0 w-6 h-6 rounded-full bg-teal-700 text-white font-bold text-xs flex items-center justify-center shadow-xs tabular-nums">
                  {step.step_number}
                </div>

                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-1.5 border-b border-slate-200">
                    <h4 className="font-bold text-slate-900 text-sm">{step.phase}</h4>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-white border border-teal-200 text-teal-800 font-medium">
                      {step.timeframe}
                    </span>
                  </div>

                  <ul className="space-y-1.5 text-slate-700 text-xs pt-1">
                    {step.actions.map((act, actIdx) => (
                      <li key={actIdx} className="flex items-start space-x-2">
                        <span className="text-teal-700 font-bold">→</span>
                        <span>{act}</span>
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
        <div className="space-y-3 overflow-y-auto max-h-[460px] pr-1 text-xs">
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 text-xs">
            <h4 className="font-bold text-sm mb-1 text-rose-800 flex items-center gap-1.5">
              <AlertOctagon className="w-4 h-4" />
              Emergency Department (ER) Admission Criteria
            </h4>
            <p className="text-[11px] leading-relaxed">
              Seek immediate emergency hospital care if ANY of the following warning symptoms appear:
            </p>
          </div>

          <div className="space-y-2.5">
            {guidance.red_flag_warning_symptoms.map((rf, idx) => (
              <div
                key={idx}
                className="bg-rose-50/50 p-3 rounded-xl border border-rose-200 flex items-start space-x-3 text-rose-950"
              >
                <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                <span className="text-xs font-semibold leading-relaxed">{rf}</span>
              </div>
            ))}
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-600 flex items-center gap-2">
            <PhoneCall className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>
              Emergency Services: Dial 108 / 911 and carry the printed clinical PDF report to the ER.
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
