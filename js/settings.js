/**
 * settings.js — Settings Screen
 * Clinician-focused account preferences, professional profile details, and guidelines references.
 */
import { requireAuth, clearSession } from './auth.js';
import { showToast, navigate } from './utils.js';

const session = requireAuth();
if (!session) throw new Error();

// ── Prefill Profile Header ───────────────────────────────────────────────
const initials = (session.name || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
document.getElementById('profile-avatar').textContent = initials;
document.getElementById('profile-name').textContent = session.name;
document.getElementById('profile-email').textContent = session.email;

// ── Load Professional Profile Details ────────────────────────────────────
const specInput = document.getElementById('doctor-specialization');
const hospInput = document.getElementById('doctor-hospital');
const regInput  = document.getElementById('doctor-regid');

specInput.value = localStorage.getItem('doctor_specialization') || '';
hospInput.value = localStorage.getItem('doctor_hospital') || '';
regInput.value  = localStorage.getItem('doctor_regid') || '';

// Save handler for profile details
document.getElementById('save-profile-btn').addEventListener('click', () => {
  const spec = specInput.value.trim();
  const hosp = hospInput.value.trim();
  const reg  = regInput.value.trim();

  localStorage.setItem('doctor_specialization', spec);
  localStorage.setItem('doctor_hospital', hosp);
  localStorage.setItem('doctor_regid', reg);

  showToast('Professional details updated successfully!', 'success');
});

// ── Load and Save App Preferences ────────────────────────────────────────
const bioToggle = document.getElementById('pref-biometric');
const notifToggle = document.getElementById('pref-notifications');

bioToggle.checked = localStorage.getItem('pref_biometric') !== 'false';
notifToggle.checked = localStorage.getItem('pref_notifications') !== 'false';

bioToggle.addEventListener('change', () => {
  localStorage.setItem('pref_biometric', bioToggle.checked);
  showToast(bioToggle.checked ? 'Biometric sync enabled' : 'Biometric sync disabled', 'info');
});

notifToggle.addEventListener('change', () => {
  localStorage.setItem('pref_notifications', notifToggle.checked);
  showToast(notifToggle.checked ? 'Push alerts enabled' : 'Push alerts disabled', 'info');
});

// ── Clinical Guidelines Modal Handlers ──────────────────────────────────
const guidelinesModal = document.getElementById('guidelines-modal');

document.getElementById('view-guidelines-btn').addEventListener('click', () => {
  guidelinesModal.classList.add('active');
});

document.getElementById('guidelines-close').addEventListener('click', () => {
  guidelinesModal.classList.remove('active');
});

// ── Logout Handler ───────────────────────────────────────────────────────
document.getElementById('logout-btn').addEventListener('click', () => {
  clearSession();
  showToast('Successfully logged out.', 'info');
  setTimeout(() => navigate('login.html'), 500);
});
