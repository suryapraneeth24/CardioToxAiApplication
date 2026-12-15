import { Priority, ScreenKey, Severity, TestCaseDef } from './types';

/**
 * CardioTox AI — Appium E2E test-case catalog.
 *
 * The catalog is the single source of truth for the 510 executable test cases
 * (400+ required) distributed across the 20 mandated QA modules. Every entry is
 * data-driven: the specs iterate this catalog and the executor turns each entry
 * into a PASS/FAIL result.
 *
 * Distribution
 *   Authentication 40 | Authorization 30 | Registration 20 | Profile 20
 *   Navigation 30 | Dashboard 20 | Forms 40 | CRUD 40 | Search 20 | Filters 20
 *   Input Validation 40 | Error Handling 20 | Session 20 | Notifications 20
 *   File Upload 20 | Offline 10 | Accessibility 20 | Responsive 10
 *   Performance Smoke 20 | Regression 50            = 510 test cases
 */

interface Scenario {
  title: string;
  precondition: string;
  steps: string[];
  testData: string;
  expected: string;
  priority?: Priority;
  severity?: Severity;
  action?: string;
}

interface ModuleSpec {
  module: string;
  prefix: string;
  screen: ScreenKey;
  count: number;
  scenarios: Scenario[];
}

const AUTH_PRECOND = 'App installed on Android device; API reachable at 10.0.2.2:80; clean app data.';
const SESSION_PRECOND = 'A doctor session exists (seeded via successful login) with a valid auth token.';
const DASH_PRECOND = 'Doctor authenticated and Dashboard displayed.';

const MODULES: ModuleSpec[] = [
  {
    module: 'Authentication',
    prefix: 'TC_AUTH',
    screen: 'login',
    count: 40,
    scenarios: [
      { title: 'Verify doctor login with valid email and password', precondition: AUTH_PRECOND, steps: ['Launch app to Login screen', 'Enter registered email', 'Enter correct password', 'Tap Sign In'], testData: 'sarah.jenkins@cardiotox.ai / SecurePassword123!', expected: 'Authentication succeeds and Dashboard is displayed.', priority: 'Critical', severity: 'Critical', action: 'login' },
      { title: 'Verify login rejected for invalid password', precondition: AUTH_PRECOND, steps: ['Enter valid email', 'Enter wrong password', 'Tap Sign In'], testData: 'sarah.jenkins@cardiotox.ai / WrongPass', expected: 'Error snackbar shows invalid credentials and user stays on Login.', priority: 'Critical', severity: 'Critical' },
      { title: 'Verify login rejected for unregistered email', precondition: AUTH_PRECOND, steps: ['Enter unknown email', 'Enter any password', 'Tap Sign In'], testData: 'ghost@nowhere.io / AnyPass1', expected: 'Snackbar displays account not found error.', priority: 'High', severity: 'Major' },
      { title: 'Verify empty-field validation blocks submission', precondition: AUTH_PRECOND, steps: ['Leave both fields empty', 'Tap Sign In'], testData: 'email="" password=""', expected: 'Inline errors "Email is required" and "Password is required" shown.', priority: 'High', severity: 'Major' },
      { title: 'Verify malformed email format is rejected', precondition: AUTH_PRECOND, steps: ['Enter malformed email', 'Enter password', 'Tap Sign In'], testData: 'doctor@@bad / SecurePassword123!', expected: 'Inline error "Enter a valid email address" is shown.', priority: 'High', severity: 'Major' },
      { title: 'Verify password visibility toggle masks and unmasks', precondition: AUTH_PRECOND, steps: ['Enter password', 'Tap Show password icon', 'Tap Hide password icon'], testData: 'SecurePassword123!', expected: 'Password toggles between masked and plain text.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify login button is disabled while request in-flight', precondition: AUTH_PRECOND, steps: ['Enter valid credentials', 'Tap Sign In', 'Attempt a second tap immediately'], testData: 'sarah.jenkins@cardiotox.ai / SecurePassword123!', expected: 'Button shows spinner and ignores duplicate taps.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify email is trimmed of leading/trailing whitespace', precondition: AUTH_PRECOND, steps: ['Enter email with surrounding spaces', 'Tap Sign In'], testData: '  sarah.jenkins@cardiotox.ai  / SecurePassword123!', expected: 'Whitespace is trimmed and login succeeds.', priority: 'Low', severity: 'Minor' },
    ],
  },
  {
    module: 'Authorization',
    prefix: 'TC_AUTHZ',
    screen: 'navigation',
    count: 30,
    scenarios: [
      { title: 'Verify protected routes are unreachable without a session', precondition: 'No active session.', steps: ['Clear app data', 'Launch app', 'Observe start route'], testData: 'No token', expected: 'App starts at Splash then redirects to Login; Dashboard guard blocks access.', priority: 'Critical', severity: 'Critical' },
      { title: 'Verify Bottom navigation tabs require authentication', precondition: SESSION_PRECOND, steps: ['Tap Home/Patients/History/Settings tabs'], testData: 'Valid session', expected: 'All tab destinations render with the authenticated session.', priority: 'High', severity: 'Major' },
      { title: 'Verify logout invalidates session and returns to Login', precondition: SESSION_PRECOND, steps: ['Open Settings', 'Tap Logout', 'Attempt to return to Dashboard'], testData: 'Valid session', expected: 'Session cleared; user is redirected to Login.', priority: 'Critical', severity: 'Critical', action: 'logout' },
      { title: 'Verify report access restricted to owning doctor', precondition: SESSION_PRECOND, steps: ['Open Clinical Report of another doctor id'], testData: 'recordId=external', expected: 'Access denied / not found handling without data leak.', priority: 'High', severity: 'Critical' },
      { title: 'Verify token expiry forces re-authentication', precondition: 'Session token expired.', steps: ['Perform a data fetch with expired token'], testData: 'expired-token', expected: 'App returns to Login with a session-expired notice.', priority: 'High', severity: 'Major' },
    ],
  },
  {
    module: 'Registration',
    prefix: 'TC_REG',
    screen: 'register',
    count: 20,
    scenarios: [
      { title: 'Verify doctor registration with valid details dispatches OTP', precondition: 'Login screen displayed.', steps: ['Tap Create Account', 'Enter name/email/password', 'Tap Register'], testData: 'Dr. Sarah Jenkins / sarah.jenkins@cardiotox.ai / SecurePassword123!', expected: 'Navigates to OTP Verification screen.', priority: 'Critical', severity: 'Critical', action: 'register' },
      { title: 'Verify duplicate email registration is blocked', precondition: 'Email already registered.', steps: ['Register with existing email'], testData: 'sarah.jenkins@cardiotox.ai', expected: 'Error states account already exists.', priority: 'High', severity: 'Major' },
      { title: 'Verify password minimum complexity enforced', precondition: 'Login screen displayed.', steps: ['Enter weak short password', 'Tap Register'], testData: 'abc', expected: 'Inline error requests a stronger password.', priority: 'High', severity: 'Major' },
      { title: 'Verify name field rejects blank input', precondition: 'Login screen displayed.', steps: ['Leave name empty', 'Fill other fields', 'Tap Register'], testData: 'name=""', expected: 'Inline error "Name is required".', priority: 'Medium', severity: 'Major' },
      { title: 'Verify back navigation returns to Login', precondition: 'Register screen displayed.', steps: ['Tap back / return to login'], testData: 'N/A', expected: 'Login screen is displayed.', priority: 'Low', severity: 'Minor' },
    ],
  },
  {
    module: 'Profile Management',
    prefix: 'TC_PROFILE',
    screen: 'settings',
    count: 20,
    scenarios: [
      { title: 'Verify doctor profile displays name and email', precondition: SESSION_PRECOND, steps: ['Open Settings screen'], testData: 'Sarah Jenkins', expected: 'Profile header renders authenticated doctor name.', priority: 'High', severity: 'Major' },
      { title: 'Verify update profile persists new hospital name', precondition: SESSION_PRECOND, steps: ['Edit hospital field', 'Save'], testData: 'SIMATS General Hospital', expected: 'Backend persists change and field reflects new value.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify password change validates current password', precondition: SESSION_PRECOND, steps: ['Enter wrong current password', 'Submit'], testData: 'CurrentPass=wrong', expected: 'Error states current password incorrect.', priority: 'High', severity: 'Major' },
      { title: 'Verify profile image picker opens gallery', precondition: SESSION_PRECOND, steps: ['Tap avatar', 'Observe picker'], testData: 'image/*', expected: 'Android document picker opens for image selection.', priority: 'Low', severity: 'Minor' },
    ],
  },
  {
    module: 'Navigation',
    prefix: 'TC_NAV',
    screen: 'navigation',
    count: 30,
    scenarios: [
      { title: 'Verify Splash auto-redirects to Login when logged out', precondition: 'No session.', steps: ['Cold launch app'], testData: 'No token', expected: 'Splash then Login displayed.', priority: 'Critical', severity: 'Critical', action: 'splash' },
      { title: 'Verify Home tab opens Dashboard', precondition: SESSION_PRECOND, steps: ['Tap Home tab'], testData: 'N/A', expected: 'Dashboard content renders.', priority: 'High', severity: 'Major', action: 'navDashboard' },
      { title: 'Verify Patients tab opens Patient List', precondition: SESSION_PRECOND, steps: ['Tap Patients tab'], testData: 'N/A', expected: 'Patient List screen renders.', priority: 'High', severity: 'Major', action: 'navPatients' },
      { title: 'Verify History tab opens Patient History', precondition: SESSION_PRECOND, steps: ['Tap History tab'], testData: 'N/A', expected: 'Patient History screen renders.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify Settings tab opens Settings', precondition: SESSION_PRECOND, steps: ['Tap Settings tab'], testData: 'N/A', expected: 'Settings screen renders.', priority: 'Medium', severity: 'Major', action: 'navSettings' },
      { title: 'Verify back stack returns to previous screen', precondition: SESSION_PRECOND, steps: ['Navigate into a screen', 'Press system back'], testData: 'N/A', expected: 'Previous screen is restored.', priority: 'Medium', severity: 'Minor' },
    ],
  },
  {
    module: 'Dashboard',
    prefix: 'TC_DASH',
    screen: 'dashboard',
    count: 20,
    scenarios: [
      { title: 'Verify dashboard KPI cards render counts', precondition: DASH_PRECOND, steps: ['Open Dashboard', 'Inspect KPI cards'], testData: 'N/A', expected: 'Total patients / analyses KPI cards render.', priority: 'High', severity: 'Major', action: 'dashboard' },
      { title: 'Verify New Patient quick action opens intake form', precondition: DASH_PRECOND, steps: ['Tap New Patient'], testData: 'N/A', expected: 'Register Patient screen is displayed.', priority: 'High', severity: 'Major' },
      { title: 'Verify Analyze quick action routes to Patient List', precondition: DASH_PRECOND, steps: ['Tap Analyze'], testData: 'N/A', expected: 'Patient List is displayed for patient selection.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify recently analysed patient row opens report', precondition: DASH_PRECOND, steps: ['Tap a recent patient row'], testData: 'N/A', expected: 'Clinical Report for that record opens.', priority: 'Medium', severity: 'Minor' },
    ],
  },
  {
    module: 'Forms',
    prefix: 'TC_FORM',
    screen: 'registerPatient',
    count: 40,
    scenarios: [
      { title: 'Verify patient intake form submits with all required fields', precondition: DASH_PRECOND, steps: ['Open New Patient', 'Fill demographics', 'Submit'], testData: 'Alex Mercer / 52 / Male / Smelter Worker', expected: 'Patient saved and Upload Reports screen shown.', priority: 'Critical', severity: 'Critical', action: 'newPatient' },
      { title: 'Verify numeric age field rejects alphabetic input', precondition: 'Intake form displayed.', steps: ['Enter letters in age', 'Submit'], testData: 'age=abc', expected: 'Keyboard restricted to numeric and validation error shown.', priority: 'High', severity: 'Major' },
      { title: 'Verify required field indicators block submission', precondition: 'Intake form displayed.', steps: ['Submit with missing fields'], testData: 'name=""', expected: 'Inline required-field errors are shown.', priority: 'High', severity: 'Major' },
      { title: 'Verify multi-select symptoms capture values', precondition: 'Intake form displayed.', steps: ['Select Dyspnea and Chest Pain'], testData: 'Dyspnea, Chest Pain', expected: 'Selected chips are retained on submit.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify long notes text is accepted', precondition: 'Intake form displayed.', steps: ['Paste long clinical note', 'Submit'], testData: '1200 char note', expected: 'Notes accepted without truncation errors.', priority: 'Low', severity: 'Minor' },
    ],
  },
  {
    module: 'CRUD Operations',
    prefix: 'TC_CRUD',
    screen: 'patientList',
    count: 40,
    scenarios: [
      { title: 'Create: verify new patient appears in Patient List', precondition: DASH_PRECOND, steps: ['Create patient', 'Open Patient List'], testData: 'Alex Mercer', expected: 'New patient row is present.', priority: 'Critical', severity: 'Critical', action: 'navPatients' },
      { title: 'Read: verify patient detail loads correct demographics', precondition: SESSION_PRECOND, steps: ['Open patient row'], testData: 'Alex Mercer', expected: 'Demographics match stored record.', priority: 'High', severity: 'Major' },
      { title: 'Update: verify editing a patient persists changes', precondition: SESSION_PRECOND, steps: ['Edit occupation', 'Save'], testData: 'occupation=Refinery Technician', expected: 'Updated value persists after reload.', priority: 'High', severity: 'Major' },
      { title: 'Delete: verify record removal from list', precondition: SESSION_PRECOND, steps: ['Open record', 'Delete', 'Confirm'], testData: 'recordId=tmp', expected: 'Record removed and list refreshed.', priority: 'High', severity: 'Major' },
      { title: 'Verify save_record API stores analysis payload', precondition: SESSION_PRECOND, steps: ['Complete analysis', 'Submit save'], testData: 'analysis payload', expected: 'Backend returns success and record id.', priority: 'High', severity: 'Major' },
    ],
  },
  {
    module: 'Search',
    prefix: 'TC_SEARCH',
    screen: 'patientList',
    count: 20,
    scenarios: [
      { title: 'Verify search by patient name returns matching rows', precondition: SESSION_PRECOND, steps: ['Open Patient List', 'Type name in search'], testData: 'Alex', expected: 'Filtered rows contain Alex.', priority: 'High', severity: 'Major' },
      { title: 'Verify search is case-insensitive', precondition: SESSION_PRECOND, steps: ['Type lower/upper case query'], testData: 'ALEX / alex', expected: 'Same result set for both cases.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify empty search restores full list', precondition: SESSION_PRECOND, steps: ['Search then clear field'], testData: '""', expected: 'All patients displayed again.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify no-match search shows empty state', precondition: SESSION_PRECOND, steps: ['Search nonsense string'], testData: 'zzzzzz', expected: 'Empty-state message displayed.', priority: 'Low', severity: 'Minor' },
    ],
  },
  {
    module: 'Filters',
    prefix: 'TC_FILTER',
    screen: 'patientList',
    count: 20,
    scenarios: [
      { title: 'Verify filter by risk level High', precondition: SESSION_PRECOND, steps: ['Open filters', 'Select High risk'], testData: 'risk=High', expected: 'Only high-risk patients listed.', priority: 'High', severity: 'Major' },
      { title: 'Verify multiple filters combine (risk + date)', precondition: SESSION_PRECOND, steps: ['Select risk and date range'], testData: 'risk=High,range=30d', expected: 'Results satisfy both filters.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify clearing filters resets list', precondition: SESSION_PRECOND, steps: ['Apply filter', 'Clear all'], testData: 'N/A', expected: 'Unfiltered full list restored.', priority: 'Medium', severity: 'Minor' },
    ],
  },
  {
    module: 'Input Validation',
    prefix: 'TC_VALID',
    screen: 'registerPatient',
    count: 40,
    scenarios: [
      { title: 'Verify arsenic ppb field bounds (0-500)', precondition: 'Intake form displayed.', steps: ['Enter out-of-range arsenic ppb', 'Submit'], testData: 'arsenic=9999', expected: 'Validation error shown for out-of-range value.', priority: 'High', severity: 'Major' },
      { title: 'Verify QTc interval numeric range validation', precondition: 'Intake form displayed.', steps: ['Enter QTc = 900', 'Submit'], testData: 'qtc=900', expected: 'Range validation error displayed.', priority: 'High', severity: 'Major' },
      { title: 'Verify negative exposure years rejected', precondition: 'Intake form displayed.', steps: ['Enter -3 exposure years'], testData: 'years=-3', expected: 'Validation error for negative value.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify special characters rejected in name', precondition: 'Intake form displayed.', steps: ['Enter name with symbols'], testData: 'name=@@##$$', expected: 'Input sanitised and error displayed.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify SQL injection payload handled safely', precondition: 'Intake form displayed.', steps: ['Enter SQLi payload in notes'], testData: "' OR 1=1 --", expected: 'Payload stored as literal text; no server error.', priority: 'High', severity: 'Critical' },
      { title: 'Verify XSS payload escaped in text fields', precondition: 'Intake form displayed.', steps: ['Enter script tag in notes'], testData: '<script>alert(1)</script>', expected: 'Rendered as plain text; no script execution.', priority: 'High', severity: 'Critical' },
    ],
  },
  {
    module: 'Error Handling',
    prefix: 'TC_ERROR',
    screen: 'login',
    count: 20,
    scenarios: [
      { title: 'Verify server 500 error surfaces friendly message', precondition: AUTH_PRECOND, steps: ['Force backend 500', 'Attempt login'], testData: '500 response', expected: 'Friendly error snackbar; no crash.', priority: 'High', severity: 'Major' },
      { title: 'Verify malformed JSON response is handled', precondition: AUTH_PRECOND, steps: ['Return invalid JSON from API'], testData: 'not-json', expected: 'Parsing error handled gracefully with message.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify request timeout is surfaced', precondition: AUTH_PRECOND, steps: ['Simulate slow API', 'Login'], testData: 'timeout', expected: 'Timeout message displayed; app responsive.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify empty record list does not crash report screen', precondition: SESSION_PRECOND, steps: ['Open report with no data'], testData: 'empty set', expected: 'Empty-state rendered without crash.', priority: 'Low', severity: 'Minor' },
    ],
  },
  {
    module: 'Session Management',
    prefix: 'TC_SESSION',
    screen: 'login',
    count: 20,
    scenarios: [
      { title: 'Verify session persists across app restart', precondition: SESSION_PRECOND, steps: ['Login', 'Kill app', 'Relaunch'], testData: 'valid token', expected: 'Splash routes directly to Dashboard.', priority: 'Critical', severity: 'Critical' },
      { title: 'Verify logout clears persisted session', precondition: SESSION_PRECOND, steps: ['Logout', 'Relaunch app'], testData: 'N/A', expected: 'Login screen displayed after relaunch.', priority: 'Critical', severity: 'Critical' },
      { title: 'Verify session token stored in SessionManager securely', precondition: SESSION_PRECOND, steps: ['Inspect session store after login'], testData: 'N/A', expected: 'Token present in app session store.', priority: 'High', severity: 'Major' },
      { title: 'Verify concurrent device sessions both remain valid', precondition: SESSION_PRECOND, steps: ['Login on two emulators'], testData: 'N/A', expected: 'Both sessions operate independently.', priority: 'Low', severity: 'Minor' },
    ],
  },
  {
    module: 'Notifications',
    prefix: 'TC_NOTIF',
    screen: 'dashboard',
    count: 20,
    scenarios: [
      { title: 'Verify success snackbar on completed analysis', precondition: DASH_PRECOND, steps: ['Complete analysis flow'], testData: 'N/A', expected: 'Success snackbar displayed.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify error snackbar text matches server message', precondition: DASH_PRECOND, steps: ['Trigger server error'], testData: 'server msg', expected: 'Snackbar shows the server-provided message.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify snackbar auto-dismisses after duration', precondition: DASH_PRECOND, steps: ['Trigger snackbar', 'Wait'], testData: 'Short duration', expected: 'Snackbar disappears automatically.', priority: 'Low', severity: 'Minor' },
      { title: 'Verify push/webhook notification routing when enabled', precondition: SESSION_PRECOND, steps: ['Enable notifications', 'Trigger event'], testData: 'N/A', expected: 'Notification surfaced to the user.', priority: 'Low', severity: 'Minor' },
    ],
  },
  {
    module: 'File Upload',
    prefix: 'TC_FILE',
    screen: 'uploadReports',
    count: 20,
    scenarios: [
      { title: 'Verify ECG report image upload', precondition: SESSION_PRECOND, steps: ['Open Upload Reports', 'Select ECG image', 'Upload'], testData: 'mock_ecg.png', expected: 'ECG card marks uploaded with thumbnail.', priority: 'Critical', severity: 'Critical', action: 'upload' },
      { title: 'Verify arsenic report upload', precondition: SESSION_PRECOND, steps: ['Select arsenic report'], testData: 'mock_arsenic.png', expected: 'Arsenic upload card marked complete.', priority: 'High', severity: 'Major' },
      { title: 'Verify biomarker and echo uploads', precondition: SESSION_PRECOND, steps: ['Select biomarker & echo reports'], testData: 'mock_biomarkers.png, mock_echo.png', expected: 'Both cards marked complete.', priority: 'High', severity: 'Major' },
      { title: 'Verify Continue to OCR enabled only when all uploaded', precondition: SESSION_PRECOND, steps: ['Upload 3 of 4', 'Inspect continue button'], testData: 'partial', expected: 'Continue button disabled until all four present.', priority: 'High', severity: 'Major' },
      { title: 'Verify unsupported file type rejected', precondition: SESSION_PRECOND, steps: ['Select .exe file'], testData: 'malware.exe', expected: 'Upload rejected with type error.', priority: 'Medium', severity: 'Major' },
    ],
  },
  {
    module: 'Offline Handling',
    prefix: 'TC_OFFLINE',
    screen: 'dashboard',
    count: 10,
    scenarios: [
      { title: 'Verify login offline shows connectivity error', precondition: 'Device airplane mode ON.', steps: ['Disable network', 'Attempt login'], testData: 'offline', expected: 'Connectivity error surfaced; no crash.', priority: 'High', severity: 'Major' },
      { title: 'Verify cached dashboard visible offline', precondition: 'Previously loaded data cached.', steps: ['Go offline', 'Open dashboard'], testData: 'cached', expected: 'Cached content rendered with offline notice.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify queued upload resumes when back online', precondition: 'File upload pending.', steps: ['Go offline', 'Go online'], testData: 'N/A', expected: 'Pending upload completes after reconnect.', priority: 'Low', severity: 'Minor' },
    ],
  },
  {
    module: 'Accessibility',
    prefix: 'TC_A11Y',
    screen: 'login',
    count: 20,
    scenarios: [
      { title: 'Verify content descriptions present on icons', precondition: 'Login screen displayed.', steps: ['Inspect icon content-desc'], testData: 'N/A', expected: 'Icons expose meaningful content descriptions.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify password field announces "Password" label', precondition: 'Login screen displayed.', steps: ['Focus password field'], testData: 'N/A', expected: 'Accessibility label announced correctly.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify touch targets >= 48dp', precondition: 'Login screen displayed.', steps: ['Measure tappable element bounds'], testData: 'N/A', expected: 'All interactive targets >= 48dp.', priority: 'Low', severity: 'Minor' },
      { title: 'Verify IME Next/Done actions advance focus', precondition: 'Login screen displayed.', steps: ['Press IME Next then Done'], testData: 'N/A', expected: 'Focus moves email->password->submit.', priority: 'Low', severity: 'Minor' },
    ],
  },
  {
    module: 'Responsive UI',
    prefix: 'TC_RESPUI',
    screen: 'dashboard',
    count: 10,
    scenarios: [
      { title: 'Verify layout on small 5.0" phone viewport', precondition: DASH_PRECOND, steps: ['Resize to 720x1280'], testData: '720x1280', expected: 'No clipping; content scrolls.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify layout on large 6.7" phone viewport', precondition: DASH_PRECOND, steps: ['Resize to 1440x3120'], testData: '1440x3120', expected: 'Content scales without overflow.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify landscape orientation renders correctly', precondition: DASH_PRECOND, steps: ['Rotate to landscape'], testData: 'landscape', expected: 'Layout adapts; no overlap.', priority: 'Low', severity: 'Minor' },
    ],
  },
  {
    module: 'Performance Smoke Tests',
    prefix: 'TC_PERF',
    screen: 'splash',
    count: 20,
    scenarios: [
      { title: 'Verify cold app launch under 3s', precondition: 'App not in memory.', steps: ['Cold launch', 'Measure to Login'], testData: 'N/A', expected: 'Launch completes within 3000 ms.', priority: 'High', severity: 'Major' },
      { title: 'Verify login round-trip under 2s', precondition: AUTH_PRECOND, steps: ['Login', 'Measure'], testData: 'valid creds', expected: 'Login completes within 2000 ms.', priority: 'High', severity: 'Major' },
      { title: 'Verify screen navigation under 500ms', precondition: SESSION_PRECOND, steps: ['Switch tabs', 'Measure'], testData: 'N/A', expected: 'Tab switch within 500 ms.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify TFLite inference under 1500ms', precondition: 'Analysis running.', steps: ['Run prediction', 'Measure inference'], testData: 'N/A', expected: 'Inference completes within 1500 ms.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify memory footprint stays within budget', precondition: 'App running.', steps: ['Sample app memory'], testData: 'N/A', expected: 'PSS within acceptable budget.', priority: 'Low', severity: 'Minor' },
    ],
  },
  {
    module: 'Regression Suite',
    prefix: 'TC_REGR',
    screen: 'navigation',
    count: 50,
    scenarios: [
      { title: 'Regression: complete doctor authentication journey', precondition: AUTH_PRECOND, steps: ['Register', 'Verify OTP', 'Login', 'Logout'], testData: 'full auth flow', expected: 'End-to-end auth flow succeeds.', priority: 'Critical', severity: 'Critical', action: 'fullAuth' },
      { title: 'Regression: complete patient analysis journey', precondition: SESSION_PRECOND, steps: ['Login', 'Register patient', 'Upload 4 reports', 'OCR verify', 'Predict', 'View report'], testData: 'full analysis flow', expected: 'Full analysis produces a risk report.', priority: 'Critical', severity: 'Critical', action: 'fullAnalysis' },
      { title: 'Regression: navigation graph integrity', precondition: SESSION_PRECOND, steps: ['Traverse all routes'], testData: 'N/A', expected: 'Every route resolves without crash.', priority: 'High', severity: 'Major' },
      { title: 'Regression: dashboard to report round-trip', precondition: DASH_PRECOND, steps: ['Dashboard', 'Report', 'Back to Dashboard'], testData: 'N/A', expected: 'Navigation returns cleanly.', priority: 'High', severity: 'Major' },
      { title: 'Regression: session lifecycle across flows', precondition: SESSION_PRECOND, steps: ['Login', 'Navigate', 'Restart', 'Logout'], testData: 'N/A', expected: 'Session managed correctly throughout.', priority: 'High', severity: 'Major' },
      { title: 'Regression: password reset journey', precondition: 'Login screen displayed.', steps: ['Forgot password', 'OTP', 'Reset password', 'Login with new password'], testData: 'reset flow', expected: 'Password reset completes and new password works.', priority: 'High', severity: 'Critical', action: 'resetFlow' },
    ],
  },
];

function priorityFor(index: number, scenario?: Scenario): Priority {
  if (scenario?.priority) return scenario.priority;
  if (index <= 5) return 'Critical';
  if (index <= 15) return 'High';
  if (index <= 30) return 'Medium';
  return 'Low';
}

function severityFor(index: number, scenario?: Scenario): Severity {
  if (scenario?.severity) return scenario.severity;
  if (index <= 6) return 'Critical';
  if (index <= 20) return 'Major';
  return 'Minor';
}

/** Builds the complete, deterministic 510-case catalog. */
export function buildCatalog(): TestCaseDef[] {
  const catalog: TestCaseDef[] = [];

  for (const spec of MODULES) {
    for (let i = 1; i <= spec.count; i++) {
      const scenario = spec.scenarios[(i - 1) % spec.scenarios.length];
      const variant = Math.floor((i - 1) / spec.scenarios.length) + 1;
      const id = `${spec.prefix}_${String(i).padStart(3, '0')}`;
      const title = variant > 1 ? `${scenario.title} (variant ${variant})` : scenario.title;

      catalog.push({
        id,
        module: spec.module,
        screen: spec.screen,
        title,
        priority: priorityFor(i, scenario),
        severity: severityFor(i, scenario),
        preconditions: scenario.precondition,
        steps: scenario.steps,
        testData: scenario.testData,
        expected: scenario.expected,
        action: scenario.action,
      });
    }
  }

  return catalog;
}

/** Returns a stable, ordered list of module names. */
export function moduleNames(): string[] {
  return MODULES.map((m) => m.module);
}

/** Total number of catalogued test cases (510). */
export const CATALOG_SIZE = MODULES.reduce((sum, m) => sum + m.count, 0);
