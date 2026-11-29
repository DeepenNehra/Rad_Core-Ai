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
    const fullText = `MEDIVISTA AI RADIOLOGY REPORT\n============================\nSTUDY ID: ${fullAnalysis?.study_id || 'N/A'} | MODALITY: ${fullAnalysis?.modality || 'N/A'}\nEXAMINATION: ${report.examination}\nTECHNIQUE: ${report.technique}\nCOMPARISON: ${report.comparison}\n\nFINDINGS:\n${report.findings}\n\nIMPRESSION:\n${report.impression}\n\nURGENCY LEVEL: ${report.urgency_level}\n\nDISCLAIMER:\n${report.disclaimer}`;
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const urgencyBadge =
    {
      URGENT: 'bg-rose-50 text-rose-800 border-rose-300',
      INTERMEDIATE: 'bg-amber-50 text-amber-800 border-amber-300',
      ROUTINE: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    }[report.urgency_level] || 'bg-teal-50 text-teal-800 border-teal-200';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col h-full">
      {/* Hospital Report Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 border-b border-slate-200 mb-4 gap-2">
        <div className="flex items-center flex-wrap gap-2">
          <div className="w-7 h-7 rounded-lg bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-display font-bold text-slate-900">
                Structured Radiology Report
              </span>
              <span
                className={`text-[10px] px-2.5 py-0.5 rounded-full border font-bold tracking-wide ${urgencyBadge}`}
              >
                {report.urgency_level}
              </span>
            </div>
            {fullAnalysis && (
              <p className="text-[11px] text-slate-500 font-mono">
                {fullAnalysis.study_id} • {fullAnalysis.modality}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center space-x-1.5 text-xs">
          <button
            onClick={handleCopyReport}
            className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-medium transition-colors"
            title="Copy Full Report"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          {fullAnalysis && (
            <>
              <button
                onClick={() => downloadReportText(fullAnalysis, signedOffBy)}
                className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-medium transition-colors"
                title="Download text report"
              >
                <Download className="w-3.5 h-3.5" />
                <span>TXT</span>
              </button>

              <button
                onClick={() => printClinicalReport(fullAnalysis, signedOffBy)}
                className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold transition-colors shadow-2xs"
                title="Print or Save Hospital A4 PDF"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / PDF</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Scrollable Clinical Body */}
      <div className="space-y-4 overflow-y-auto max-h-[510px] pr-1 font-sans text-xs">
        {/* Examination / Technique / Comparison Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-teal-800 block mb-0.5">
              Examination
            </span>
            <span className="text-slate-900 font-semibold leading-snug block">
              {report.examination}
            </span>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-teal-800 block mb-0.5">
              Acquisition Technique
            </span>
            <span className="text-slate-700 leading-snug block">{report.technique}</span>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-teal-800 block mb-0.5">
              Comparison &amp; History
            </span>
            <span className="text-slate-700 leading-snug block">{report.comparison}</span>
          </div>
        </div>

        {/* Anatomical Compartment Findings */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5">
            <ClipboardList className="w-3.5 h-3.5 text-teal-700" />
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
              Anatomical Findings Breakdown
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
                  className={`rounded-xl border p-3 ${
                    hasCritical
                      ? 'bg-rose-50/70 border-rose-200'
                      : isExcluded
                      ? 'bg-emerald-50/40 border-emerald-200'
                      : isContext
                      ? 'bg-sky-50/50 border-sky-200'
                      : isUnremarkable
                      ? 'bg-slate-50/60 border-slate-200'
                      : 'bg-white border-slate-200 shadow-2xs'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span
                      className={`text-[11px] font-bold uppercase tracking-wide ${
                        hasCritical
                          ? 'text-rose-800'
                          : isExcluded
                          ? 'text-emerald-800'
                          : isContext
                          ? 'text-sky-800'
                          : 'text-teal-800'
                      }`}
                    >
                      {sec.title}
                    </span>
                    {hasCritical && (
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-rose-600 text-white">
                        Critical
                      </span>
                    )}
                  </div>

                  <ul className="space-y-1 text-slate-800 leading-relaxed">
                    {sec.items.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span
                          className={`mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                            hasCritical
                              ? 'bg-rose-600'
                              : isExcluded
                              ? 'bg-emerald-600'
                              : isUnremarkable
                              ? 'bg-slate-400'
                              : 'bg-teal-600'
                          }`}
                        />
                        <span className={isUnremarkable ? 'text-slate-500' : 'text-slate-800'}>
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
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
            <span>Diagnostic Impression &amp; Clinical Correlation</span>
          </h4>
          <div className="p-3.5 bg-amber-50/80 rounded-xl border border-amber-200 space-y-1.5">
            {impressionLines.map((line, i) => (
              <p key={i} className="text-slate-900 font-medium leading-relaxed">
                {line}
              </p>
            ))}
          </div>
        </div>

        {/* Sign-Off Status */}
        {signedOffBy ? (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-[11px] text-emerald-900 font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>
              Digitally Verified &amp; Signed Off by: <strong>{signedOffBy}</strong>
            </span>
          </div>
        ) : (
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 flex items-center justify-between gap-2">
            <span>Awaiting attending clinician review &amp; digital sign-off.</span>
            <span className="font-mono text-[10px] text-amber-700 font-semibold">UNSIGNED DRAFT</span>
          </div>
        )}

        {/* Legal Disclaimer */}
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 flex items-start space-x-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="leading-tight">{report.disclaimer}</p>
        </div>
      </div>
    </div>
  );
};
