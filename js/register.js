/**
 * register.js — Registration screen logic
 */
import { register, sendOtp } from './api.js';
import { hashPassword, showToast, navigate } from './utils.js';

const form       = document.getElementById('register-form');
const nameEl     = document.getElementById('name');
const emailEl    = document.getElementById('email');
const pwEl       = document.getElementById('password');
const confirmEl  = document.getElementById('confirm-password');
const btn        = document.getElementById('register-btn');
const errBanner  = document.getElementById('error-banner');
const errText    = document.getElementById('error-text');
const togglePw   = document.getElementById('toggle-pw');

togglePw.addEventListener('click', () => {
  pwEl.type = pwEl.type === 'password' ? 'text' : 'password';
});

function showError(msg) {
  errText.textContent = msg;
  errBanner.classList.remove('hidden');
  errBanner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
function hideError() { errBanner.classList.add('hidden'); }

form.addEventListener('submit', async e => {
  e.preventDefault();
  hideError();

  const name     = nameEl.value.trim();
  const email    = emailEl.value.trim();
  const password = pwEl.value;
  const confirm  = confirmEl.value;

  if (!name || !email || !password || !confirm) {
    showError('All fields are required.'); return;
  }
  if (password.length < 6) {
    showError('Password must be at least 6 characters.'); return;
  }
  if (password !== confirm) {
    showError('Passwords do not match.'); return;
  }

  btn.disabled  = true;
  btn.innerHTML = '<div class="spinner spinner-sm" style="border-top-color:white;"></div> Creating account…';

  try {
    const hash   = await hashPassword(password);
    const result = await register(name, email, hash);

    if (result.success) {
      // Send OTP for email verification
      await sendOtp(email);
      showToast('Account created! Please verify your email.', 'success');
      setTimeout(() => navigate(`otp-verify.html?email=${encodeURIComponent(email)}&purpose=register`), 600);
    } else {
      showError(result.message || 'Registration failed. Please try again.');
    }
  } catch (err) {
    showError('Connection failed. Make sure XAMPP is running.');
  } finally {
    btn.disabled  = false;
    btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg> Create Account`;
  }
});
