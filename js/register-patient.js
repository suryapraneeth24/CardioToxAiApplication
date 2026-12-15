/**
 * register-patient.js — Register / Edit patient form
 */
import { requireAuth } from './auth.js';
import { savePatient, getPatients } from './api.js';
import { prefixedId, showToast, navigate, getParam } from './utils.js';

const session   = requireAuth();
if (!session) throw new Error();

const patientId = getParam('patientId');
const isEdit    = !!patientId;

if (isEdit) {
  document.getElementById('page-title').textContent = 'Edit Patient';
  document.getElementById('page-sub').textContent   = 'Update demographic information';
  document.getElementById('save-btn').innerHTML     = `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg> Update Patient`;
}

// Symptom chips
const SYMPTOMS = ['Fatigue', 'Chest pain', 'Palpitations', 'Dyspnoea', 'Nausea', 'Dizziness', 'Oedema', 'Syncope'];
const selected = new Set();
const grid = document.getElementById('symptoms-grid');
grid.innerHTML = SYMPTOMS.map(s => `<div class="chip" data-symptom="${s}">${s}</div>`).join('');
grid.querySelectorAll('.chip').forEach(chip => {
  chip.addEventListener('click', () => {
    const s = chip.dataset.symptom;
    if (selected.has(s)) { selected.delete(s); chip.classList.remove('selected'); }
    else { selected.add(s); chip.classList.add('selected'); }
  });
});

// Slider
const slider = document.getElementById('exposure-slider');
const sliderVal = document.getElementById('exposure-value');
slider.addEventListener('input', () => {
  sliderVal.textContent = slider.value;
  slider.style.setProperty('--value', `${(slider.value / 30) * 100}%`);
});
slider.dispatchEvent(new Event('input')); // init

// Pre-fill if editing
async function prefillForm() {
  if (!isEdit) return;
  const r = await getPatients(session.id);
  if (!r.success) return;
  const p = (r.patients || []).find(x => x.id === patientId);
  if (!p) return;

  document.getElementById('patient-name').value       = p.patient_name || '';
  document.getElementById('patient-code').value       = p.patient_code || '';
  document.getElementById('patient-age').value        = p.age || '';
  document.getElementById('patient-gender').value     = p.gender || '';
  document.getElementById('patient-occupation').value = p.occupation || '';
  document.getElementById('smoking').value            = p.smoking_status || 'Never';
  document.getElementById('alcohol').value            = p.alcohol_status || 'None';
  document.getElementById('diabetes').checked         = !!parseInt(p.diabetes);
  document.getElementById('hypertension').checked     = !!parseInt(p.hypertension);
  document.getElementById('notes').value              = p.notes || '';
  slider.value = p.exposure_duration_years || 5;
  slider.dispatchEvent(new Event('input'));

  // Symptoms
  if (p.symptoms) {
    p.symptoms.split(',').map(s => s.trim()).filter(Boolean).forEach(s => {
      selected.add(s);
      const chip = grid.querySelector(`[data-symptom="${s}"]`);
      if (chip) chip.classList.add('selected');
    });
  }
}
prefillForm();

// Error helpers
const errBanner = document.getElementById('error-banner');
const errText   = document.getElementById('error-text');
function showError(msg) { errText.textContent = msg; errBanner.classList.remove('hidden'); errBanner.scrollIntoView({ behavior:'smooth' }); }
function hideError()    { errBanner.classList.add('hidden'); }

// Save
document.getElementById('save-btn').addEventListener('click', async () => {
  hideError();
  const name   = document.getElementById('patient-name').value.trim();
  const age    = document.getElementById('patient-age').value.trim();
  const gender = document.getElementById('patient-gender').value;

  if (!name)   { showError('Patient name is required.'); return; }
  if (!age)    { showError('Age is required.'); return; }
  if (!gender) { showError('Gender is required.'); return; }

  const btn = document.getElementById('save-btn');
  btn.disabled = true;
  btn.innerHTML = '<div class="spinner spinner-sm" style="border-top-color:white;"></div> Saving…';

  const patient = {
    id:                     isEdit ? patientId : prefixedId('pat_'),
    doctor_id:              session.id,
    patient_name:           name,
    patient_code:           document.getElementById('patient-code').value.trim(),
    age:                    parseInt(age),
    gender,
    occupation:             document.getElementById('patient-occupation').value.trim(),
    smoking_status:         document.getElementById('smoking').value,
    alcohol_status:         document.getElementById('alcohol').value,
    diabetes:               document.getElementById('diabetes').checked ? 1 : 0,
    hypertension:           document.getElementById('hypertension').checked ? 1 : 0,
    exposure_duration_years: parseFloat(slider.value),
    symptoms:               [...selected].join(', '),
    notes:                  document.getElementById('notes').value.trim(),
  };

  const r = await savePatient(patient);
  if (r.success) {
    showToast(isEdit ? 'Patient updated!' : 'Patient registered!', 'success');
    const target = isEdit
      ? `patient-history.html?patientId=${patient.id}`
      : `upload-reports.html?patientId=${patient.id}`;
    setTimeout(() => navigate(target), 500);
  } else {
    showError(r.message || 'Save failed. Please try again.');
    btn.disabled = false;
    btn.innerHTML = isEdit
      ? `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg> Update Patient`
      : `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"/></svg> Save & Continue to Upload`;
  }
});
