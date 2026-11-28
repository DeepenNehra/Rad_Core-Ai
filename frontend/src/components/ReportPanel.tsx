import React, { useState } from 'react';
import { FileText, Copy, Check, Download, Printer, AlertTriangle } from 'lucide-react';
import { RadiologyReport, StudyAnalysisResponse } from '../types';
import { downloadReportText, printClinicalReport } from '../utils/reportDownloader';

interface ReportPanelProps {
  report: RadiologyReport;
  fullAnalysis?: StudyAnalysisResponse;
  signedOffBy?: string | null;
}

export const ReportPanel: React.FC<ReportPanelProps> = ({
  report,
  fullAnalysis,
  signedOffBy,
}) => {
  const [copied, setCopied] = useState<boolean>(false);

  const handleCopyReport = () => {
    const fullText = `MEDIVISTA AI RADIOLOGY REPORT\n============================\nEXAMINATION: ${report.examination}\nTECHNIQUE: ${report.technique}\nCOMPARISON: ${report.comparison}\n\nFINDINGS:\n${report.findings}\n\nIMPRESSION:\n${report.impression}\n\nURGENCY LEVEL: ${report.urgency_level}\n\nDISCLAIMER:\n${report.disclaimer}`;
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const urgencyBadge =
    {
      URGENT: 'bg-rose-50 text-rose-800 border-rose-200',
      INTERMEDIATE: 'bg-amber-50 text-amber-800 border-amber-200',
      ROUTINE: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    }[report.urgency_level] || 'bg-teal-50 text-teal-800 border-teal-200';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col h-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 mb-4 gap-2">
        <div className="flex items-center space-x-2">
          <FileText className="w-4 h-4 text-teal-700" />
          <span className="text-sm font-display font-bold text-slate-900">
            Structured Radiology Report
          </span>
          <span className={`text-[11px] px-2.5 py-0.5 rounded-full border font-semibold ${urgencyBadge}`}>
            {report.urgency_level}
          </span>
        </div>

        <div className="flex items-center space-x-1.5 text-xs">
          <button
            onClick={handleCopyReport}
            className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 transition-colors"
            title="Copy to Clipboard"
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
                className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 transition-colors"
                title="Download text report"
              >
                <Download className="w-3.5 h-3.5" />
                <span>TXT</span>
              </button>

              <button
                onClick={() => printClinicalReport(fullAnalysis, signedOffBy)}
                className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold transition-colors shadow-2xs"
                title="Print or Save as PDF"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>PDF</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="space-y-4 overflow-y-auto max-h-[460px] pr-1 font-sans text-xs">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-500 block">Examination</span>
            <span className="text-slate-900 font-medium">{report.examination}</span>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-500 block">Technique</span>
            <span className="text-slate-700">{report.technique}</span>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-500 block">Comparison</span>
            <span className="text-slate-700">{report.comparison}</span>
          </div>
        </div>

        <div className="space-y-1.5">
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-teal-800">
            Organ-by-Organ Findings
          </h4>
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-slate-800 leading-relaxed whitespace-pre-wrap font-mono text-[11px]">
            {report.findings}
          </div>
        </div>

        <div className="space-y-1.5">
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
            Diagnostic Impression
          </h4>
          <div className="p-3.5 bg-amber-50/70 rounded-xl border border-amber-200 text-amber-950 leading-relaxed whitespace-pre-wrap font-medium">
            {report.impression}
          </div>
        </div>

        {signedOffBy && (
          <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-[11px] text-emerald-900 font-medium">
            Digitally Verified &amp; Signed Off by: <strong>{signedOffBy}</strong>
          </div>
        )}

        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 flex items-start space-x-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="leading-tight">{report.disclaimer}</p>
        </div>
      </div>
    </div>
  );
};
