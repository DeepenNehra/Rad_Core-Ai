import React, { useState } from 'react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  Info,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  Ban,
  Sparkles,
} from 'lucide-react';
import { PathologyFinding, UncertaintySummary } from '../types';

interface FindingsPanelProps {
  findings: PathologyFinding[];
  ruledOut: string[];
  abstained?: string[];
  uncertaintySummary?: UncertaintySummary;
}

export const FindingsPanel: React.FC<FindingsPanelProps> = ({
  findings,
  ruledOut,
  abstained = [],
  uncertaintySummary,
}) => {
  const [activeTab, setActiveTab] = useState<'detected' | 'ruledOut' | 'safety'>('detected');

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col h-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between pb-3 border-b border-slate-100 mb-3 gap-2">
        <div className="flex items-center space-x-2">
          <Activity className="w-4 h-4 text-teal-700" />
          <span className="text-sm font-display font-bold text-slate-900">
            Structured Findings
          </span>
          <span className="text-[11px] px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 font-mono tabular-nums font-semibold">
            {findings.length} Detected
          </span>
        </div>

        <div className="flex items-center space-x-1 bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-xs">
          <button
            onClick={() => setActiveTab('detected')}
            className={`px-2.5 py-1 rounded-lg transition-all ${
              activeTab === 'detected'
                ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Findings ({findings.length})
          </button>
          <button
            onClick={() => setActiveTab('ruledOut')}
            className={`px-2.5 py-1 rounded-lg transition-all ${
              activeTab === 'ruledOut'
                ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Ruled Out ({ruledOut.length})
          </button>
          <button
            onClick={() => setActiveTab('safety')}
            className={`px-2.5 py-1 rounded-lg transition-all ${
              activeTab === 'safety'
                ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Safety Gate
          </button>
        </div>
      </div>

      {/* Tab 1: Detected Findings */}
      {activeTab === 'detected' && (
        <div className="space-y-3 overflow-y-auto max-h-[460px] pr-1">
          {findings.length === 0 ? (
            <div className="text-center py-12 text-slate-500 space-y-2">
              <Sparkles className="w-8 h-8 mx-auto text-emerald-600" />
              <p className="text-sm font-semibold text-slate-800">No Pathologies Detected</p>
              <p className="text-xs">Image features fall within normative reference distribution.</p>
            </div>
          ) : (
            findings.map((f) => {
              const confPct = Math.round(f.confidence * 100);
              const uncertPct = Math.round(f.uncertainty * 100);

              return (
                <div
                  key={f.id}
                  className={`rounded-xl border p-3.5 transition-all ${
                    f.is_critical
                      ? 'bg-rose-50/70 border-rose-300'
                      : f.confidence >= 0.8
                      ? 'bg-slate-50/80 border-slate-200'
                      : 'bg-amber-50/50 border-amber-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center space-x-2">
                      {f.is_critical ? (
                        <AlertOctagon className="w-4 h-4 text-rose-600 flex-shrink-0" />
                      ) : f.confidence >= 0.8 ? (
                        <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                      ) : (
                        <Info className="w-4 h-4 text-sky-600 flex-shrink-0" />
                      )}
                      <h3 className="font-semibold text-slate-900 text-sm tracking-tight">
                        {f.label}
                      </h3>
                    </div>

                    <div className="flex items-center space-x-1 flex-shrink-0">
                      {f.is_critical && (
                        <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-rose-600 text-white">
                          CRITICAL
                        </span>
                      )}
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                          f.severity.toLowerCase().includes('severe')
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : f.severity.toLowerCase().includes('moderate')
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        }`}
                      >
                        {f.severity}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-teal-800 font-medium mb-1.5 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{f.anatomical_location}</span>
                  </p>

                  {f.evidence_text && (
                    <p className="text-xs text-slate-600 italic bg-white p-2.5 rounded-lg border border-slate-200 mb-2.5">
                      &ldquo;{f.evidence_text}&rdquo;
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200/80 text-[11px]">
                    <div>
                      <div className="flex justify-between text-slate-700 mb-1">
                        <span>Probability</span>
                        <span className="font-mono font-semibold text-teal-800 tabular-nums">
                          {confPct}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            f.is_critical
                              ? 'bg-rose-600'
                              : f.confidence >= 0.8
                              ? 'bg-teal-700'
                              : 'bg-amber-500'
                          }`}
                          style={{ width: `${confPct}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-slate-700 mb-1">
                        <span>Uncertainty</span>
                        <span className="font-mono text-amber-700 tabular-nums font-medium">
                          {uncertPct}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="h-full bg-amber-500 rounded-full"
                          style={{ width: `${uncertPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {f.bounding_box && (
                    <div className="mt-2 text-[10px] text-slate-500 font-mono flex items-center gap-3 tabular-nums">
                      <span>
                        Bounds: [{f.bounding_box.x}, {f.bounding_box.y}]
                      </span>
                      <span>
                        Size: {f.bounding_box.width}×{f.bounding_box.height}px
                      </span>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab 2: Ruled Out Conditions */}
      {activeTab === 'ruledOut' && (
        <div className="space-y-2 overflow-y-auto max-h-[460px] pr-1">
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 mb-3 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700 flex-shrink-0 mt-0.5" />
            <span>
              <strong>Negative Predictive Screening:</strong> Verified absent or within normative limits.
            </span>
          </div>
          {ruledOut.map((ro, idx) => (
            <div
              key={idx}
              className="flex items-center space-x-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{ro}</span>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Safety Gate */}
      {activeTab === 'safety' && (
        <div className="space-y-4 overflow-y-auto max-h-[460px] text-xs pr-1">
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <h4 className="font-semibold text-slate-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-teal-700" />
              Epistemic Uncertainty Gate Statistics
            </h4>
            <div className="grid grid-cols-2 gap-2 text-slate-600 pt-1 tabular-nums">
              <div>Total Evaluated Candidates:</div>
              <div className="font-mono text-slate-900 font-semibold text-right">
                {uncertaintySummary?.total_findings ?? findings.length}
              </div>
              <div>High Confidence (≥80%):</div>
              <div className="font-mono text-emerald-700 font-semibold text-right">
                {uncertaintySummary?.high_confidence_count ??
                  findings.filter((f) => f.confidence >= 0.8).length}
              </div>
              <div>Review Required (60–79%):</div>
              <div className="font-mono text-amber-700 font-semibold text-right">
                {uncertaintySummary?.review_required_count ??
                  findings.filter((f) => f.confidence >= 0.6 && f.confidence < 0.8).length}
              </div>
              <div>Abstained (&lt;50% withheld):</div>
              <div className="font-mono text-rose-700 font-semibold text-right">
                {uncertaintySummary?.abstention_count ?? abstained.length}
              </div>
            </div>
          </div>

          {abstained.length > 0 && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl">
              <h4 className="font-semibold text-rose-800 mb-1 flex items-center gap-1.5">
                <Ban className="w-4 h-4" /> Abstained Predictions (Withheld for Safety)
              </h4>
              <p className="text-[11px] text-rose-700 mb-2">
                Withheld because calibrated confidence fell below the 50% safety gate:
              </p>
              <ul className="list-disc list-inside space-y-1 text-slate-800">
                {abstained.map((label, idx) => (
                  <li key={idx} className="font-mono text-[11px]">
                    {label}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="p-3.5 bg-teal-50/70 border border-teal-200 rounded-xl text-slate-700 text-[11px] space-y-1">
            <p className="font-semibold text-teal-900">Safety Policy Enforcement</p>
            <p>• Evaluated using prompt-ensemble variance and calibrated entropy bounds.</p>
            <p>• Unrecognized or out-of-distribution inputs are withheld to avoid hallucinations.</p>
          </div>
        </div>
      )}
    </div>
  );
};
