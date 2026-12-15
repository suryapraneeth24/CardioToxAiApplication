/**
 * login.js — Login screen logic
 */
import { login } from './api.js';
import { saveSession } from './auth.js';
import { hashPassword, showToast, navigate, getParam } from './utils.js';

const form     = document.getElementById('login-form');
const emailEl  = document.getElementById('email');
const pwEl     = document.getElementById('password');
const btn      = document.getElementById('login-btn');
const errBanner= document.getElementById('error-banner');
const errText  = document.getElementById('error-text');
const togglePw = document.getElementById('toggle-pw');
const remember = document.getElementById('remember-me');

// Prefill email and show notice if just registered
const prefilledEmail = getParam('email');
if (prefilledEmail) {
  emailEl.value = prefilledEmail;
}
if (getParam('registered') === '1') {
  showToast('Registration complete! Sign in with your new account.', 'success', 4500);
}

// Password toggle
togglePw.addEventListener('click', () => {
  pwEl.type = pwEl.type === 'password' ? 'text' : 'password';
});

function showError(msg) {
  errText.textContent = msg;
  errBanner.classList.remove('hidden');
}
function hideError() { errBanner.classList.add('hidden'); }

form.addEventListener('submit', async e => {
  e.preventDefault();
  hideError();

  const email    = emailEl.value.trim().toLowerCase();
  const password = pwEl.value;

  if (!email || !password) {
    showError('Please enter your email and password.');
    return;
  }

  btn.disabled   = true;
  btn.innerHTML  = '<div class="spinner spinner-sm" style="border-top-color:white;"></div> Signing in…';

  try {
    const hash   = await hashPassword(password);
    const result = await login(email, hash);

    if (result.success && result.user) {
      saveSession(result.user, remember.checked);
      showToast('Welcome back, ' + result.user.name + '!', 'success');
      setTimeout(() => navigate('dashboard.html'), 400);
    } else {
      showError(result.message || 'Invalid email or password.');
    }
  } catch (err) {
    showError('Connection failed. Make sure XAMPP Apache & MySQL are running.');
  } finally {
    btn.disabled  = false;
    btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 16l-4-4m0 0l4-4m-4 4h14"/></svg> Sign In`;
  }
});
