/**
 * patients.js — Patient list screen
 */
import { requireAuth } from './auth.js';
import { getPatients, deletePatient } from './api.js';
import { formatDate, riskColor, riskBgColor, showToast, navigate, debounce } from './utils.js';

const session = requireAuth();
if (!session) throw new Error();

let allPatients = [];
let deleteTarget = null;

const listEl   = document.getElementById('patient-list');
const countEl  = document.getElementById('patient-count');
const searchEl = document.getElementById('search-input');
const modal    = document.getElementById('delete-modal');

async function loadPatients() {
  const r = await getPatients(session.id);
  allPatients = (r.success && r.patients) ? r.patients : [];
  countEl.textContent = `${allPatients.length} patient${allPatients.length !== 1 ? 's' : ''}`;
  renderList(allPatients);
}

function renderList(patients) {
  if (patients.length === 0) {
    listEl.innerHTML = `<div class="empty-state">
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" class="empty-state-icon"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
      <div class="empty-state-title">No patients found</div>
      <div class="empty-state-text">Tap + to register a new patient</div>
    </div>`;
    return;
  }
  listEl.innerHTML = patients.map(p => {
    const initials = (p.patient_name || '?').split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
    return `<div class="card" style="margin: 12px 16px;">
      <div class="flex items-center gap-3">
        <div class="patient-avatar">${initials}</div>
        <div style="flex:1;min-width:0;">
          <div style="font-weight:600;font-size:15px;">${p.patient_name}</div>
          <div style="font-size:12px;color:var(--text-secondary);margin-top:2px;">
            ${p.gender||'—'} · ${p.age ? p.age+'yr' : '—'} · Code: ${p.patient_code||'N/A'}
          </div>
          <div style="font-size:11px;color:var(--text-muted);margin-top:1px;">
            ${p.report_count||0} report(s) · Last: ${formatDate(p.last_visit||p.created_at)}
          </div>
          <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" onclick="location.href='upload-reports.html?patientId=${p.id}'">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" style="width:14px;height:14px;"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/></svg>
              Analyze
            </button>
            <button class="btn btn-secondary btn-sm" onclick="location.href='patient-history.html?patientId=${p.id}'">History</button>
            <button class="btn btn-secondary btn-sm" onclick="location.href='register-patient.html?patientId=${p.id}'">Edit</button>
            <button class="btn btn-danger btn-sm" data-id="${p.id}" data-name="${p.patient_name}">Delete</button>
          </div>
        </div>
      </div>
    </div>`;
  }).join('');

  // Attach delete handlers
  listEl.querySelectorAll('[data-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      deleteTarget = btn.dataset.id;
      document.getElementById('delete-patient-name').textContent = btn.dataset.name;
      modal.classList.add('active');
    });
  });
}

searchEl.addEventListener('input', debounce(() => {
  const q = searchEl.value.toLowerCase();
  renderList(allPatients.filter(p => (p.patient_name || '').toLowerCase().includes(q)));
}, 250));

// Modal
document.getElementById('delete-cancel').addEventListener('click', () => modal.classList.remove('active'));
modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('active'); });

document.getElementById('delete-confirm').addEventListener('click', async () => {
  if (!deleteTarget) return;
  modal.classList.remove('active');
  const r = await deletePatient(deleteTarget, session.id);
  if (r.success) { showToast('Patient deleted.', 'success'); await loadPatients(); }
  else showToast(r.message || 'Delete failed.', 'error');
  deleteTarget = null;
});

loadPatients();
