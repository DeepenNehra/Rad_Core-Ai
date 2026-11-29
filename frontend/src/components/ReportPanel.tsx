import React, { useMemo, useState } from 'react';
import {
  FileText,
  Copy,
  Check,
  Download,
  Printer,
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  ClipboardList,
} from 'lucide-react';
import { RadiologyReport, StudyAnalysisResponse } from '../types';
import { downloadReportText, printClinicalReport } from '../utils/reportDownloader';

interface ReportPanelProps {
  report: RadiologyReport;
  fullAnalysis?: StudyAnalysisResponse;
  signedOffBy?: string | null;
}

interface ParsedSection {
  title: string;
  items: string[];
}

function parseReportSections(findingsText: string): ParsedSection[] {
  if (!findingsText) return [];
  return findingsText
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
      const first = lines[0] || '';
      if (first.endsWith(':') && lines.length > 1) {
        return {
          title: first.slice(0, -1),
          items: lines.slice(1).map((l) => l.replace(/^[-—•]\s*/, '')),
        };
      }
      return {
        title: 'Observations',
        items: lines.map((l) => l.replace(/^[-—•]\s*/, '')),
      };
    });
}

export const ReportPanel: React.FC<ReportPanelProps> = ({
  report,
  fullAnalysis,
  signedOffBy,
}) => {
  const [copied, setCopied] = useState<boolean>(false);

  const parsedSections = useMemo(() => parseReportSections(report.findings), [report.findings]);
  const impressionLines = useMemo(
    () =>
      (report.impression || '')
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
    [report.impression]
  );

  const handleCopyReport = () => {
    const fullText = `MEDIVISTA CLINICAL RADIOLOGY REPORT\n===================================\nSTUDY ID: ${fullAnalysis?.study_id || 'N/A'} | MODALITY: ${fullAnalysis?.modality || 'N/A'}\nEXAMINATION: ${report.examination}\nTECHNIQUE: ${report.technique}\nCOMPARISON: ${report.comparison}\n\nFINDINGS:\n${report.findings}\n\nIMPRESSION:\n${report.impression}\n\nURGENCY LEVEL: ${report.urgency_level}\n\nDISCLAIMER:\n${report.disclaimer}`;
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const urgencyBadge =
    {
      URGENT: 'bg-[#FFE4E1] text-[#292524] border-[#FFB7B2]',
      INTERMEDIATE: 'bg-[#EFEDF4] text-[#292524] border-stone-200',
      ROUTINE: 'bg-[#E8EFE8] text-[#292524] border-stone-200',
    }[report.urgency_level] || 'bg-[#EFEDF4] text-[#292524] border-stone-200';

  return (
    <div className="bg-white rounded-[2rem] border border-stone-200/80 p-6 shadow-soft flex flex-col h-full">
      {/* Hospital Report Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 border-b border-stone-100 mb-4 gap-2">
        <div className="flex items-center flex-wrap gap-2.5">
          <div className="w-8 h-8 rounded-2xl bg-[#EFEDF4] flex items-center justify-center text-[#292524]">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-[#292524]">
                Structured radiology report
              </span>
              <span
                className={`text-[10px] px-2.5 py-0.5 rounded-full border font-semibold tracking-wide ${urgencyBadge}`}
              >
                {report.urgency_level}
              </span>
            </div>
            {fullAnalysis && (
              <p className="text-[11px] text-[#78716C] font-mono">
                {fullAnalysis.study_id} · {fullAnalysis.modality}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center space-x-1.5 text-xs">
          <button
            onClick={handleCopyReport}
            className="flex items-center space-x-1 px-3 py-1.5 rounded-full bg-stone-50 hover:bg-stone-100 border border-stone-200 text-[#292524] font-medium transition-colors"
            title="Copy Full Report"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-700" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          {fullAnalysis && (
            <>
              <button
                onClick={() => downloadReportText(fullAnalysis, signedOffBy)}
                className="flex items-center space-x-1 px-3 py-1.5 rounded-full bg-stone-50 hover:bg-stone-100 border border-stone-200 text-[#292524] font-medium transition-colors"
                title="Download text report"
              >
                <Download className="w-3.5 h-3.5" />
                <span>TXT</span>
              </button>

              <button
                onClick={() => printClinicalReport(fullAnalysis, signedOffBy)}
                className="flex items-center space-x-1 px-3.5 py-1.5 rounded-full bg-[#292524] hover:bg-stone-800 text-[#FDFCF8] font-medium transition-colors shadow-2xs"
                title="Print or Save Hospital A4 PDF"
              >
                <Printer className="w-3.5 h-3.5 text-[#FFB7B2]" />
                <span>Print / PDF</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Scrollable Clinical Body */}
      <div className="space-y-4 overflow-y-auto max-h-[510px] pr-1 font-sans text-xs">
        {/* Examination / Technique / Comparison Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 bg-[#FDFCF8] p-4 rounded-3xl border border-stone-200/70">
          <div>
            <span className="text-[10px] uppercase font-semibold tracking-wider text-[#78716C] block mb-0.5">
              Examination
            </span>
            <span className="text-[#292524] font-semibold leading-snug block">
              {report.examination}
            </span>
          </div>
          <div>
            <span className="text-[10px] uppercase font-semibold tracking-wider text-[#78716C] block mb-0.5">
              Acquisition technique
            </span>
            <span className="text-[#78716C] leading-snug block">{report.technique}</span>
          </div>
          <div>
            <span className="text-[10px] uppercase font-semibold tracking-wider text-[#78716C] block mb-0.5">
              Comparison &amp; history
            </span>
            <span className="text-[#78716C] leading-snug block">{report.comparison}</span>
          </div>
        </div>

        {/* Anatomical Compartment Findings */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5">
            <ClipboardList className="w-3.5 h-3.5 text-[#e07a73]" />
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
              Anatomical findings breakdown
            </h4>
          </div>

          <div className="space-y-2">
            {parsedSections.map((sec) => {
              const isExcluded = sec.title.toLowerCase().includes('excluded') || sec.title.toLowerCase().includes('negative');
              const isContext = sec.title.toLowerCase().includes('context');
              const hasCritical = sec.items.some((i) => i.includes('CRITICAL FINDING'));
              const isUnremarkable =
                sec.items.length === 1 && sec.items[0].toLowerCase().startsWith('unremarkable');

              return (
                <div
                  key={sec.title}
                  className={`rounded-3xl border p-4 ${
                    hasCritical
                      ? 'bg-[#FFE4E1]/55 border-[#FFB7B2]'
                      : isExcluded
                      ? 'bg-[#E8EFE8]/70 border-stone-200/70'
                      : isContext
                      ? 'bg-[#EFEDF4]/80 border-stone-200/70'
                      : isUnremarkable
                      ? 'bg-[#FDFCF8] border-stone-200/60'
                      : 'bg-white border-stone-200/80 shadow-2xs'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#292524]">
                      {sec.title}
                    </span>
                    {hasCritical && (
                      <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-rose-700 text-white">
                        Critical
                      </span>
                    )}
                  </div>

                  <ul className="space-y-1 text-[#292524] leading-relaxed">
                    {sec.items.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span
                          className={`mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                            hasCritical
                              ? 'bg-rose-700'
                              : isExcluded
                              ? 'bg-emerald-700'
                              : isUnremarkable
                              ? 'bg-stone-400'
                              : 'bg-[#FFB7B2]'
                          }`}
                        />
                        <span className={isUnremarkable ? 'text-[#78716C]' : 'text-[#292524]'}>
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>

        {/* Diagnostic Impression Callout */}
        <div className="space-y-1.5">
          <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C] flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#292524]" />
            <span>Diagnostic impression &amp; clinical correlation</span>
          </h4>
          <div className="p-4 bg-[#FFE4E1]/40 rounded-3xl border border-[#FFB7B2]/70 space-y-1.5">
            {impressionLines.map((line, i) => (
              <p key={i} className="text-[#292524] font-medium leading-relaxed">
                {line}
              </p>
            ))}
          </div>
        </div>

        {/* Sign-Off Status */}
        {signedOffBy ? (
          <div className="p-3.5 bg-[#E8EFE8] border border-stone-200/70 rounded-3xl text-[11px] text-[#292524] font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0" />
            <span>
              Digitally verified &amp; signed off by: <strong>{signedOffBy}</strong>
            </span>
          </div>
        ) : (
          <div className="p-3 bg-[#FDFCF8] border border-stone-200/70 rounded-3xl text-[11px] text-[#78716C] flex items-center justify-between gap-2">
            <span>Awaiting attending clinician review &amp; digital sign-off.</span>
            <span className="font-mono text-[10px] text-[#292524] font-semibold">UNSIGNED DRAFT</span>
          </div>
        )}

        {/* Legal Disclaimer */}
        <div className="p-3.5 bg-[#FDFCF8] border border-stone-200/70 rounded-3xl text-[11px] text-[#78716C] flex items-start space-x-2">
          <AlertTriangle className="w-4 h-4 text-[#e07a73] flex-shrink-0 mt-0.5" />
          <p className="leading-tight">{report.disclaimer}</p>
        </div>
      </div>
    </div>
  );
};
