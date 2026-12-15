/**
 * CardioTox AI — Web Test Data Framework.
 *
 * Centralises every fixture consumed by the Selenium E2E catalog: clinician
 * credentials, patient demographics, invalid input payloads, upload fixtures and
 * boundary values. Keeping them here means the catalog's `testData` strings and
 * the live Page Object actions share a single source of truth.
 */

export interface DoctorFixture {
  name: string;
  email: string;
  password: string;
  role: 'Clinician';
}

export interface PatientFixture {
  name: string;
  code: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  occupation: string;
  exposureYears: number;
  arsenicPpb: number;
  qtcMs: number;
  symptoms: string[];
  notes: string;
}

/** Registered clinician used across the authentication and regression modules. */
export const DOCTOR: DoctorFixture = {
  name: 'Dr. Sarah Jenkins',
  email: 'doctor@hospital.com',
  password: 'Password123!',
  role: 'Clinician',
};

/** Secondary clinician used for ownership / authorization checks. */
export const OTHER_DOCTOR: DoctorFixture = {
  name: 'Dr. Marcus Reed',
  email: 'marcus.reed@hospital.com',
  password: 'AnotherSecure456!',
  role: 'Clinician',
};

export const PATIENTS: Record<string, PatientFixture> = {
  alexMercer: {
    name: 'Alex Mercer',
    code: 'PT-1001',
    age: 52,
    gender: 'Male',
    occupation: 'Smelter Worker',
    exposureYears: 12,
    arsenicPpb: 180,
    qtcMs: 460,
    symptoms: ['Dyspnea', 'Chest Pain', 'Palpitations'],
    notes: 'Long-term occupational arsenic exposure; mild QT prolongation observed.',
  },
  priyaNair: {
    name: 'Priya Nair',
    code: 'PT-1002',
    age: 41,
    gender: 'Female',
    occupation: 'Laboratory Technician',
    exposureYears: 7,
    arsenicPpb: 95,
    qtcMs: 430,
    symptoms: ['Fatigue'],
    notes: 'Routine annual screening; no acute symptoms.',
  },
  jamesWhitfield: {
    name: 'James Whitfield',
    code: 'PT-1003',
    age: 63,
    gender: 'Male',
    occupation: 'Refinery Technician',
    exposureYears: 21,
    arsenicPpb: 340,
    qtcMs: 495,
    symptoms: ['Dyspnea', 'Syncope'],
    notes: 'High-risk cohort; escalated QTc interval requires follow-up.',
  },
};

export const DEFAULT_PATIENT = PATIENTS.alexMercer;

/** The four mandatory report uploads for the analysis pipeline. */
export const UPLOAD_FIXTURES = [
  { key: 'ECG', label: 'ECG Report', file: 'mock_ecg.png' },
  { key: 'ARSENIC', label: 'Arsenic Report', file: 'mock_arsenic.png' },
  { key: 'BIOMARKER', label: 'Biomarker Panel', file: 'mock_biomarkers.png' },
  { key: 'ECHO', label: 'Echocardiography', file: 'mock_echo.png' },
];

export const UNSUPPORTED_UPLOAD = { file: 'malware.exe', reason: 'Unsupported file type' };

/** Input payloads used by the Input Validation / Error Handling modules. */
export const INVALID_INPUTS = {
  malformedEmail: 'doctor@@bad',
  weakPassword: 'abc',
  blank: '',
  outOfRangeAge: '999',
  outOfRangeExposure: '99',
  negativeCode: '-1001',
  specialChars: '@@##$$',
  sqlInjection: "' OR 1=1 --",
  xssPayload: '<script>alert(1)</script>',
  longNote: 'A'.repeat(1200),
  noMatchSearch: 'zzzzzz',
};

/** Clinical / physiological boundaries validated by the web application. */
export const BOUNDARIES = {
  age: { min: 1, max: 120 },
  exposureYears: { min: 0, max: 60 },
  arsenicPpb: { min: 0, max: 500 },
  qtcMs: { min: 300, max: 600 },
  lvef: { min: 0, max: 100 },
};

export const RISK_LEVELS = ['Low', 'Moderate', 'High', 'Critical'] as const;

/** Browser viewports exercised by the Responsive UI module. */
export const WEB_VIEWPORTS = [
  { label: 'Mobile 375x812', width: 375, height: 812 },
  { label: 'Tablet 768x1024', width: 768, height: 1024 },
  { label: 'Desktop 1440x900', width: 1440, height: 900 },
];

/** The static pages of the web application, used by navigation / smoke sweeps. */
export const APP_PAGES = [
  'login.html',
  'register.html',
  'forgot-password.html',
  'reset-password.html',
  'otp-verify.html',
  'dashboard.html',
  'patients.html',
  'patient-history.html',
  'register-patient.html',
  'upload-reports.html',
  'ocr-verify.html',
  'ai-prediction.html',
  'clinical-report.html',
  'settings.html',
];

/** Returns a deterministic patient payload for a catalog index. */
export function patientFor(index: number): PatientFixture {
  const keys = Object.keys(PATIENTS);
  return PATIENTS[keys[index % keys.length]];
}
