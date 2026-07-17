/**
 * CardioTox AI — Utility Helpers
 */

// ── SHA-256 password hash ──────────────────────────────────────────────────
export async function hashPassword(password) {
  const enc  = new TextEncoder();
  const buf  = await crypto.subtle.digest('SHA-256', enc.encode(password));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

// ── UUID v4 ───────────────────────────────────────────────────────────────
export function uuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

// ── Short ID prefixed (like Android uniqid) ────────────────────────────────
export function prefixedId(prefix = 'p_') {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ── Date formatters ────────────────────────────────────────────────────────
export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function timeAgo(dateStr) {
  if (!dateStr) return '—';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins  = Math.floor(diff / 60000);
  if (mins < 1)  return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

// ── Toast notification ────────────────────────────────────────────────────
let _toastTimer = null;
export function showToast(message, type = 'info', duration = 3500) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.style.cssText = 'position:fixed;bottom:88px;left:50%;transform:translateX(-50%);z-index:9999;width:calc(100% - 48px);max-width:440px;pointer-events:none;';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  const colours = { info: '#7C3AED', success: '#10B981', error: '#EF4444', warning: '#F59E0B' };
  toast.style.cssText = `background:${colours[type]||colours.info};color:#fff;padding:12px 18px;border-radius:12px;margin-top:8px;font-size:14px;font-weight:500;box-shadow:0 4px 16px rgba(0,0,0,0.18);opacity:0;transition:opacity 0.3s;pointer-events:auto;`;
  toast.textContent = message;
  container.appendChild(toast);
  requestAnimationFrame(() => { toast.style.opacity = '1'; });
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ── Navigation helper ────────────────────────────────────────────────────
export function navigate(path) {
  window.location.href = path;
}

// ── Query-string helpers ──────────────────────────────────────────────────
export function getParam(key) {
  return new URLSearchParams(window.location.search).get(key);
}

// ── Number helpers ────────────────────────────────────────────────────────
export function clamp(val, min, max) { return Math.min(Math.max(val, min), max); }

export function round2(n) { return Math.round(n * 100) / 100; }

// ── Risk colour lookup ────────────────────────────────────────────────────
export function riskColor(category) {
  const map = { Low: '#10B981', Moderate: '#F59E0B', High: '#EF4444', Critical: '#7F1D1D' };
  return map[category] || '#64748B';
}

export function riskBgColor(category) {
  const map = { Low: '#D1FAE5', Moderate: '#FEF3C7', High: '#FEE2E2', Critical: '#FECACA' };
  return map[category] || '#F1F5F9';
}

// ── Debounce ──────────────────────────────────────────────────────────────
export function debounce(fn, delay = 300) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
}

// ── Deep clone ────────────────────────────────────────────────────────────
export function clone(obj) { return JSON.parse(JSON.stringify(obj)); }
