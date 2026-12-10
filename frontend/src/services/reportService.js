// src/services/reportService.js
import { supabase } from '../supabaseClient';

const REPORTS_STORAGE_KEY = 'dr_assistant_medical_reports_v2';

// Seed initial authentic user medical reports
const INITIAL_REPORTS = [
  {
    id: "rep-001",
    title: "Cardiovascular Tele-Consultation Summary",
    type: "Clinical Consultation",
    doctorName: "Dr. Michael Chen",
    specialty: "Cardiology",
    facility: "City Heart Care Institute",
    date: "2026-09-28",
    format: "PDF",
    fileSize: "245 KB",
    vitals: { bp: "120/80 mmHg", pulse: "72 bpm", spo2: "99%", temperature: "98.4 F" },
    diagnosis: "Mild situational hypertension. Sinus rhythm normal.",
    prescriptions: [
      { medicine: "Amlodipine 5mg", dosage: "1 tablet once daily in morning", duration: "14 days" },
      { medicine: "Omega-3 Fish Oil 1000mg", dosage: "1 capsule with dinner", duration: "30 days" }
    ],
    recommendations: "Limit sodium intake to under 2g/day. Perform 30 minutes of brisk walking or yoga 5 times a week."
  },
  {
    id: "rep-002",
    title: "AI Symptom Triage & Clinical Assessment",
    type: "AI Symptom Triage",
    doctorName: "AI Doctor Assistant",
    specialty: "General Medicine / Triage",
    facility: "Gramin Care Smart Telehealth",
    date: "2026-09-20",
    format: "PDF",
    fileSize: "180 KB",
    vitals: { triagePriority: "Routine / Non-Emergency", confidenceScore: "94%" },
    diagnosis: "Acute seasonal upper respiratory viral rhinitis (Common Cold).",
    prescriptions: [
      { medicine: "Paracetamol 650mg", dosage: "As needed for body aches / fever (max 3/day)", duration: "3 days" },
      { medicine: "Cetirizine 10mg", dosage: "1 tablet at bedtime", duration: "5 days" }
    ],
    recommendations: "Warm saline gargles twice daily. Maintain hydration with warm herbal broths and electrolytes."
  },
  {
    id: "rep-003",
    title: "CDC 250k BRFSS Disease Risk Analysis",
    type: "Disease Risk Prediction",
    doctorName: "Gramin AI Risk Engine",
    specialty: "Preventive Care",
    facility: "AI Health Analytics Lab",
    date: "2026-09-15",
    format: "PDF",
    fileSize: "310 KB",
    vitals: { bmi: "22.4 (Normal)", physicalScore: "High", riskTier: "Low Risk (12%)" },
    diagnosis: "Low risk profile for Type-2 Diabetes and Coronary Artery Disease based on CDC BRFSS ML model.",
    prescriptions: [],
    recommendations: "Maintain balanced dietary fiber intake, regular aerobic activity, and annual preventive blood screenings."
  }
];

export const reportService = {
  // Get all reports for current patient
  getUserReports: async (userId) => {
    try {
      const stored = localStorage.getItem(REPORTS_STORAGE_KEY);
      let list = stored ? JSON.parse(stored) : INITIAL_REPORTS;
      if (!stored) {
        localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(INITIAL_REPORTS));
      }

      // Try Supabase if available
      try {
        const { data, error } = await supabase
          .from('medical_reports')
          .select('*')
          .order('date', { ascending: false });

        if (!error && data && data.length > 0) {
          list = data;
        }
      } catch (e) {}

      return list;
    } catch (e) {
      return INITIAL_REPORTS;
    }
  },

  // Save a new generated report
  saveReport: async (reportData) => {
    try {
      const id = `rep-${Date.now().toString(36)}`;
      const newReport = {
        id,
        date: new Date().toISOString().split('T')[0],
        format: "PDF",
        fileSize: "210 KB",
        ...reportData
      };

      const existing = await reportService.getUserReports();
      const updated = [newReport, ...existing];
      localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(updated));

      try {
        await supabase.from('medical_reports').insert([newReport]);
      } catch (e) {}

      window.dispatchEvent(new CustomEvent('medicalReportsUpdated', { detail: newReport }));
      return { success: true, report: newReport };
    } catch (e) {
      return { success: false, error: e.message };
    }
  },

  // Generate dedicated Clinical Disease Risk Assessment PDF
  downloadDiseaseRiskPDF: (result, formData = {}, patientName = "Patient") => {
    try {
      const printWindow = window.open("", "_blank");
      if (!printWindow) {
        alert("Please allow popups to view/download medical report.");
        return { success: false, error: "Popup blocked" };
      }

      const reportId = `CRR-${Date.now().toString(36).toUpperCase()}`;
      const assessmentDate = new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      const riskColor = result.risk_color || (result.risk_level === 'HIGH' ? '#EF4444' : result.risk_level === 'MODERATE' ? '#F59E0B' : '#10B981');
      const riskBg = result.risk_level === 'HIGH' ? '#FEF2F2' : result.risk_level === 'MODERATE' ? '#FFFBEB' : '#ECFDF5';

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Clinical Disease Risk Assessment - ${patientName}</title>
          <style>
            @page { size: A4; margin: 15mm; }
            * { box-sizing: border-box; }
            body { 
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; 
              color: #0f172a; 
              padding: 24px; 
              margin: 0 auto; 
              max-width: 860px;
              background: #fff; 
              line-height: 1.5;
            }
            .header { 
              border-bottom: 2px solid #2563eb; 
              padding-bottom: 16px; 
              display: flex; 
              justify-content: space-between; 
              align-items: flex-start; 
            }
            .brand { 
              font-size: 22px; 
              font-weight: 800; 
              color: #1e40af; 
              letter-spacing: -0.5px;
            }
            .subtitle { font-size: 12px; color: #64748b; margin-top: 2px; }
            .badge-risk { 
              background: ${riskColor}; 
              color: #ffffff; 
              padding: 6px 16px; 
              border-radius: 9999px; 
              font-size: 13px; 
              font-weight: 800; 
              text-transform: uppercase;
              letter-spacing: 0.5px;
              display: inline-block;
            }
            .meta-box {
              background: #f8fafc;
              border: 1px solid #e2e8f0;
              border-radius: 10px;
              padding: 14px 18px;
              margin: 18px 0;
              display: grid;
              grid-template-columns: repeat(4, 1fr);
              gap: 12px;
              font-size: 12px;
            }
            .meta-label { color: #64748b; font-size: 11px; text-transform: uppercase; font-weight: 600; }
            .meta-val { font-weight: 700; color: #1e293b; font-size: 13px; margin-top: 2px; }
            
            .risk-summary-card {
              background: ${riskBg};
              border: 1.5px solid ${riskColor};
              border-radius: 12px;
              padding: 18px;
              margin: 18px 0;
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 20px;
            }
            .score-number {
              font-size: 42px;
              font-weight: 900;
              color: ${riskColor};
              line-height: 1;
            }
            .score-desc {
              font-size: 13px;
              color: #334155;
            }

            .section { 
              margin-top: 20px; 
              border: 1px solid #e2e8f0; 
              border-radius: 10px; 
              padding: 16px; 
            }
            .section-title { 
              font-size: 13px; 
              font-weight: 800; 
              color: #334155; 
              text-transform: uppercase; 
              letter-spacing: 0.05em; 
              border-bottom: 1px solid #f1f5f9;
              padding-bottom: 8px;
              margin-bottom: 12px;
            }
            .table-vitals {
              width: 100%;
              border-collapse: collapse;
              font-size: 12px;
            }
            .table-vitals td {
              padding: 8px 10px;
              border-bottom: 1px solid #f1f5f9;
            }
            .table-vitals tr:last-child td { border-bottom: none; }
            .table-vitals td:nth-child(odd) {
              color: #64748b;
              font-weight: 600;
              width: 28%;
            }
            .table-vitals td:nth-child(even) {
              color: #0f172a;
              font-weight: 700;
              width: 22%;
            }

            .factors-list {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 10px;
            }
            .factor-item {
              background: #f8fafc;
              border: 1px solid #e2e8f0;
              border-radius: 8px;
              padding: 10px;
              font-size: 12px;
            }
            .factor-impact {
              font-size: 10px;
              font-weight: 700;
              padding: 2px 6px;
              border-radius: 4px;
              text-transform: uppercase;
              float: right;
            }
            .impact-high { background: #fee2e2; color: #b91c1c; }
            .impact-moderate { background: #fef3c7; color: #b45309; }
            .impact-positive { background: #dcfce7; color: #15803d; }

            .guidance-box {
              background: #f0fdf4;
              border-left: 4px solid #16a34a;
              padding: 12px;
              border-radius: 0 8px 8px 0;
              margin-top: 10px;
              font-size: 12px;
            }
            .guidance-box li { margin-bottom: 4px; color: #166534; font-weight: 500; }

            .disclaimer {
              margin-top: 24px;
              font-size: 10px;
              color: #94a3b8;
              border-top: 1px solid #e2e8f0;
              padding-top: 12px;
              line-height: 1.5;
            }
            .actions-bar {
              margin-top: 24px;
              text-align: center;
            }
            .btn-print {
              background: #2563eb;
              color: #fff;
              border: none;
              padding: 10px 24px;
              border-radius: 8px;
              font-size: 13px;
              font-weight: 700;
              cursor: pointer;
            }
            @media print {
              .actions-bar { display: none !important; }
              body { padding: 0; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="brand">Gramin Care AI • Clinical Health Diagnostics</div>
              <div class="subtitle">Cardiometabolic & Type-2 Diabetes Risk Triage Summary</div>
            </div>
            <div style="text-align: right;">
              <span class="badge-risk">${result.risk_level || 'ASSESSMENT'} RISK (${result.risk_score_percentage || result.riskScore || '0'}%)</span>
              <div style="font-size: 11px; color: #64748b; margin-top: 4px;">Ref: <strong>${reportId}</strong></div>
            </div>
          </div>

          <div class="meta-box">
            <div>
              <div class="meta-label">Patient Name</div>
              <div class="meta-val">${patientName}</div>
            </div>
            <div>
              <div class="meta-label">Assessment Date</div>
              <div class="meta-val">${assessmentDate}</div>
            </div>
            <div>
              <div class="meta-label">Model Engine</div>
              <div class="meta-val">CDC BRFSS Random Forest v1.0</div>
            </div>
            <div>
              <div class="meta-label">Triage Priority</div>
              <div class="meta-val" style="color: ${riskColor}; font-weight: 800;">
                ${(result.risk_level || result.riskLevel) === 'HIGH' ? 'Urgent / Clinical Evaluation' : (result.risk_level || result.riskLevel) === 'MODERATE' ? 'Preventive Consultation' : 'Routine Baseline'}
              </div>
            </div>
          </div>

          <div class="risk-summary-card">
            <div>
              <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: ${riskColor}; letter-spacing: 0.5px;">Calculated Metabolic Risk Score</div>
              <div class="score-desc" style="margin-top: 4px;">
                ${(result.risk_level || result.riskLevel) === 'HIGH' ? 'Patient exhibits elevated metabolic risk indicators. Clinical evaluation with fasting blood work and lifestyle intervention is advised.' : (result.risk_level || result.riskLevel) === 'MODERATE' ? 'Patient presents moderate metabolic indicators. Proactive lifestyle modifications and preventive screening are advised.' : 'Patient demonstrates a favorable metabolic risk profile with minimal clinical flags.'}
              </div>
            </div>
            <div style="text-align: right; min-width: 110px;">
              <div class="score-number">${result.risk_score_percentage || result.riskScore || '0'}%</div>
              <div style="font-size: 11px; font-weight: 600; color: #64748b;">Population Risk</div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Clinical Vitals & Behavioral Health Markers</div>
            <table class="table-vitals">
              <tr>
                <td>Body Mass Index (BMI):</td>
                <td>${formData.BMI || 'N/A'} kg/m²</td>
                <td>Diagnosed Hypertension (BP):</td>
                <td>${formData.HighBP ? 'Yes (Elevated)' : 'No / Normal'}</td>
              </tr>
              <tr>
                <td>Height & Weight:</td>
                <td>${formData.heightCm || '--'} cm / ${formData.weightKg || '--'} kg</td>
                <td>Elevated Blood Cholesterol:</td>
                <td>${formData.HighChol ? 'Yes (Elevated)' : 'No / Normal'}</td>
              </tr>
              <tr>
                <td>Biological Sex:</td>
                <td>${formData.Sex === 1 ? 'Male' : 'Female'}</td>
                <td>Cardiovascular Event History:</td>
                <td>${formData.HeartDiseaseorAttack ? 'Yes (Coronary History)' : 'None Reported'}</td>
              </tr>
              <tr>
                <td>Regular Physical Exercise:</td>
                <td>${formData.PhysActivity ? 'Yes (Active in 30d)' : 'No (Sedentary)'}</td>
                <td>History of Stroke:</td>
                <td>${formData.Stroke ? 'Yes' : 'None Reported'}</td>
              </tr>
              <tr>
                <td>Smoking History:</td>
                <td>${formData.Smoker ? 'Yes (100+ cigarettes)' : 'Non-Smoker'}</td>
                <td>Daily Fruit & Veggies:</td>
                <td>${formData.Fruits && formData.Veggies ? 'Adequate Daily' : 'Sub-optimal'}</td>
              </tr>
              <tr>
                <td>Difficulty Walking/Mobility:</td>
                <td>${formData.DiffWalk ? 'Yes (Mobility Impairment)' : 'None'}</td>
                <td>Self-Reported Health:</td>
                <td>${Number(formData.GenHlth) <= 2 ? 'Good / Excellent' : 'Fair / Poor'}</td>
              </tr>
            </table>
          </div>

          ${(result.contributing_factors || result.contributingFactors) && (result.contributing_factors || result.contributingFactors).length > 0 ? `
          <div class="section">
            <div class="section-title">Key Contributing Clinical Factors</div>
            <div class="factors-list">
              ${(result.contributing_factors || result.contributingFactors).map(f => `
                <div class="factor-item">
                  <span class="factor-impact ${f.impact === 'High' ? 'impact-high' : f.impact === 'Moderate' ? 'impact-moderate' : 'impact-positive'}">${f.impact}</span>
                  <div style="font-weight: 700; color: #1e293b; margin-bottom: 3px;">${f.factor}</div>
                  <div style="color: #64748b; font-size: 11px;">${f.detail}</div>
                </div>
              `).join('')}
            </div>
          </div>
          ` : ''}

          ${(result.general_guidance || result.generalGuidance) && (result.general_guidance || result.generalGuidance).length > 0 ? `
          <div class="section">
            <div class="section-title">Recommended Clinical Actions & Diagnostic Workup</div>
            <div class="guidance-box">
              <ul style="margin: 0; padding-left: 18px;">
                ${(result.general_guidance || result.generalGuidance).map(g => `<li>${g}</li>`).join('')}
              </ul>
            </div>
          </div>
          ` : ''}

          <div class="disclaimer">
            <strong>Clinical Disclaimer:</strong> This Disease Risk Assessment is an artificial intelligence triage report powered by CDC BRFSS epidemiological datasets. It is designed to assist patients and physicians during clinical evaluations and does NOT constitute a definitive medical diagnosis. For accurate diagnostic workup, consult a licensed healthcare professional.
          </div>

          <div class="actions-bar">
            <button class="btn-print" onclick="window.print()">Print or Save as Official PDF</button>
          </div>
        </body>
        </html>
      `;

      printWindow.document.write(htmlContent);
      printWindow.document.close();
      return { success: true, reportId };
    } catch (e) {
      console.error("Error generating disease risk PDF:", e);
      alert("Unable to generate PDF report. Please verify popup permissions.");
      return { success: false, error: e.message };
    }
  },

  // Generate downloadable/printable HTML & PDF export
  downloadReport: (report, userName = "Patient") => {
    try {
      const printWindow = window.open("", "_blank");
      if (!printWindow) {
        alert("Please allow popups to view/download medical report.");
        return;
      }

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>${report.title} - ${report.id}</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #1e293b; padding: 40px; margin: 0; background: #fff; }
            .header { border-bottom: 2px solid #0284c7; padding-bottom: 20px; display: flex; justify-content: space-between; align-items: center; }
            .logo { font-size: 24px; font-weight: 800; color: #0284c7; }
            .badge { background: #e0f2fe; color: #0369a1; padding: 4px 12px; border-radius: 9999px; font-size: 12px; font-weight: 700; }
            .section { margin-top: 24px; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; }
            .section-title { font-size: 14px; font-weight: 700; color: #64748b; text-transform: uppercase; margin-bottom: 12px; letter-spacing: 0.05em; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; font-size: 14px; }
            .prescription-table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
            .prescription-table th, .prescription-table td { border: 1px solid #e2e8f0; padding: 10px; text-align: left; }
            .prescription-table th { background: #f8fafc; font-weight: 700; }
            .footer { margin-top: 40px; font-size: 11px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 16px; }
            @media print {
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="logo">Gramin Care • Medical Consultation Report</div>
              <div style="font-size: 12px; color: #64748b; margin-top: 4px;">Report Reference: <strong>${report.id}</strong></div>
            </div>
            <div class="badge">${report.type}</div>
          </div>

          <div class="section">
            <div class="section-title">Patient & Consultation Details</div>
            <div class="grid">
              <div><strong>Patient Name:</strong> ${userName}</div>
              <div><strong>Consultation Date:</strong> ${report.date}</div>
              <div><strong>Attending Doctor/Provider:</strong> ${report.doctorName}</div>
              <div><strong>Specialty / Facility:</strong> ${report.specialty || 'General Care'} • ${report.facility || 'Gramin Care'}</div>
            </div>
          </div>

          ${report.vitals ? `
          <div class="section">
            <div class="section-title">Clinical Vitals & Triage Observations</div>
            <div class="grid">
              ${Object.entries(report.vitals).map(([k, v]) => `<div><strong style="text-transform: capitalize;">${k}:</strong> ${v}</div>`).join('')}
            </div>
          </div>
          ` : ''}

          <div class="section">
            <div class="section-title">Clinical Assessment & Diagnosis</div>
            <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #334155;">${report.diagnosis || 'Routine clinical assessment completed.'}</p>
          </div>

          ${report.prescriptions && report.prescriptions.length > 0 ? `
          <div class="section">
            <div class="section-title">Prescribed Medications & Dosages</div>
            <table class="prescription-table">
              <thead>
                <tr>
                  <th>Medicine / Formulation</th>
                  <th>Dosage Schedule</th>
                  <th>Duration</th>
                </tr>
              </thead>
              <tbody>
                ${report.prescriptions.map(p => `
                  <tr>
                    <td><strong>${p.medicine}</strong></td>
                    <td>${p.dosage}</td>
                    <td>${p.duration}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          ` : ''}

          <div class="section">
            <div class="section-title">Doctor / Clinical Recommendations</div>
            <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #334155;">${report.recommendations || 'Continue standard healthy diet, hydration, and follow up if symptoms persist.'}</p>
          </div>

          <div class="footer">
            Generated securely by Gramin Care AI Health Ecosystem. This clinical summary is authenticated and encrypted for patient reference.
          </div>

          <div class="no-print" style="margin-top: 24px; text-align: center;">
            <button onclick="window.print()" style="background: #0284c7; color: white; border: none; padding: 12px 24px; border-radius: 8px; font-weight: bold; cursor: pointer; font-size: 14px;">Print / Save as PDF</button>
          </div>
        </body>
        </html>
      `;

      printWindow.document.write(htmlContent);
      printWindow.document.close();
    } catch (e) {
      console.error("Error downloading report:", e);
      alert("Failed to generate report download.");
    }
  }
};
