/**
 * CardioTox AI — API Service
 * All fetch wrappers for the PHP backend.
 */
import { BASE_URL, ENDPOINTS, UPLOAD_TIMEOUT_MS } from './config.js';

// ── Generic fetch helper ──────────────────────────────────────────────────
async function api(endpoint, options = {}) {
  const url = BASE_URL + endpoint;
  try {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
    const data = await res.json();
    return data; // always {success, message, ...}
  } catch (err) {
    return { success: false, message: err.message || 'Network error' };
  }
}

// ── Auth Endpoints ────────────────────────────────────────────────────────
export async function login(email, passwordHash) {
  return api(ENDPOINTS.LOGIN, {
    method: 'POST',
    body: JSON.stringify({ email, password_hash: passwordHash }),
  });
}

export async function register(name, email, passwordHash) {
  return api(ENDPOINTS.REGISTER, {
    method: 'POST',
    body: JSON.stringify({ name, email, password_hash: passwordHash }),
  });
}

export async function sendOtp(email, purpose = 'register') {
  return api(ENDPOINTS.SEND_OTP, {
    method: 'POST',
    body: JSON.stringify({ email, purpose }),
  });
}

export async function verifyOtp(email, otp, purpose = 'register') {
  return api(ENDPOINTS.VERIFY_OTP, {
    method: 'POST',
    body: JSON.stringify({ email, otp, purpose }),
  });
}

export async function updatePassword(email, otp, newHash) {
  return api(ENDPOINTS.UPDATE_PASSWORD, {
    method: 'POST',
    body: JSON.stringify({ email, otp, new_password_hash: newHash }),
  });
}

// ── Patient Endpoints ────────────────────────────────────────────────────
export async function savePatient(patient) {
  return api(ENDPOINTS.PATIENTS, {
    method: 'POST',
    body: JSON.stringify(patient),
  });
}

export async function getPatients(doctorId) {
  return api(`${ENDPOINTS.PATIENTS}?doctor_id=${encodeURIComponent(doctorId)}`);
}

export async function deletePatient(patientId, doctorId) {
  return api(ENDPOINTS.PATIENTS, {
    method: 'DELETE',
    body: JSON.stringify({ patient_id: patientId, doctor_id: doctorId }),
  });
}

// ── Record Endpoints ────────────────────────────────────────────────────
export async function saveRecord(userId, recordId, recordData) {
  return api(ENDPOINTS.SAVE_RECORD, {
    method: 'POST',
    body: JSON.stringify({
      user_id: userId,
      record_id: recordId,
      record_data: typeof recordData === 'string' ? recordData : JSON.stringify(recordData),
    }),
  });
}

export async function getRecords(userId) {
  return api(`${ENDPOINTS.GET_RECORDS}?user_id=${encodeURIComponent(userId)}`);
}

export async function deleteRecord(recordId, userId) {
  return api(ENDPOINTS.DELETE_RECORD, {
    method: 'POST',
    body: JSON.stringify({ record_id: recordId, user_id: userId }),
  });
}

// ── Document Upload (multipart) ───────────────────────────────────────────
export async function uploadDocument(patientId, recordId, docType, file) {
  const formData = new FormData();
  formData.append('patient_id', patientId);
  formData.append('record_id', recordId);
  formData.append('doc_type', docType);
  formData.append('file', file, file.name);

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);
    const res = await fetch(BASE_URL + ENDPOINTS.UPLOAD_DOCUMENT, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timer);
    return await res.json();
  } catch (err) {
    return { success: false, message: err.message || 'Upload failed' };
  }
}
