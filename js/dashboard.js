/**
 * dashboard.js — Dashboard screen
 */
import { requireAuth } from './auth.js';
import { getPatients, getRecords } from './api.js';
import { formatDate, timeAgo, riskColor, riskBgColor, navigate } from './utils.js';

const session = requireAuth();
if (!session) throw new Error('Not authenticated');

document.getElementById('user-name').textContent = session.name;
document.getElementById('settings-btn').addEventListener('click', () => navigate('settings.html'));

document.getElementById('qa-new-patient').addEventListener('click', () => navigate('register-patient.html'));
document.getElementById('qa-analyze').addEventListener('click', () => navigate('patients.html'));
document.getElementById('qa-history').addEventListener('click', () => navigate('patient-history.html'));

async function loadDashboard() {
  const [pRes, rRes] = await Promise.all([
    getPatients(session.id),
    getRecords(session.id),
  ]);

  const patients = (pRes.success && pRes.patients) ? pRes.patients : [];
  const records  = (rRes.success && rRes.records)  ? rRes.records.filter(r => r && r.report) : [];

  // Stats
  const today     = new Date().toDateString();
  const todayRecs = records.filter(r => new Date(r.createdAt || r.report?.generatedAt || 0).toDateString() === today);
  const highRisk  = records.filter(r => ['High','Critical'].includes(r.report?.overallRiskCategory));

  document.getElementById('stat-patients').textContent  = patients.length;
  document.getElementById('stat-today').textContent     = todayRecs.length;
  document.getElementById('stat-highrisk').textContent  = highRisk.length;
  document.getElementById('stat-pending').textContent   = patients.filter(p => (parseInt(p.report_count, 10) || 0) === 0).length;

  // Recent Patients (max 5)
  const patientEl = document.getElementById('recent-patients');
  if (patients.length === 0) {
    patientEl.innerHTML = `<div class="empty-state"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" class="empty-state-icon"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg><div class="empty-state-title">No patients yet</div><div class="empty-state-text">Register a patient to begin analysis</div></div>`;
  } else {
    patientEl.innerHTML = patients.slice(0, 5).map(p => {
      const initials = (p.patient_name || '?').split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
      return `<div class="patient-card card-clickable" onclick="location.href='patient-history.html?patientId=${p.id}'">
        <div class="patient-avatar">${initials}</div>
        <div class="patient-info">
          <div class="patient-name">${p.patient_name}</div>
          <div class="patient-meta">${p.gender||'—'} · ${p.age ? p.age+'yr' : '—'} · Last: ${formatDate(p.last_visit||p.created_at)}</div>
        </div>
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" style="width:18px;height:18px;color:var(--text-muted);flex-shrink:0;"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
      </div>`;
    }).join('');
  }

  // Recent Analyses (max 5)
  const analysesEl = document.getElementById('recent-analyses');
  if (records.length === 0) {
    analysesEl.innerHTML = `<div class="empty-state"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" class="empty-state-icon"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg><div class="empty-state-title">No analyses yet</div><div class="empty-state-text">Upload reports to generate a risk analysis</div></div>`;
  } else {
    analysesEl.innerHTML = records.slice(0, 5).map(r => {
      const cat   = r.report?.overallRiskCategory || 'Low';
      const score = r.report?.overallRiskScore ?? '—';
      const name  = r.patient?.patientName || r.patient?.patient_name || 'Unknown';
      const when  = timeAgo(r.createdAt || r.report?.generatedAt);
      return `<div class="card card-clickable mb-3" onclick="location.href='clinical-report.html?recordId=${r.id}'">
        <div class="flex items-center gap-3">
          <div style="width:44px;height:44px;border-radius:12px;background:${riskBgColor(cat)};display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            <span style="font-size:18px;font-weight:800;color:${riskColor(cat)};">${score}</span>
          </div>
          <div style="flex:1;min-width:0;">
            <div style="font-weight:600;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${name}</div>
            <div style="font-size:12px;color:var(--text-secondary);margin-top:2px;">${when}</div>
          </div>
          <span class="risk-badge ${cat}">${cat}</span>
        </div>
      </div>`;
    }).join('');
  }
}

loadDashboard();
