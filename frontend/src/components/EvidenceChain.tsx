import React from 'react';
import { Link2, CheckCircle2 } from 'lucide-react';
import { EvidenceChainLink } from '../types';

interface EvidenceChainProps {
  chain: EvidenceChainLink[];
  processingTimeMs: number;
}

export const EvidenceChain: React.FC<EvidenceChainProps> = ({ chain, processingTimeMs }) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between pb-3 border-b border-slate-100 mb-4 gap-2">
        <div>
          <h3 className="text-sm font-display font-bold text-slate-900 flex items-center gap-2">
            <Link2 className="w-4 h-4 text-teal-700" />
            <span>Traceable AI Evidence Chain</span>
          </h3>
          <p className="text-[11px] text-slate-500">
            Auditable step-by-step reasoning trail from DICOM ingestion to clinical decision support
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-[11px] text-slate-500">Total Latency:</span>
          <span className="text-xs font-mono px-2.5 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 font-semibold tabular-nums">
            {processingTimeMs.toFixed(1)} ms
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {chain.map((link) => (
          <div
            key={link.step}
            className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex flex-col justify-between hover:border-teal-300 transition-colors"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="w-6 h-6 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-bold flex items-center justify-center tabular-nums">
                  {link.step}
                </span>
                <span className="text-[10px] uppercase font-semibold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Verified
                </span>
              </div>

              <h4 className="text-xs font-semibold text-slate-900 mb-1 leading-tight">
                {link.stage}
              </h4>

              <p className="text-[11px] text-slate-600 leading-snug line-clamp-3">
                {link.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
