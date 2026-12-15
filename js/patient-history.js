/**
 * patient-history.js — Patient History & Timeline Screen
 * Handles selecting patients, rendering patient details, and showing a chronological timeline of reports.
 */
import { requireAuth } from './auth.js';
import { getPatients, getRecords } from './api.js';
import { formatDate, formatDateTime, riskColor, riskBgColor, getParam, navigate, debounce } from './utils.js';

const session = requireAuth();
if (!session) throw new Error();

const patientId = getParam('patientId');
const contentEl = document.getElementById('history-content');
const titleEl   = document.getElementById('history-title');
const subtitleEl= document.getElementById('history-subtitle');
const backBtn   = document.getElementById('history-back-btn');

async function renderScreen() {
  if (patientId) {
    // ── Timeline View for a Specific Patient ─────────────────────────────
    titleEl.textContent = 'Patient Profile';
    subtitleEl.textContent = 'Clinical history and timeline';
    backBtn.href = 'patient-history.html'; // back to selector

    contentEl.innerHTML = `<div class="empty-state"><div class="spinner" style="margin:0 auto 12px;"></div><span style="color:var(--text-muted);">Loading profile…</span></div>`;

    const [pRes, rRes] = await Promise.all([
      getPatients(session.id),
      getRecords(session.id)
    ]);

    const patient = (pRes.success && pRes.patients) ? pRes.patients.find(x => x.id === patientId) : null;
    const records = (rRes.success && rRes.records) ? rRes.records.filter(r => r && r.patient && r.patient.id === patientId && r.report) : [];

    if (!patient) {
      contentEl.innerHTML = `<div class="empty-state"><div class="empty-state-title">Patient not found</div><a href="patient-history.html" class="btn btn-primary mt-3">Back to Patients</a></div>`;
      return;
    }

    const initials = (patient.patient_name || '?').split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();

    // Widescreen report column wrappers
    let cardHtml = `<div class="report-columns" style="margin: 0 20px;">`;
    
    // Left side: Patient profile details card
    cardHtml += `
      <div>
        <div class="patient-header-card" style="margin: 0 0 20px 0;">
          <div class="flex items-center gap-4" style="position:relative;z-index:1;">
            <div class="patient-avatar" style="background:white;color:var(--primary);">${initials}</div>
            <div style="flex:1;">
              <div style="font-size:20px;font-weight:800;">${patient.patient_name}</div>
              <div style="font-size:13px;opacity:0.85;margin-top:2px;">
                Code: ${patient.patient_code || 'N/A'} · Age ${patient.age || '—'} · ${patient.gender || '—'}
              </div>
              <div style="font-size:12px;opacity:0.75;margin-top:4px;">
                Occupation: ${patient.occupation || '—'}
              </div>
            </div>
            <button class="btn btn-secondary btn-sm" id="edit-profile-btn" style="background:rgba(255,255,255,0.2);color:white;border:none;">Edit</button>
          </div>
        </div>
        
        <!-- Lifestyle & Comorbidities card for profile -->
        <div class="card" style="padding:16px; margin-bottom:20px;">
          <div class="chart-title">Clinical Profile Summary</div>
          <div class="demo-grid" style="margin-bottom:0; grid-template-columns: 1fr; gap:4px;">
            <div class="demo-item"><span class="demo-label">Smoking Status:</span><span class="demo-value">${patient.smoking_status || 'Never'}</span></div>
            <div class="demo-item"><span class="demo-label">Alcohol Status:</span><span class="demo-value">${patient.alcohol_status || 'None'}</span></div>
            <div class="demo-item"><span class="demo-label">Diabetes:</span><span class="demo-value">${parseInt(patient.diabetes) === 1 ? 'Yes' : 'No'}</span></div>
            <div class="demo-item"><span class="demo-label">Hypertension:</span><span class="demo-value">${parseInt(patient.hypertension) === 1 ? 'Yes' : 'No'}</span></div>
            <div class="demo-item"><span class="demo-label">Exposure Duration:</span><span class="demo-value">${patient.exposure_duration_years || 0} Years</span></div>
          </div>
          ${patient.symptoms ? `<div style="font-size:11px;font-weight:700;color:var(--text-muted);margin-top:12px;text-transform:uppercase;letter-spacing:0.03em;">Symptoms:</div><div style="font-size:13px;color:var(--text-primary);margin-top:4px;">${patient.symptoms}</div>` : ''}
          ${patient.notes ? `<div style="font-size:11px;font-weight:700;color:var(--text-muted);margin-top:12px;text-transform:uppercase;letter-spacing:0.03em;">Clinical Notes:</div><div style="font-size:13px;color:var(--text-primary);margin-top:4px;font-style:italic;">${patient.notes}</div>` : ''}
        </div>
      </div>
    `;

    // Right side: Timeline
    cardHtml += `<div>`;
    if (records.length === 0) {
      cardHtml += `
        <div class="empty-state">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" class="empty-state-icon"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
          <div class="empty-state-title">No risk reports found</div>
          <div class="empty-state-text">Begin a new organ risk analysis for this patient</div>
          <a href="upload-reports.html?patientId=${patient.id}" class="btn btn-primary mt-4">Run Risk Analysis</a>
        </div>
      `;
    } else {
      cardHtml += `
        <div class="section-header" style="padding-top:0;"><span class="section-title">Clinical History Timeline</span></div>
        <div class="history-timeline" style="margin-left: 18px; padding-bottom: 8px;">
      `;

      records.forEach(r => {
        const cat   = r.report.overallRiskCategory || 'Low';
        const score = r.report.overallRiskScore ?? 0;
        const color = riskColor(cat);

        cardHtml += `
          <div class="timeline-item">
            <div class="timeline-dot" style="background:${color};"></div>
            <div class="timeline-content" onclick="location.href='clinical-report.html?recordId=${r.id}'">
              <div class="timeline-date">${formatDateTime(r.createdAt || r.report.generatedAt)}</div>
              <div class="flex justify-between items-center">
                <div>
                  <div style="font-weight:700;font-size:16px;color:${color};">${score} — ${cat}</div>
                  <div style="font-size:12px;color:var(--text-secondary);margin-top:4px;">
                    Arsenic: ${r.report.sectionScores?.arsenicExposure?.score || 0} · ECG: ${r.report.sectionScores?.cardiacElectrical?.score || 0} · Biomarkers: ${r.report.sectionScores?.cardiacBiomarkers?.score || 0} · Echo: ${r.report.sectionScores?.structuralCardiac?.score || 0}
                  </div>
                </div>
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" style="width:18px;height:18px;color:var(--text-muted);"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
              </div>
            </div>
          </div>
        `;
      });

      cardHtml += `</div>`;
      cardHtml += `
        <div style="padding: 16px 0 48px;">
          <a href="upload-reports.html?patientId=${patient.id}" class="btn btn-primary btn-block btn-lg">Run New Analysis</a>
        </div>
      `;
    }
    cardHtml += `</div></div>`; // Close columns wrappers

    contentEl.innerHTML = cardHtml;

    // Attach edit button click
    const editBtn = document.getElementById('edit-profile-btn');
    if (editBtn) {
      editBtn.addEventListener('click', () => navigate(`register-patient.html?patientId=${patient.id}`));
    }

  } else {
    // ── Patient Selector View ────────────────────────────────────────────
    titleEl.textContent = 'Clinical History';
    subtitleEl.textContent = 'Select a patient to view timeline';
    backBtn.href = 'dashboard.html';

    contentEl.innerHTML = `
      <div class="selector-container">
        <div class="selector-input-wrapper">
          <svg class="search-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
          <input id="history-search" class="search-input" type="search" placeholder="Search patients by name…">
        </div>
        <div id="selector-list">
          <div class="empty-state"><div class="spinner" style="margin:0 auto 12px;"></div><span style="color:var(--text-muted);">Loading patients…</span></div>
        </div>
      </div>
    `;

    const searchInput = document.getElementById('history-search');
    const selectorList = document.getElementById('selector-list');

    const pRes = await getPatients(session.id);
    const patients = (pRes.success && pRes.patients) ? pRes.patients : [];

    function renderSelectorList(list) {
      if (list.length === 0) {
        selectorList.innerHTML = `
          <div class="empty-state">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" class="empty-state-icon"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
            <div class="empty-state-title">No patients found</div>
            <div class="empty-state-text">Create a patient profile to view history</div>
          </div>
        `;
        return;
      }

      selectorList.innerHTML = list.map(p => {
        const initials = (p.patient_name || '?').split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
        return `
          <div class="patient-card card-clickable" onclick="location.href='patient-history.html?patientId=${p.id}'" style="border-radius:var(--radius); border: 1px solid var(--card-border); margin-bottom:12px; box-shadow:var(--shadow-card);">
            <div class="patient-avatar">${initials}</div>
            <div class="patient-info">
              <div class="patient-name">${p.patient_name}</div>
              <div class="patient-meta">${p.gender || '—'} · ${p.age ? p.age+'yr' : '—'}</div>
              <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">
                ${p.report_count || 0} report(s) · Last: ${formatDate(p.last_visit || p.created_at)}
              </div>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" style="width:18px;height:18px;color:var(--text-muted);flex-shrink:0;"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
          </div>
        `;
      }).join('');
    }

    renderSelectorList(patients);

    searchInput.addEventListener('input', debounce(() => {
      const q = searchInput.value.toLowerCase();
      renderSelectorList(patients.filter(p => (p.patient_name || '').toLowerCase().includes(q)));
    }, 250));
  }
}

renderScreen();
