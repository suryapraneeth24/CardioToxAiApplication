/**
 * CardioTox AI — Auth / Session Management
 */
import { hashPassword, navigate } from './utils.js';

const SESSION_KEY  = 'ctai_session';
const REMEMBER_KEY = 'ctai_remember';

export function getSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function saveSession(user, remember = false) {
  const data = JSON.stringify(user);
  if (remember) {
    localStorage.setItem(SESSION_KEY, data);
    localStorage.setItem(REMEMBER_KEY, '1');
  } else {
    sessionStorage.setItem(SESSION_KEY, data);
    localStorage.removeItem(REMEMBER_KEY);
    localStorage.removeItem(SESSION_KEY);
  }
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(REMEMBER_KEY);
  sessionStorage.removeItem(SESSION_KEY);
}

export function requireAuth() {
  const s = getSession();
  if (!s) { navigate('login.html'); return null; }
  return s;
}

export { hashPassword };
