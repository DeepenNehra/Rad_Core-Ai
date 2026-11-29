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
 * Downloads comprehensive plain-text clinical report, workup & prescription draft.
 */
export const downloadReportText = (data: StudyAnalysisResponse, signedOffBy?: string | null) => {
  const patient = data.patient_info;
  const report = data.radiology_report;
  const cds = data.clinical_decision_support;
  const guidance = data.patient_guidance;
  const signer = signedOffBy || data.signed_off_by;

  let content = `================================================================================
                  MEDIVISTA CLINICAL — COMPREHENSIVE CLINICAL REPORT
                  Multimodal Medical Imaging Copilot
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
                         1. STRUCTURED RADIOLOGY REPORT
================================================================================

EXAMINATION:
${report.examination}

TECHNIQUE:
${report.technique}

COMPARISON:
${report.comparison}

DETAILED ANATOMICAL FINDINGS:
${report.findings}

DIAGNOSTIC IMPRESSION:
${report.impression}

DETECTED PATHOLOGIES SUMMARY (${data.findings.length}):
${data.findings.length > 0 ? data.findings.map((f, i) => `${i + 1}. ${f.label} | Region: ${f.anatomical_location} | Confidence: ${Math.round(f.confidence * 100)}% (Uncertainty: ${Math.round(f.uncertainty * 100)}%) | Severity: ${f.severity}${f.is_critical ? ' [CRITICAL]' : ''}`).join('\n') : 'None — within normative baseline.'}

================================================================================
                    2. CLINICAL DECISION SUPPORT (CDS)
================================================================================

TRIAGE STRATIFICATION:
${cds.urgency_stratification}

PRIORITIZED DIFFERENTIAL DIAGNOSES:
${cds.differentials.map((d, i) => `${i + 1}. ${d.diagnosis} (${Math.round(d.probability * 100)}% Probability)\n   Evidence: ${d.evidence}`).join('\n\n')}

RECOMMENDED CONFIRMATORY DIAGNOSTIC WORKUP:
${cds.suggested_confirmatory_tests.map((t) => `• ${t}`).join('\n')}

CLINICIAN-REVIEWABLE TREATMENT CONSIDERATIONS:
${cds.treatment_considerations_draft.map((t) => `→ ${t}`).join('\n')}

ACCREDITED GUIDELINES CITED:
${cds.guidelines_referenced.map((g) => `• ${g}`).join('\n')}
`;

  if (guidance) {
    content += `
================================================================================
                      3. PHYSICIAN PRESCRIPTION DRAFT (Rx)
================================================================================
${guidance.prescriptions_draft.map((rx, idx) => `
[Rx #${idx + 1}] ${rx.medication_name}${rx.therapeutic_class ? ` (${rx.therapeutic_class})` : ''}
Dosage & Route : ${rx.dosage} (${rx.route})
Schedule       : ${rx.frequency}
Duration       : ${rx.duration}
Used For       : ${rx.used_for || rx.instructions}
Directions     : ${rx.instructions}
Precautions    : ${rx.precaution || 'Standard medication precautions apply'}
--------------------------------------------------------------------------------`).join('')}

================================================================================
                   4. AVOIDANCE & SUPPORTIVE LIFESTYLE CARE
================================================================================

WHAT PATIENT MUST STRICTLY AVOID:
${guidance.things_to_avoid.map((item) => `• ${item}`).join('\n')}

SUPPORTIVE LIFESTYLE & NUTRITION RECOMMENDATIONS:
${guidance.lifestyle_and_diet_recommendations.map((ls) => `• ${ls}`).join('\n')}

================================================================================
                 5. SEQUENTIAL RECOVERY & CARE PLAN (PHASES)
================================================================================
${guidance.sequential_care_plan.map((step) => `
[${step.phase}] — Timeline: ${step.timeframe}
${step.actions.map((act) => `  → ${act}`).join('\n')}`).join('\n')}

================================================================================
               6. EMERGENCY WARNING SIGNS (RED FLAGS TO SEEK ER)
================================================================================
${guidance.red_flag_warning_symptoms.map((rf) => `• ${rf}`).join('\n')}
`;
  }

  if (data.evidence_chain?.length) {
    content += `
================================================================================
               7. TRACEABLE 8-STAGE AI AUDIT CHAIN (${data.evidence_chain.length} STEPS)
================================================================================
${data.evidence_chain.map((step) => `Stage ${step.step}: ${step.stage}\n  ${step.description}`).join('\n')}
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
  link.download = `${data.study_id}_Detailed_Clinical_Report.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * Opens a comprehensive, hospital-grade printable A4 clinical report
 * including embedded scan overlays, safety calibration metrics, workup tests,
 * and full Rx with "Used For (Clinical Purpose)" explanations.
 */
export const printClinicalReport = (data: StudyAnalysisResponse, signedOffBy?: string | null) => {
  const patient = data.patient_info;
  const report = data.radiology_report;
  const cds = data.clinical_decision_support;
  const guidance = data.patient_guidance;
  const signer = signedOffBy || data.signed_off_by;
  const annotatedImg = data.grounding?.annotated_image_b64;
  const heatmapImg = data.grounding?.heatmap_image_b64;
  const unc = data.uncertainty_summary;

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
  <title>Detailed Clinical Report — ${escapeHtml(data.study_id)}</title>
  <style>
    @page { size: A4; margin: 13mm; }
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #1c1917;
      line-height: 1.48;
      font-size: 9.8pt;
      margin: 0;
      padding: 6px;
    }
    .header {
      border-bottom: 2.5px solid #292524;
      padding-bottom: 10px;
      margin-bottom: 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .logo { font-size: 18pt; font-weight: 800; color: #292524; letter-spacing: -0.4px; }
    .sublogo { font-size: 8.2pt; color: #57534e; margin-top: 2px; }
    .badge { display: inline-block; padding: 4px 11px; font-size: 8.5pt; font-weight: 700; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.4px; }
    .badge-urgent { background: #ffe4e1; color: #b91c1c; border: 1px solid #fca5a5; }
    .badge-intermediate { background: #efedf4; color: #292524; border: 1px solid #cbd5e1; }
    .badge-routine { background: #e8efe8; color: #047857; border: 1px solid #86efac; }
    .meta-table { width: 100%; border-collapse: collapse; margin-bottom: 12px; background: #fdfcf8; border: 1px solid #d6d3d1; }
    .meta-table td { padding: 5px 9px; font-size: 8.8pt; border: 1px solid #d6d3d1; }
    .meta-label { font-weight: 700; color: #44403c; width: 17%; background: #f5f5f4; }
    .meta-val { color: #1c1917; width: 33%; font-weight: 500; }
    h2 { font-size: 11.2pt; color: #292524; border-bottom: 1.5px solid #d6d3d1; padding-bottom: 4px; margin-top: 15px; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.4px; }
    h3 { font-size: 9.6pt; color: #292524; margin-top: 9px; margin-bottom: 4px; }
    .kpi-strip { display: flex; gap: 8px; margin-bottom: 10px; }
    .kpi-pill { flex: 1; background: #f5f5f4; border: 1px solid #d6d3d1; border-radius: 6px; padding: 6px 9px; font-size: 8.2pt; }
    .kpi-pill strong { display: block; font-size: 10pt; color: #1c1917; margin-top: 1px; }
    .scan-strip { display: flex; gap: 10px; margin: 9px 0 12px 0; }
    .scan-card { flex: 1; border: 1px solid #d6d3d1; border-radius: 8px; overflow: hidden; background: #141210; text-align: center; page-break-inside: avoid; }
    .scan-card img { width: 100%; max-height: 205px; object-fit: contain; display: block; margin: 0 auto; }
    .scan-cap { background: #f5f5f4; color: #292524; font-size: 8pt; font-weight: 600; padding: 4px 8px; border-top: 1px solid #d6d3d1; }
    .sec-card { background: #ffffff; border: 1px solid #d6d3d1; border-left: 3.5px solid #0f766e; border-radius: 6px; padding: 7px 11px; margin-bottom: 7px; page-break-inside: avoid; }
    .sec-critical { background: #fef2f2; border-color: #fecaca; border-left-color: #dc2626; }
    .sec-title { font-size: 8.8pt; font-weight: 700; text-transform: uppercase; color: #0f766e; margin-bottom: 3px; }
    .sec-critical .sec-title { color: #b91c1c; }
    .sec-card ul { margin: 0; padding-left: 15px; font-size: 8.8pt; color: #1c1917; }
    .sec-card li { margin-bottom: 2px; }
    .impression-box { background: #fffbeb; border: 1px solid #fcd34d; border-left: 4px solid #d97706; border-radius: 6px; padding: 9px 12px; font-size: 9.2pt; font-weight: 600; color: #78350f; white-space: pre-wrap; margin-bottom: 12px; }
    .two-col { display: flex; gap: 10px; margin-bottom: 10px; }
    .col-box { flex: 1; background: #fafaf9; border: 1px solid #d6d3d1; border-radius: 6px; padding: 8px 11px; font-size: 8.5pt; page-break-inside: avoid; }
    .col-box h4 { margin: 0 0 5px 0; font-size: 8.8pt; text-transform: uppercase; color: #292524; }
    .col-box ul { margin: 0; padding-left: 15px; }
    .col-box li { margin-bottom: 3px; }
    table.data-table { width: 100%; border-collapse: collapse; margin-top: 6px; margin-bottom: 11px; font-size: 8.6pt; }
    table.data-table th, table.data-table td { border: 1px solid #d6d3d1; padding: 6px 8px; text-align: left; vertical-align: top; }
    table.data-table th { background: #f5f5f4; color: #1c1917; font-weight: 700; }
    .used-for-badge { display: inline-block; background: #e8efe8; color: #14532d; border: 1px solid #bbf7d0; padding: 2px 6px; border-radius: 4px; font-size: 7.5pt; font-weight: 700; margin-bottom: 3px; text-transform: uppercase; }
    .rx-precaution { margin-top: 4px; font-size: 7.8pt; color: #991b1b; background: #fef2f2; padding: 3px 6px; border-radius: 4px; border: 1px solid #fecaca; }
    .avoid-box { background: #fef2f2; border: 1px solid #fecaca; border-radius: 6px; padding: 8px 12px; margin-bottom: 8px; }
    .avoid-item { color: #991b1b; font-size: 8.6pt; margin-bottom: 3px; }
    .lifestyle-box { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; padding: 8px 12px; margin-bottom: 10px; }
    .lifestyle-item { color: #166534; font-size: 8.6pt; margin-bottom: 3px; }
    .red-flag-box { background: #fff1f2; border: 1px solid #fda4af; border-radius: 6px; padding: 8px 12px; margin-bottom: 10px; }
    .red-flag-item { color: #be123c; font-size: 8.8pt; margin-bottom: 3px; font-weight: 600; }
    .phase-card { border: 1px solid #d6d3d1; border-left: 4px solid #292524; background: #fafaf9; padding: 7px 11px; margin-bottom: 6px; border-radius: 4px; page-break-inside: avoid; }
    .phase-title { font-weight: 700; color: #292524; font-size: 9.2pt; }
    .phase-time { font-size: 8.2pt; color: #57534e; font-weight: 500; margin-left: 6px; }
    .phase-action { font-size: 8.5pt; color: #44403c; margin-top: 2px; }
    .footer-disclaimer { margin-top: 14px; padding-top: 8px; border-top: 1px dashed #a8a29e; font-size: 7.6pt; color: #57534e; line-height: 1.4; }
    .sign-off { margin-top: 18px; display: flex; justify-content: space-between; align-items: flex-end; font-size: 8.8pt; color: #292524; page-break-inside: avoid; }
    .sign-line { width: 250px; border-top: 1.5px solid #292524; margin-top: 26px; text-align: center; padding-top: 4px; font-weight: 600; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="logo">MEDIVISTA <span style="color:#e07a73;">CLINICAL</span> <span style="font-size: 9.5pt; color: #57534e; font-weight: 500;">| Comprehensive Diagnostic &amp; Rx Report</span></div>
      <div class="sublogo">Evidence-Grounded Clinical Imaging Copilot (BioViL-T &amp; BiomedCLIP) • 8-Stage Audit Pipeline</div>
    </div>
    <div>
      <span class="badge ${
        report.urgency_level === 'URGENT'
          ? 'badge-urgent'
          : report.urgency_level === 'INTERMEDIATE'
          ? 'badge-intermediate'
          : 'badge-routine'
      }">Triage: ${escapeHtml(report.urgency_level)}</span>
    </div>
  </div>

  <table class="meta-table">
    <tr>
      <td class="meta-label">Study ID</td>
      <td class="meta-val" style="font-family: ui-monospace, monospace;">${escapeHtml(data.study_id)}</td>
      <td class="meta-label">Report Timestamp</td>
      <td class="meta-val">${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}</td>
    </tr>
    <tr>
      <td class="meta-label">Patient ID</td>
      <td class="meta-val" style="font-family: ui-monospace, monospace;">${escapeHtml(patient.patient_id)}</td>
      <td class="meta-label">Age / Sex</td>
      <td class="meta-val">${patient.age ? `${patient.age} Years` : 'N/A'} / ${escapeHtml(patient.gender || 'Unknown')}</td>
    </tr>
    <tr>
      <td class="meta-label">Modality</td>
      <td class="meta-val"><strong>${escapeHtml(data.modality)}</strong></td>
      <td class="meta-label">Pipeline Latency</td>
      <td class="meta-val">${(data.processing_time_ms || 0).toFixed(1)} ms</td>
    </tr>
    <tr>
      <td class="meta-label">Clinical Indication</td>
      <td class="meta-val" colspan="3">${escapeHtml(patient.symptoms || 'Not provided')}${patient.clinical_history ? ` • Prior History: ${escapeHtml(patient.clinical_history)}` : ''}</td>
    </tr>
  </table>

  <div class="kpi-strip">
    <div class="kpi-pill"><span>Detected Findings</span><strong>${data.findings.length} Localized</strong></div>
    <div class="kpi-pill"><span>Excluded Negatives</span><strong>${data.ruled_out_negatives.length} Assessed</strong></div>
    <div class="kpi-pill"><span>High Confidence (≥80%)</span><strong>${unc?.high_confidence_count ?? data.findings.filter((f) => f.confidence >= 0.8).length} Findings</strong></div>
    <div class="kpi-pill"><span>Abstained (&lt;50% Gate)</span><strong>${unc?.abstention_count ?? (data.abstained_findings?.length || 0)} Withheld</strong></div>
  </div>

  <h2>1. Structured Radiology Report</h2>
  <div style="font-size: 8.6pt; color: #292524; background: #fafaf9; border: 1px solid #d6d3d1; border-radius: 6px; padding: 7px 10px; margin-bottom: 9px;">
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
      <div class="scan-cap">BiomedCLIP Attention Salience Heatmap</div>
    </div>` : ''}
  </div>` : ''}

  <h3>Anatomical Compartment Findings</h3>
  ${formatFindingsHtml(report.findings)}

  <h3>Diagnostic Impression &amp; Clinical Correlation</h3>
  <div class="impression-box">${escapeHtml(report.impression)}</div>

  <h2>2. Clinical Decision Support &amp; Diagnostic Workup</h2>
  <div style="font-size: 8.6pt; background: #fffbeb; border: 1px solid #fde68a; border-radius: 6px; padding: 6px 10px; margin-bottom: 8px;">
    <strong>Urgency Stratification:</strong> ${escapeHtml(cds.urgency_stratification)}
  </div>
  <table class="data-table">
    <thead>
      <tr>
        <th style="width: 32%;">Differential Diagnosis</th>
        <th style="width: 12%;">Likelihood</th>
        <th>Clinical &amp; Radiologic Evidence</th>
      </tr>
    </thead>
    <tbody>
      ${cds.differentials.map((d) => `
        <tr>
          <td><strong>${escapeHtml(d.diagnosis)}</strong></td>
          <td>${Math.round(d.probability * 100)}%</td>
          <td style="color: #44403c;">${escapeHtml(d.evidence)}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <div class="two-col">
    <div class="col-box">
      <h4>Recommended Confirmatory Workup</h4>
      <ul>
        ${cds.suggested_confirmatory_tests.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}
      </ul>
    </div>
    <div class="col-box">
      <h4>Clinician Treatment Considerations</h4>
      <ul>
        ${cds.treatment_considerations_draft.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}
      </ul>
    </div>
  </div>

  ${guidance ? `
  <h2>3. Physician-Reviewable Prescription Regimen (Rx) &amp; Medication Purpose</h2>
  <table class="data-table">
    <thead>
      <tr>
        <th style="width: 22%;">Medication &amp; Class</th>
        <th style="width: 16%;">Dosage &amp; Schedule</th>
        <th style="width: 34%;">Used For (Clinical Purpose)</th>
        <th style="width: 28%;">How to Take &amp; Precautions</th>
      </tr>
    </thead>
    <tbody>
      ${guidance.prescriptions_draft.map((rx, idx) => `
        <tr>
          <td>
            <strong>Rx #${idx + 1}: ${escapeHtml(rx.medication_name)}</strong>
            ${rx.therapeutic_class ? `<div style="font-size: 7.8pt; color: #57534e; margin-top: 2px;">${escapeHtml(rx.therapeutic_class)}</div>` : ''}
          </td>
          <td>
            <div><strong>${escapeHtml(rx.dosage)}</strong> (${escapeHtml(rx.route)})</div>
            <div style="font-size: 8pt; color: #44403c; margin-top: 2px;">${escapeHtml(rx.frequency)}</div>
            <div style="font-size: 8pt; color: #047857; font-weight: 600; margin-top: 2px;">Duration: ${escapeHtml(rx.duration)}</div>
          </td>
          <td>
            <span class="used-for-badge">Used For</span>
            <div style="color: #1c1917;">${escapeHtml(rx.used_for || rx.instructions)}</div>
          </td>
          <td>
            <div style="color: #292524;">${escapeHtml(rx.instructions)}</div>
            ${rx.precaution ? `<div class="rx-precaution"><strong>Precaution:</strong> ${escapeHtml(rx.precaution)}</div>` : ''}
          </td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <h2>4. Critical Avoidance &amp; Supportive Lifestyle Guidance</h2>
  <div class="avoid-box">
    <strong style="font-size: 8.6pt; color: #991b1b; display: block; margin-bottom: 4px;">What Patient Must Strictly Avoid:</strong>
    ${guidance.things_to_avoid.map((item) => `<div class="avoid-item">• ${escapeHtml(item)}</div>`).join('')}
  </div>
  ${guidance.lifestyle_and_diet_recommendations?.length ? `
  <div class="lifestyle-box">
    <strong style="font-size: 8.6pt; color: #166534; display: block; margin-bottom: 4px;">Supportive Lifestyle, Diet &amp; Recovery Habits:</strong>
    ${guidance.lifestyle_and_diet_recommendations.map((item) => `<div class="lifestyle-item">• ${escapeHtml(item)}</div>`).join('')}
  </div>` : ''}

  <h2>5. Phased Sequential Recovery &amp; Monitoring Plan</h2>
  <div>
    ${guidance.sequential_care_plan.map((step) => `
      <div class="phase-card">
        <div class="phase-title">Phase ${step.step_number}: ${escapeHtml(step.phase)} <span class="phase-time">(${escapeHtml(step.timeframe)})</span></div>
        ${step.actions.map((act) => `<div class="phase-action">• ${escapeHtml(act)}</div>`).join('')}
      </div>
    `).join('')}
  </div>

  <h2>6. Emergency Warning Signs (Seek Immediate ER Care)</h2>
  <div class="red-flag-box">
    ${guidance.red_flag_warning_symptoms.map((rf) => `<div class="red-flag-item">• ${escapeHtml(rf)}</div>`).join('')}
  </div>
  ` : ''}

  ${data.evidence_chain?.length ? `
  <h2>7. 8-Stage Traceable AI Audit Trail</h2>
  <table class="data-table">
    <thead>
      <tr>
        <th style="width: 8%;">Stage</th>
        <th style="width: 28%;">Pipeline Component</th>
        <th>Audit Execution Summary</th>
      </tr>
    </thead>
    <tbody>
      ${data.evidence_chain.map((step) => `
        <tr>
          <td style="font-weight: 700;">#${step.step}</td>
          <td><strong>${escapeHtml(step.stage)}</strong></td>
          <td style="color: #44403c; font-size: 8.2pt;">${escapeHtml(step.description)}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>` : ''}

  <div class="sign-off">
    <div style="max-width: 58%;">
      <div><strong>Clinical Guidelines Cited:</strong> ${escapeHtml(cds.guidelines_referenced.slice(0, 3).join('; '))}</div>
      <div style="margin-top: 4px;">${signer ? `Digitally Verified by: <strong style="color:#047857;">${escapeHtml(signer)}</strong>` : 'Status: <strong>Pending Attending Physician Verification</strong>'}</div>
    </div>
    <div>
      <div class="sign-line">${signer ? `${escapeHtml(signer)} (Verified Digital Sign-Off)` : 'Attending Radiologist Signature &amp; Stamp'}</div>
    </div>
  </div>

  <div class="footer-disclaimer">
    <strong>Mandatory Clinical Disclaimer:</strong> ${escapeHtml(report.disclaimer)}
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
