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
    <div className="bg-white rounded-[2rem] border border-stone-200/80 p-5 shadow-soft flex flex-col h-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between pb-3.5 border-b border-stone-100 mb-3.5 gap-2">
        <div className="flex items-center space-x-2">
          <Activity className="w-4 h-4 text-[#e07a73]" />
          <span className="text-sm font-semibold text-[#292524]">
            Structured findings
          </span>
          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#FFE4E1]/70 text-[#292524] font-mono tabular-nums font-medium">
            {findings.length} Detected
          </span>
        </div>

        <div className="flex items-center space-x-1 bg-stone-100 p-1 rounded-full text-xs">
          <button
            onClick={() => setActiveTab('detected')}
            className={`px-3 py-1 rounded-full transition-all ${
              activeTab === 'detected'
                ? 'bg-white text-[#292524] font-medium shadow-2xs'
                : 'text-[#78716C] hover:text-[#292524]'
            }`}
          >
            Findings ({findings.length})
          </button>
          <button
            onClick={() => setActiveTab('ruledOut')}
            className={`px-3 py-1 rounded-full transition-all ${
              activeTab === 'ruledOut'
                ? 'bg-white text-[#292524] font-medium shadow-2xs'
                : 'text-[#78716C] hover:text-[#292524]'
            }`}
          >
            Ruled out ({ruledOut.length})
          </button>
          <button
            onClick={() => setActiveTab('safety')}
            className={`px-3 py-1 rounded-full transition-all ${
              activeTab === 'safety'
                ? 'bg-white text-[#292524] font-medium shadow-2xs'
                : 'text-[#78716C] hover:text-[#292524]'
            }`}
          >
            Safety gate
          </button>
        </div>
      </div>

      {/* Tab 1: Detected Findings */}
      {activeTab === 'detected' && (
        <div className="space-y-3 overflow-y-auto max-h-[460px] pr-1">
          {findings.length === 0 ? (
            <div className="text-center py-12 text-[#78716C] space-y-2">
              <Sparkles className="w-8 h-8 mx-auto text-emerald-700" />
              <p className="text-sm font-semibold text-[#292524]">No pathologies detected</p>
              <p className="text-xs">Image features fall within normative reference distribution.</p>
            </div>
          ) : (
            findings.map((f) => {
              const confPct = Math.round(f.confidence * 100);
              const uncertPct = Math.round(f.uncertainty * 100);

              return (
                <div
                  key={f.id}
                  className={`rounded-3xl border p-4 transition-all ${
                    f.is_critical
                      ? 'bg-[#FFE4E1]/55 border-[#FFB7B2]'
                      : f.confidence >= 0.8
                      ? 'bg-[#FDFCF8] border-stone-200/80'
                      : 'bg-[#EFEDF4]/60 border-stone-200/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center space-x-2">
                      {f.is_critical ? (
                        <AlertOctagon className="w-4 h-4 text-rose-700 flex-shrink-0" />
                      ) : f.confidence >= 0.8 ? (
                        <AlertTriangle className="w-4 h-4 text-[#e07a73] flex-shrink-0" />
                      ) : (
                        <Info className="w-4 h-4 text-[#78716C] flex-shrink-0" />
                      )}
                      <h3 className="font-semibold text-[#292524] text-sm tracking-tight">
                        {f.label}
                      </h3>
                    </div>

                    <div className="flex items-center space-x-1 flex-shrink-0">
                      {f.is_critical && (
                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-rose-700 text-white">
                          CRITICAL
                        </span>
                      )}
                      <span className="text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-white border border-stone-200 text-[#292524]">
                        {f.severity}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-[#78716C] font-medium mb-2 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#e07a73] flex-shrink-0" />
                    <span>{f.anatomical_location}</span>
                  </p>

                  {f.evidence_text && (
                    <p className="text-xs text-[#78716C] italic bg-white p-3 rounded-2xl border border-stone-200/70 mb-2.5">
                      &ldquo;{f.evidence_text}&rdquo;
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-stone-200/60 text-[11px]">
                    <div>
                      <div className="flex justify-between text-[#78716C] mb-1">
                        <span>Probability</span>
                        <span className="font-mono font-semibold text-[#292524] tabular-nums">
                          {confPct}%
                        </span>
                      </div>
                      <div className="w-full bg-stone-200 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            f.is_critical
                              ? 'bg-rose-700'
                              : f.confidence >= 0.8
                              ? 'bg-[#292524]'
                              : 'bg-[#FFB7B2]'
                          }`}
                          style={{ width: `${confPct}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[#78716C] mb-1">
                        <span>Uncertainty</span>
                        <span className="font-mono text-[#292524] tabular-nums font-medium">
                          {uncertPct}%
                        </span>
                      </div>
                      <div className="w-full bg-stone-200 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="h-full bg-[#FFB7B2] rounded-full"
                          style={{ width: `${uncertPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {f.bounding_box && (
                    <div className="mt-2 text-[10px] text-[#78716C] font-mono flex items-center gap-3 tabular-nums">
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
          <div className="p-3.5 rounded-2xl bg-[#E8EFE8] text-xs text-[#292524] mb-3 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700 flex-shrink-0 mt-0.5" />
            <span>
              <strong>Negative predictive screening:</strong> Verified absent or within normative limits.
            </span>
          </div>
          {ruledOut.map((ro, idx) => (
            <div
              key={idx}
              className="flex items-center space-x-2.5 p-3 rounded-2xl bg-[#FDFCF8] border border-stone-200/70 text-xs text-[#292524]"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0" />
              <span>{ro}</span>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Safety Gate */}
      {activeTab === 'safety' && (
        <div className="space-y-4 overflow-y-auto max-h-[460px] text-xs pr-1">
          <div className="p-4 bg-[#FDFCF8] rounded-3xl border border-stone-200/70 space-y-2">
            <h4 className="font-semibold text-[#292524] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#e07a73]" />
              <span>Epistemic uncertainty gate statistics</span>
            </h4>
            <div className="grid grid-cols-2 gap-2 text-[#78716C] pt-1 tabular-nums">
              <div>Total evaluated candidates:</div>
              <div className="font-mono text-[#292524] font-semibold text-right">
                {uncertaintySummary?.total_findings ?? findings.length}
              </div>
              <div>High confidence (≥80%):</div>
              <div className="font-mono text-emerald-700 font-semibold text-right">
                {uncertaintySummary?.high_confidence_count ??
                  findings.filter((f) => f.confidence >= 0.8).length}
              </div>
              <div>Review required (60–79%):</div>
              <div className="font-mono text-[#292524] font-semibold text-right">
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
            <div className="p-4 bg-[#FFE4E1]/55 border border-[#FFB7B2] rounded-3xl">
              <h4 className="font-semibold text-rose-800 mb-1 flex items-center gap-1.5">
                <Ban className="w-4 h-4" /> Abstained predictions (withheld for safety)
              </h4>
              <p className="text-[11px] text-[#78716C] mb-2">
                Withheld because calibrated confidence fell below the 50% safety gate:
              </p>
              <ul className="list-disc list-inside space-y-1 text-[#292524]">
                {abstained.map((label, idx) => (
                  <li key={idx} className="font-mono text-[11px]">
                    {label}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="p-4 bg-[#EFEDF4]/75 border border-stone-200/70 rounded-3xl text-[#78716C] text-[11px] space-y-1">
            <p className="font-semibold text-[#292524]">Safety policy enforcement</p>
            <p>• Evaluated using prompt-ensemble variance and calibrated entropy bounds.</p>
            <p>• Unrecognized or out-of-distribution inputs are withheld to avoid hallucinations.</p>
          </div>
        </div>
      )}
    </div>
  );
};
