import { StudyAnalysisResponse } from '../types';

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatFindingsHtml(findingsText: string): string {
  if (!findingsText) return '';
  return findingsText
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
      const first = lines[0] || '';
      const hasHeader = first.endsWith(':') && lines.length > 1;
      const title = hasHeader ? first.slice(0, -1) : 'Findings';
      const items = (hasHeader ? lines.slice(1) : lines).map((l) => l.replace(/^[-—•]\s*/, ''));
      const isCrit = items.some((i) => i.includes('CRITICAL FINDING'));
      return `
        <div class="sec-card ${isCrit ? 'sec-critical' : ''}">
          <div class="sec-title">${escapeHtml(title)}</div>
          <ul>
            ${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
          </ul>
        </div>
      `;
    })
    .join('');
}

/**
 * Downloads full plain-text clinical report and prescription draft.
 */
export const downloadReportText = (data: StudyAnalysisResponse, signedOffBy?: string | null) => {
  const patient = data.patient_info;
  const report = data.radiology_report;
  const cds = data.clinical_decision_support;
  const guidance = data.patient_guidance;
  const signer = signedOffBy || data.signed_off_by;

  let content = `================================================================================
                    MEDIVISTA AI — CLINICAL STUDY REPORT
                    Multimodal Medical Imaging AI Copilot
================================================================================

STUDY INFORMATION:
------------------
Study ID        : ${data.study_id}
Modality        : ${data.modality}
Processing Time : ${(data.processing_time_ms || 0).toFixed(1)} ms
Triage Urgency  : ${report.urgency_level}
Timestamp       : ${new Date().toLocaleString()}
${signer ? `Verified By     : ${signer}\n` : ''}
PATIENT DEMOGRAPHICS & CLINICAL HISTORY:
----------------------------------------
Patient ID       : ${patient.patient_id}
Age              : ${patient.age ? `${patient.age} Years` : 'Not provided'}
Biological Sex   : ${patient.gender || 'Unknown'}
Presenting Signs : ${patient.symptoms || 'None recorded'}
Clinical History : ${patient.clinical_history || 'No prior history'}

================================================================================
                         STRUCTURED RADIOLOGY REPORT
================================================================================

EXAMINATION:
${report.examination}

TECHNIQUE:
${report.technique}

COMPARISON:
${report.comparison}

FINDINGS:
${report.findings}

DIAGNOSTIC IMPRESSION:
${report.impression}

================================================================================
                    CLINICAL DECISION SUPPORT (CDS)
================================================================================

TRIAGE STRATIFICATION:
${cds.urgency_stratification}

PRIORITIZED DIFFERENTIAL DIAGNOSES:
${cds.differentials.map((d, i) => `${i + 1}. ${d.diagnosis} (${Math.round(d.probability * 100)}% Probability)\n   Evidence: ${d.evidence}`).join('\n\n')}

RECOMMENDED CONFIRMATORY DIAGNOSTIC WORKUP:
${cds.suggested_confirmatory_tests.map((t) => `• ${t}`).join('\n')}

ACCREDITED GUIDELINES CITED:
${cds.guidelines_referenced.map((g) => `• ${g}`).join('\n')}
`;

  if (guidance) {
    content += `
================================================================================
                      PHYSICIAN PRESCRIPTION DRAFT (Rx)
================================================================================
${guidance.prescriptions_draft.map((rx, idx) => `
[Rx #${idx + 1}] ${rx.medication_name} — ${rx.dosage} (${rx.route})
Schedule : ${rx.frequency}
Duration : ${rx.duration}
Directions: ${rx.instructions}
Precaution: ${rx.precaution || 'Standard medication precautions apply'}
--------------------------------------------------------------------------------`).join('')}

================================================================================
                   WHAT PATIENT MUST STRICTLY AVOID
================================================================================
${guidance.things_to_avoid.map((item) => `• ${item}`).join('\n')}

================================================================================
                 SEQUENTIAL RECOVERY & CARE PLAN (PHASES)
================================================================================
${guidance.sequential_care_plan.map((step) => `
[${step.phase}] — Timeline: ${step.timeframe}
${step.actions.map((act) => `  → ${act}`).join('\n')}`).join('\n')}

================================================================================
               EMERGENCY WARNING SIGNS (RED FLAGS TO SEEK ER)
================================================================================
${guidance.red_flag_warning_symptoms.map((rf) => `• ${rf}`).join('\n')}

LIFESTYLE & SUPPORTIVE RECOMMENDATIONS:
${guidance.lifestyle_and_diet_recommendations.map((ls) => `• ${ls}`).join('\n')}
`;
  }

  content += `
================================================================================
MANDATORY CLINICAL DISCLAIMER:
${report.disclaimer}
All AI-generated recommendations require mandatory validation and sign-off by a
licensed physician before administration or clinical action.
================================================================================
`;

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${data.study_id}_Medical_Report.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * Opens a hospital-grade printable A4 report (Medical Teal theme + embedded AI scan image)
 * allowing the clinician to print or "Save as PDF".
 */
export const printClinicalReport = (data: StudyAnalysisResponse, signedOffBy?: string | null) => {
  const patient = data.patient_info;
  const report = data.radiology_report;
  const cds = data.clinical_decision_support;
  const guidance = data.patient_guidance;
  const signer = signedOffBy || data.signed_off_by;
  const annotatedImg = data.grounding?.annotated_image_b64;
  const heatmapImg = data.grounding?.heatmap_image_b64;

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Popup blocked. Please allow popups for this site to generate the PDF report.');
    return;
  }

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Clinical Study Report — ${data.study_id}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      line-height: 1.5;
      font-size: 10.5pt;
      margin: 0;
      padding: 8px;
    }
    .header {
      border-bottom: 2.5px solid #0f766e;
      padding-bottom: 12px;
      margin-bottom: 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .logo { font-size: 19pt; font-weight: 800; color: #0f766e; letter-spacing: -0.4px; }
    .sublogo { font-size: 8.5pt; color: #475569; margin-top: 2px; }
    .badge { display: inline-block; padding: 4px 10px; font-size: 8.5pt; font-weight: 700; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.4px; }
    .badge-urgent { background: #fef2f2; color: #b91c1c; border: 1px solid #fca5a5; }
    .badge-intermediate { background: #fffbeb; color: #b45309; border: 1px solid #fcd34d; }
    .badge-routine { background: #ecfdf5; color: #047857; border: 1px solid #6ee7b7; }
    .meta-table { width: 100%; border-collapse: collapse; margin-bottom: 14px; background: #f8fafc; border: 1px solid #cbd5e1; }
    .meta-table td { padding: 6px 10px; font-size: 9pt; border: 1px solid #cbd5e1; }
    .meta-label { font-weight: 700; color: #334155; width: 17%; background: #f1f5f9; }
    .meta-val { color: #0f172a; width: 33%; font-weight: 500; }
    h2 { font-size: 12pt; color: #0f766e; border-bottom: 1.5px solid #cbd5e1; padding-bottom: 4px; margin-top: 16px; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.4px; }
    h3 { font-size: 10pt; color: #1e293b; margin-top: 10px; margin-bottom: 5px; }
    .scan-strip { display: flex; gap: 12px; margin: 10px 0 14px 0; }
    .scan-card { flex: 1; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; background: #0b1120; text-align: center; }
    .scan-card img { width: 100%; max-height: 210px; object-fit: contain; display: block; margin: 0 auto; }
    .scan-cap { background: #f8fafc; color: #334155; font-size: 8pt; font-weight: 600; padding: 4px 8px; border-top: 1px solid #cbd5e1; }
    .sec-card { background: #ffffff; border: 1px solid #cbd5e1; border-left: 3.5px solid #0f766e; border-radius: 6px; padding: 8px 12px; margin-bottom: 8px; page-break-inside: avoid; }
    .sec-critical { background: #fef2f2; border-color: #fecaca; border-left-color: #dc2626; }
    .sec-title { font-size: 9pt; font-weight: 700; text-transform: uppercase; color: #0f766e; margin-bottom: 4px; }
    .sec-critical .sec-title { color: #b91c1c; }
    .sec-card ul { margin: 0; padding-left: 16px; font-size: 9pt; color: #1e293b; }
    .sec-card li { margin-bottom: 2px; }
    .impression-box { background: #fffbeb; border: 1px solid #fcd34d; border-left: 4px solid #d97706; border-radius: 6px; padding: 10px 14px; font-size: 9.5pt; font-weight: 600; color: #78350f; white-space: pre-wrap; margin-bottom: 14px; }
    table.data-table { width: 100%; border-collapse: collapse; margin-top: 6px; margin-bottom: 12px; font-size: 9pt; }
    table.data-table th, table.data-table td { border: 1px solid #cbd5e1; padding: 6px 9px; text-align: left; }
    table.data-table th { background: #f1f5f9; color: #0f172a; font-weight: 700; }
    .avoid-box { background: #fef2f2; border: 1px solid #fecaca; border-radius: 6px; padding: 9px 13px; margin-bottom: 12px; }
    .avoid-item { color: #991b1b; font-size: 9pt; margin-bottom: 3px; }
    .red-flag-box { background: #fff1f2; border: 1px solid #fda4af; border-radius: 6px; padding: 9px 13px; margin-bottom: 12px; }
    .red-flag-item { color: #be123c; font-size: 9pt; margin-bottom: 3px; font-weight: 600; }
    .phase-card { border: 1px solid #cbd5e1; border-left: 4px solid #0f766e; background: #f8fafc; padding: 7px 11px; margin-bottom: 7px; border-radius: 4px; page-break-inside: avoid; }
    .phase-title { font-weight: 700; color: #0f766e; font-size: 9.5pt; }
    .phase-time { font-size: 8.5pt; color: #475569; font-weight: 500; margin-left: 6px; }
    .phase-action { font-size: 8.8pt; color: #334155; margin-top: 2px; }
    .footer-disclaimer { margin-top: 18px; padding-top: 10px; border-top: 1px dashed #94a3b8; font-size: 7.8pt; color: #475569; line-height: 1.4; }
    .sign-off { margin-top: 20px; display: flex; justify-content: space-between; align-items: flex-end; font-size: 9pt; color: #334155; }
    .sign-line { width: 250px; border-top: 1.5px solid #0f172a; margin-top: 28px; text-align: center; padding-top: 4px; font-weight: 600; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="logo">MEDIVISTA<span style="color:#0f172a;">.AI</span> <span style="font-size: 10pt; color: #475569; font-weight: 500;">| Clinical Imaging &amp; Radiology Report</span></div>
      <div class="sublogo">Evidence-Grounded Diagnostic Support (BioViL-T &amp; BiomedCLIP) • 8-Stage Audit Pipeline</div>
    </div>
    <div>
      <span class="badge ${
        report.urgency_level === 'URGENT'
          ? 'badge-urgent'
          : report.urgency_level === 'INTERMEDIATE'
          ? 'badge-intermediate'
          : 'badge-routine'
      }">Triage: ${report.urgency_level}</span>
    </div>
  </div>

  <table class="meta-table">
    <tr>
      <td class="meta-label">Study ID</td>
      <td class="meta-val" style="font-family: ui-monospace, monospace;">${data.study_id}</td>
      <td class="meta-label">Report Timestamp</td>
      <td class="meta-val">${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}</td>
    </tr>
    <tr>
      <td class="meta-label">Patient ID</td>
      <td class="meta-val" style="font-family: ui-monospace, monospace;">${patient.patient_id}</td>
      <td class="meta-label">Age / Sex</td>
      <td class="meta-val">${patient.age ? `${patient.age} Years` : 'N/A'} / ${patient.gender || 'Unknown'}</td>
    </tr>
    <tr>
      <td class="meta-label">Modality</td>
      <td class="meta-val"><strong>${data.modality}</strong></td>
      <td class="meta-label">Inference Time</td>
      <td class="meta-val">${(data.processing_time_ms || 0).toFixed(1)} ms</td>
    </tr>
    <tr>
      <td class="meta-label">Clinical Indication</td>
      <td class="meta-val" colspan="3">${escapeHtml(patient.symptoms || 'Not provided')}${patient.clinical_history ? ` • History: ${escapeHtml(patient.clinical_history)}` : ''}</td>
    </tr>
  </table>

  <h2>1. Structured Radiology Report</h2>
  <div style="font-size: 8.8pt; color: #334155; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 7px 10px; margin-bottom: 10px;">
    <strong>Examination:</strong> ${escapeHtml(report.examination)}<br/>
    <strong>Technique:</strong> ${escapeHtml(report.technique)}<br/>
    <strong>Comparison:</strong> ${escapeHtml(report.comparison)}
  </div>

  ${annotatedImg ? `
  <div class="scan-strip">
    <div class="scan-card">
      <img src="data:image/png;base64,${annotatedImg}" alt="Grounded AI Bounding Box Overlay" />
      <div class="scan-cap">AI Spatial Localization (Annotated ROI)</div>
    </div>
    ${heatmapImg ? `
    <div class="scan-card">
      <img src="data:image/png;base64,${heatmapImg}" alt="Attention Heatmap" />
      <div class="scan-cap">BiomedCLIP Attention Heatmap</div>
    </div>` : ''}
  </div>` : ''}

  <h3>Organ &amp; Compartment Findings</h3>
  ${formatFindingsHtml(report.findings)}

  <h3>Diagnostic Impression</h3>
  <div class="impression-box">${escapeHtml(report.impression)}</div>

  <h2>2. Clinical Decision Support &amp; Differentials</h2>
  <table class="data-table">
    <thead>
      <tr>
        <th style="width: 34%;">Differential Diagnosis</th>
        <th style="width: 14%;">Likelihood</th>
        <th>Clinical &amp; Radiologic Evidence</th>
      </tr>
    </thead>
    <tbody>
      ${cds.differentials.map((d) => `
        <tr>
          <td><strong>${d.diagnosis}</strong></td>
          <td>${Math.round(d.probability * 100)}%</td>
          <td style="color: #334155; font-size: 8.5pt;">${d.evidence}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  ${guidance ? `
  <h2>3. Physician-Reviewable Prescription Draft (Rx)</h2>
  <table class="data-table">
    <thead>
      <tr>
        <th>Medication</th>
        <th>Dosage &amp; Route</th>
        <th>Frequency</th>
        <th>Duration</th>
        <th>Administration Notes</th>
      </tr>
    </thead>
    <tbody>
      ${guidance.prescriptions_draft.map((rx) => `
        <tr>
          <td><strong>${rx.medication_name}</strong></td>
          <td>${rx.dosage} (${rx.route})</td>
          <td>${rx.frequency}</td>
          <td>${rx.duration}</td>
          <td style="font-size: 8.5pt;">${rx.instructions}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <h2>4. Critical Avoidance Guidelines (Patient Precautions)</h2>
  <div class="avoid-box">
    ${guidance.things_to_avoid.map((item) => `<div class="avoid-item">• ${item}</div>`).join('')}
  </div>

  <h2>5. Phased Recovery &amp; Care Plan</h2>
  <div>
    ${guidance.sequential_care_plan.map((step) => `
      <div class="phase-card">
        <div class="phase-title">${step.phase} <span class="phase-time">(${step.timeframe})</span></div>
        ${step.actions.map((act) => `<div class="phase-action">• ${act}</div>`).join('')}
      </div>
    `).join('')}
  </div>

  <h2>6. Emergency Warning Signs (Red Flags)</h2>
  <div class="red-flag-box">
    ${guidance.red_flag_warning_symptoms.map((rf) => `<div class="red-flag-item">• ${rf}</div>`).join('')}
  </div>
  ` : ''}

  <div class="sign-off">
    <div style="max-width: 58%;">
      <div><strong>Guidelines Referenced:</strong> ${cds.guidelines_referenced.slice(0, 2).join('; ')}</div>
      <div style="margin-top: 4px;">${signer ? `Digitally Verified by: <strong style="color:#047857;">${signer}</strong>` : 'Status: <strong>Pending Attending Physician Verification</strong>'}</div>
    </div>
    <div>
      <div class="sign-line">${signer ? `${signer} (Verified Digital Sign-Off)` : 'Attending Radiologist Signature &amp; Stamp'}</div>
    </div>
  </div>

  <div class="footer-disclaimer">
    <strong>Mandatory Clinical Disclaimer:</strong> ${report.disclaimer}
  </div>

  <script>
    window.onload = function() {
      setTimeout(function() {
        window.print();
      }, 350);
    };
  </script>
</body>
</html>
`;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
};
