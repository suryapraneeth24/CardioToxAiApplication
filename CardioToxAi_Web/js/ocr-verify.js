/**
 * ocr-verify.js — OCR Verification Screen
 * Shows extracted values, allows editing, validates 6 required fields.
 */
import { requireAuth } from './auth.js';
import { navigate, getParam } from './utils.js';

requireAuth();

const patientId = getParam('patientId') || sessionStorage.getItem('ctai_patient_id');
const extracted = JSON.parse(sessionStorage.getItem('ctai_extracted') || '{}');

// Map extracted values → form fields
const FIELDS = {
  heartRate:    'f-heartRate',
  qtc:          'f-qtc',
  qtInterval:   'f-qtInterval',
  prInterval:   'f-prInterval',
  qrsDuration:  'f-qrsDuration',
  rhythm:       'f-rhythm',
  bloodArsenic: 'f-bloodArsenic',
  urineArsenic: 'f-urineArsenic',
  troponinI:    'f-troponinI',
  ckMb:         'f-ckMb',
  bnp:          'f-bnp',
  troponinT:    'f-troponinT',
  lvef:         'f-lvef',
  wallMotion:   'f-wallMotion',
  valveStatus:  'f-valveStatus',
};

// Pre-fill form
for (const [key, elId] of Object.entries(FIELDS)) {
  const el = document.getElementById(elId);
  if (!el) continue;
  const val = extracted[key];
  if (val != null) el.value = val;
}

// Show Bazett banner if QTc was computed
if (extracted._qtcComputed) {
  const hr  = extracted.heartRate?.toFixed(0) || '?';
  const qt  = extracted.qtInterval?.toFixed(0) || '?';
  const qtc = extracted.qtc?.toFixed(1) || '?';
  document.getElementById('bazett-banner').classList.remove('hidden');
  document.getElementById('bazett-text').textContent = `QTc auto-computed via Bazett's formula: QTc = QT / √RR = ${qtc} ms (from QT=${qt}ms, HR=${hr}bpm)`;
  document.getElementById('qtc-badge').classList.remove('hidden');
}

// Required fields for enabling Run Analysis
const REQUIRED = ['f-heartRate', 'f-qtc', 'f-bloodArsenic', 'f-troponinI', 'f-ckMb', 'f-lvef'];

function validateAll() {
  const missing = REQUIRED.filter(id => {
    const el = document.getElementById(id);
    return !el || el.value.trim() === '';
  }).map(id => {
    const labels = {
      'f-heartRate':    'Heart Rate',
      'f-qtc':          'QTc',
      'f-bloodArsenic': 'Blood Arsenic',
      'f-troponinI':    'Troponin I',
      'f-ckMb':         'CK-MB',
      'f-lvef':         'LVEF',
    };
    return labels[id];
  });

  const btn = document.getElementById('run-analysis-btn');
  const banner = document.getElementById('missing-banner');
  const bannerText = document.getElementById('missing-text');

  if (missing.length > 0) {
    btn.disabled = true;
    banner.classList.remove('hidden');
    bannerText.textContent = `Missing required values: ${missing.join(', ')}. Please fill them to run analysis.`;
  } else {
    btn.disabled = false;
    banner.classList.add('hidden');
  }
}

// Watch all required fields
REQUIRED.forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('input', validateAll);
});
validateAll();

// Run Analysis — save verified values and navigate to AI prediction
document.getElementById('run-analysis-btn').addEventListener('click', () => {
  const values = {};
  for (const [key, elId] of Object.entries(FIELDS)) {
    const el = document.getElementById(elId);
    if (!el) continue;
    const v = el.value.trim();
    if (v === '') { values[key] = null; continue; }
    values[key] = isNaN(parseFloat(v)) ? v : parseFloat(v);
  }

  sessionStorage.setItem('ctai_verified', JSON.stringify(values));
  sessionStorage.setItem('ctai_patient_id', patientId);
  navigate(`ai-prediction.html?patientId=${patientId}`);
});
