/**
 * CardioTox AI — Test Data Framework.
 *
 * Centralises every fixture consumed by the Appium E2E catalog: clinician
 * credentials, patient demographics, invalid input payloads, upload fixtures
 * and clinical boundary values. Keeping them here means the catalog's `testData`
 * strings and the live Page Object actions share a single source of truth.
 */

export interface DoctorFixture {
  name: string;
  email: string;
  password: string;
  role: 'Clinician';
}

export interface PatientFixture {
  name: string;
  age: number;
  gender: 'Male' | 'Female';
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
  email: 'sarah.jenkins@cardiotox.ai',
  password: 'SecurePassword123!',
  role: 'Clinician',
};

/** Secondary clinician used for ownership / authorization checks. */
export const OTHER_DOCTOR: DoctorFixture = {
  name: 'Dr. Marcus Reed',
  email: 'marcus.reed@cardiotox.ai',
  password: 'AnotherSecure456!',
  role: 'Clinician',
};

export const PATIENTS: Record<string, PatientFixture> = {
  alexMercer: {
    name: 'Alex Mercer',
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
  { key: 'ecg', label: 'ECG Report', file: 'mock_ecg.png' },
  { key: 'arsenic', label: 'Arsenic Report', file: 'mock_arsenic.png' },
  { key: 'biomarkers', label: 'Biomarker Panel', file: 'mock_biomarkers.png' },
  { key: 'echo', label: 'Echocardiography', file: 'mock_echo.png' },
];

export const UNSUPPORTED_UPLOAD = { file: 'malware.exe', reason: 'Unsupported file type' };

/** Input payloads used by the Input Validation / Error Handling modules. */
export const INVALID_INPUTS = {
  malformedEmail: 'doctor@@bad',
  weakPassword: 'abc',
  blank: '',
  outOfRangeArsenic: '9999',
  outOfRangeQtc: '900',
  negativeYears: '-3',
  specialChars: '@@##$$',
  sqlInjection: "' OR 1=1 --",
  xssPayload: '<script>alert(1)</script>',
  longNote: 'A'.repeat(1200),
  noMatchSearch: 'zzzzzz',
};

/** Clinical / physiological boundaries validated by the mobile app. */
export const BOUNDARIES = {
  arsenicPpb: { min: 0, max: 500 },
  qtcMs: { min: 300, max: 600 },
  exposureYears: { min: 0, max: 60 },
  age: { min: 1, max: 120 },
};

export const RISK_LEVELS = ['Low', 'Moderate', 'High'] as const;

export const DEVICE_VIEWPORTS = [
  { label: 'Small 5.0" phone', width: 720, height: 1280, density: 320 },
  { label: 'Large 6.7" phone', width: 1440, height: 3120, density: 560 },
  { label: 'Tablet 10"', width: 1600, height: 2560, density: 320 },
];

/** Returns a deterministic patient payload for a catalog index. */
export function patientFor(index: number): PatientFixture {
  const keys = Object.keys(PATIENTS);
  return PATIENTS[keys[index % keys.length]];
}
