import React from 'react';
import { Link2, CheckCircle2 } from 'lucide-react';
import { EvidenceChainLink } from '../types';

interface EvidenceChainProps {
  chain: EvidenceChainLink[];
  processingTimeMs: number;
}

export const EvidenceChain: React.FC<EvidenceChainProps> = ({ chain, processingTimeMs }) => {
  return (
    <div className="bg-white rounded-[2rem] border border-stone-200/80 p-6 shadow-soft">
      <div className="flex flex-wrap items-center justify-between pb-3.5 border-b border-stone-100 mb-4 gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#292524] flex items-center gap-2">
            <Link2 className="w-4 h-4 text-[#e07a73]" />
            <span>Traceable AI evidence chain</span>
          </h3>
          <p className="text-[11px] text-[#78716C]">
            Auditable step-by-step reasoning trail from ingestion to clinical decision support
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-[11px] text-[#78716C]">Total latency:</span>
          <span className="text-xs font-mono px-3 py-1 rounded-full bg-[#EFEDF4] text-[#292524] font-semibold tabular-nums">
            {processingTimeMs.toFixed(1)} ms
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {chain.map((link) => (
          <div
            key={link.step}
            className="bg-[#FDFCF8] p-4 rounded-3xl border border-stone-200/70 flex flex-col justify-between hover:border-[#FFB7B2] transition-colors"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="w-6 h-6 rounded-full bg-[#FFB7B2]/60 text-[#292524] text-[11px] font-semibold flex items-center justify-center tabular-nums">
                  {link.step}
                </span>
                <span className="text-[10px] uppercase font-medium text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Verified
                </span>
              </div>

              <h4 className="text-xs font-semibold text-[#292524] mb-1 leading-tight">
                {link.stage}
              </h4>

              <p className="text-[11px] text-[#78716C] leading-snug line-clamp-3">
                {link.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
