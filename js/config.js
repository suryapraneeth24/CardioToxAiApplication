/**
 * CardioTox AI — Network Configuration
 * Single place to change the backend base URL.
 * Default: http://localhost/cardiotox_api/
 */

const _savedBase = localStorage.getItem('ctai_base_url');
export const BASE_URL = _savedBase || 'http://localhost/cardiotox_api/';

export const ENDPOINTS = {
  LOGIN:           'login.php',
  REGISTER:        'register.php',
  SEND_OTP:        'send_otp.php',
  VERIFY_OTP:      'verify_otp.php',
  RESET_PASSWORD:  'reset_password.php',
  UPDATE_PASSWORD: 'update_password.php',
  SAVE_RECORD:     'save_record.php',
  GET_RECORDS:     'get_records.php',
  DELETE_RECORD:   'delete_record.php',
  PATIENTS:        'patients.php',
  UPLOAD_DOCUMENT: 'upload_document.php',
};

export const TIMEOUT_MS        = 30_000;
export const UPLOAD_TIMEOUT_MS = 120_000;
