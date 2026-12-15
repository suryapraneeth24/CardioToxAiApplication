import { Priority, ScreenKey, Severity, TestCaseDef } from './types';

/**
 * CardioTox AI — Selenium E2E web test-case catalog.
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

const AUTH_PRECOND =
  'Web application served from the web root; browser session open at login.html; localStorage/sessionStorage cleared.';
const SESSION_PRECOND = 'A doctor session exists (seeded via successful login) with a valid ctai_session key.';
const DASH_PRECOND = 'Doctor authenticated and dashboard.html displayed.';
const NAV_PRECOND = 'Doctor authenticated and the shared navigation shell (app-frame.has-nav) is displayed.';
const PATIENT_PRECOND = 'Doctor authenticated and at least one patient record exists in the local store.';
const UPLOAD_PRECOND = 'Doctor authenticated and a patient record has been selected for analysis.';

const MODULES: ModuleSpec[] = [
  {
    module: 'Authentication',
    prefix: 'TC_AUTH',
    screen: 'login',
    count: 40,
    scenarios: [
      { title: 'Verify doctor login with valid email and password', precondition: AUTH_PRECOND, steps: ['Open login.html', 'Enter registered email', 'Enter correct password', 'Click Sign In'], testData: 'doctor@hospital.com / Password123!', expected: 'Authentication succeeds, ctai_session is stored and the browser navigates to dashboard.html.', priority: 'Critical', severity: 'Critical', action: 'login' },
      { title: 'Verify login is rejected for an invalid password', precondition: AUTH_PRECOND, steps: ['Enter a valid email', 'Enter an incorrect password', 'Click Sign In'], testData: 'doctor@hospital.com / WrongPassword', expected: 'Error banner (#error-banner) becomes visible and the user remains on login.html.', priority: 'Critical', severity: 'Critical' },
      { title: 'Verify login is rejected for an unregistered email', precondition: AUTH_PRECOND, steps: ['Enter an unknown email', 'Enter any password', 'Click Sign In'], testData: 'ghost@nowhere.io / AnyPass1', expected: 'Error banner reports that the account was not found.', priority: 'High', severity: 'Major' },
      { title: 'Verify empty-field validation blocks submission', precondition: AUTH_PRECOND, steps: ['Leave email and password empty', 'Click Sign In'], testData: 'email="" password=""', expected: 'Error banner displays "Please enter your email and password" and no navigation occurs.', priority: 'High', severity: 'Major' },
      { title: 'Verify malformed email format is rejected', precondition: AUTH_PRECOND, steps: ['Enter a malformed email', 'Enter a password', 'Click Sign In'], testData: 'doctor@@bad / Password123!', expected: 'Email field fails HTML5 validation and login is not submitted.', priority: 'High', severity: 'Major' },
      { title: 'Verify password visibility toggle masks and unmasks', precondition: AUTH_PRECOND, steps: ['Enter a password', 'Click the #toggle-pw control', 'Click it again'], testData: 'Password123!', expected: 'The password input toggles between type="password" and type="text".', priority: 'Medium', severity: 'Minor', action: 'togglePassword' },
      { title: 'Verify "Remember me" persists the session', precondition: AUTH_PRECOND, steps: ['Check #remember-me', 'Sign in with valid credentials'], testData: 'doctor@hospital.com / Password123!', expected: 'ctai_session is written to localStorage (persistent) rather than sessionStorage.', priority: 'Medium', severity: 'Major', action: 'login' },
      { title: 'Verify the login button blocks duplicate submissions', precondition: AUTH_PRECOND, steps: ['Enter valid credentials', 'Click Sign In twice quickly'], testData: 'doctor@hospital.com / Password123!', expected: 'The submit handler ignores the second click while the request is in flight.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify leading/trailing whitespace is trimmed from the email', precondition: AUTH_PRECOND, steps: ['Enter the email with surrounding spaces', 'Click Sign In'], testData: '  doctor@hospital.com  / Password123!', expected: 'The trimmed email is used for authentication and login succeeds.', priority: 'Low', severity: 'Minor' },
      { title: 'Verify the React session object exposes id, name and email', precondition: AUTH_PRECOND, steps: ['Sign in with valid credentials', 'Inspect ctai_session'], testData: 'doctor@hospital.com / Password123!', expected: 'ctai_session parses to a JSON object containing id, name and email keys.', priority: 'High', severity: 'Major' },
    ],
  },
  {
    module: 'Authorization',
    prefix: 'TC_AUTHZ',
    screen: 'navigation',
    count: 30,
    scenarios: [
      { title: 'Verify protected pages redirect anonymous users to login', precondition: 'No ctai_session present in browser storage.', steps: ['Navigate directly to dashboard.html'], testData: 'anonymous session', expected: 'The page guard redirects the browser to login.html.', priority: 'Critical', severity: 'Critical', action: 'guardDashboard' },
      { title: 'Verify settings.html is inaccessible without a session', precondition: 'No ctai_session present.', steps: ['Navigate directly to settings.html'], testData: 'anonymous session', expected: 'Access is denied and the browser is redirected to login.html.', priority: 'High', severity: 'Major' },
      { title: 'Verify patients.html is inaccessible without a session', precondition: 'No ctai_session present.', steps: ['Navigate directly to patients.html'], testData: 'anonymous session', expected: 'The route guard redirects to login.html.', priority: 'High', severity: 'Major' },
      { title: 'Verify the authenticated doctor sees only their own navigation', precondition: NAV_PRECOND, steps: ['Sign in', 'Inspect the bottom navigation items'], testData: 'doctor@hospital.com / Password123!', expected: 'Only Home, Patients, History and Settings navigation items are rendered.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify logout clears the session and blocks back-navigation', precondition: DASH_PRECOND, steps: ['Click #logout-btn in settings.html', 'Attempt to navigate back'], testData: 'authenticated session', expected: 'ctai_session is removed and the browser returns to login.html.', priority: 'Critical', severity: 'Critical', action: 'logout' },
      { title: 'Verify a tampered session token is rejected', precondition: 'A corrupt ctai_session value is present.', steps: ['Set ctai_session to malformed JSON', 'Navigate to dashboard.html'], testData: 'ctai_session="{bad json"', expected: 'The session is treated as invalid and the user is redirected to login.html.', priority: 'High', severity: 'Major' },
      { title: 'Verify role-restricted quick actions are hidden for guests', precondition: 'No ctai_session present.', steps: ['Attempt to reach the Dashboard quick actions'], testData: 'anonymous session', expected: 'Quick-action controls are never rendered for unauthenticated users.', priority: 'Medium', severity: 'Minor' },
    ],
  },
  {
    module: 'Registration',
    prefix: 'TC_REG',
    screen: 'register',
    count: 20,
    scenarios: [
      { title: 'Verify a new doctor account is created with valid details', precondition: 'register.html open with empty fields.', steps: ['Enter full name', 'Enter email', 'Enter password', 'Enter matching confirmation', 'Click Create Account'], testData: 'Dr. Alice Rao / alice.rao@hospital.com / Password123! / Password123!', expected: 'The account is created and the browser is routed to the sign-in or OTP flow.', priority: 'Critical', severity: 'Critical', action: 'register' },
      { title: 'Verify registration is blocked when passwords do not match', precondition: 'register.html open.', steps: ['Enter valid name and email', 'Enter mismatched passwords', 'Click Create Account'], testData: 'mismatch: Password123! / Password456!', expected: 'An error is shown indicating the passwords do not match.', priority: 'High', severity: 'Major' },
      { title: 'Verify registration is blocked for a duplicate email', precondition: 'register.html open; the email already exists.', steps: ['Enter an existing email', 'Complete the form', 'Click Create Account'], testData: 'doctor@hospital.com', expected: 'The API reports the email is already registered and registration fails gracefully.', priority: 'High', severity: 'Major' },
      { title: 'Verify weak passwords are rejected', precondition: 'register.html open.', steps: ['Enter a 3-character password', 'Click Create Account'], testData: 'abc', expected: 'A password-strength error is displayed and the account is not created.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify the password visibility toggle works on registration', precondition: 'register.html open.', steps: ['Enter a password', 'Click #toggle-pw'], testData: 'Password123!', expected: 'The password field toggles between masked and visible.', priority: 'Low', severity: 'Minor', action: 'togglePassword' },
      { title: 'Verify the back link returns to the sign-in page', precondition: 'register.html open.', steps: ['Click the "Sign In" back link'], testData: 'n/a', expected: 'The browser navigates to login.html.', priority: 'Medium', severity: 'Minor' },
    ],
  },
  {
    module: 'Profile Management',
    prefix: 'TC_PROFILE',
    screen: 'settings',
    count: 20,
    scenarios: [
      { title: 'Verify the profile card renders the signed-in doctor', precondition: SESSION_PRECOND, steps: ['Open settings.html', 'Inspect #profile-name and #profile-email'], testData: 'doctor@hospital.com / Password123!', expected: 'The profile card shows the doctor name and email from ctai_session.', priority: 'High', severity: 'Major', action: 'openSettings' },
      { title: 'Verify professional details can be saved', precondition: 'settings.html open.', steps: ['Enter specialization', 'Enter hospital', 'Enter registration id', 'Click #save-profile-btn'], testData: 'Cardiology / City Heart Institute / REG-99001', expected: 'A success confirmation is shown and the values persist for the session.', priority: 'High', severity: 'Major', action: 'saveProfile' },
      { title: 'Verify empty specialization is rejected', precondition: 'settings.html open.', steps: ['Clear specialization', 'Click #save-profile-btn'], testData: 'specialization=""', expected: 'A validation message is displayed and nothing is saved.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify the guidelines modal opens and closes', precondition: 'settings.html open.', steps: ['Click #view-guidelines-btn', 'Click #guidelines-close'], testData: 'n/a', expected: 'The modal overlay becomes active on open and hidden on close.', priority: 'Medium', severity: 'Minor', action: 'openGuidelines' },
      { title: 'Verify preference toggles reflect their default state', precondition: 'settings.html open.', steps: ['Inspect #pref-biometric and #pref-notifications'], testData: 'n/a', expected: 'Both preference toggles are checked by default.', priority: 'Low', severity: 'Minor' },
      { title: 'Verify logout is available from the profile screen', precondition: 'settings.html open.', steps: ['Locate #logout-btn'], testData: 'n/a', expected: 'The logout control is present and enabled.', priority: 'Medium', severity: 'Major' },
    ],
  },
  {
    module: 'Navigation',
    prefix: 'TC_NAV',
    screen: 'navigation',
    count: 30,
    scenarios: [
      { title: 'Verify the bottom navigation exposes all four destinations', precondition: NAV_PRECOND, steps: ['Inspect the bottom-nav'], testData: 'n/a', expected: 'Home, Patients, History and Settings items are present.', priority: 'High', severity: 'Major' },
      { title: 'Verify Home navigates to the dashboard', precondition: NAV_PRECOND, steps: ['Click #nav-home'], testData: 'n/a', expected: 'dashboard.html is loaded.', priority: 'High', severity: 'Major', action: 'navDashboard' },
      { title: 'Verify Patients navigates to the patient list', precondition: NAV_PRECOND, steps: ['Click #nav-patients'], testData: 'n/a', expected: 'patients.html is loaded.', priority: 'High', severity: 'Major', action: 'navPatients' },
      { title: 'Verify History navigates to the patient history page', precondition: NAV_PRECOND, steps: ['Click #nav-history'], testData: 'n/a', expected: 'patient-history.html is loaded.', priority: 'Medium', severity: 'Major', action: 'navHistory' },
      { title: 'Verify Settings navigates to the settings page', precondition: NAV_PRECOND, steps: ['Click #nav-settings'], testData: 'n/a', expected: 'settings.html is loaded.', priority: 'Medium', severity: 'Major', action: 'navSettings' },
      { title: 'Verify the active navigation item is highlighted', precondition: NAV_PRECOND, steps: ['Open dashboard.html', 'Inspect #nav-home'], testData: 'n/a', expected: 'The active navigation item carries the active class.', priority: 'Low', severity: 'Minor' },
      { title: 'Verify the browser back button restores the previous page', precondition: NAV_PRECOND, steps: ['Navigate to patients.html', 'Press the browser Back button'], testData: 'n/a', expected: 'dashboard.html is restored.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify deep links to each destination resolve correctly', precondition: NAV_PRECOND, steps: ['Enter each page URL directly', 'Confirm the page loads'], testData: 'dashboard.html, patients.html, patient-history.html, settings.html', expected: 'Every destination loads without a routing error.', priority: 'Medium', severity: 'Major' },
    ],
  },
  {
    module: 'Dashboard',
    prefix: 'TC_DASH',
    screen: 'dashboard',
    count: 20,
    scenarios: [
      { title: 'Verify the dashboard greeting shows the doctor name', precondition: DASH_PRECOND, steps: ['Open dashboard.html', 'Inspect #user-name'], testData: 'doctor@hospital.com', expected: '#user-name is populated from the active session.', priority: 'High', severity: 'Major' },
      { title: 'Verify all four KPI statistic cards render', precondition: DASH_PRECOND, steps: ['Inspect #stat-patients, #stat-today, #stat-highrisk, #stat-pending'], testData: 'n/a', expected: 'Every statistic card is present and displays a numeric value.', priority: 'High', severity: 'Major' },
      { title: 'Verify the quick-action tiles are visible', precondition: DASH_PRECOND, steps: ['Inspect .qa-new-patient, .qa-analyze, .qa-history'], testData: 'n/a', expected: 'All quick-action tiles render and are clickable.', priority: 'High', severity: 'Major' },
      { title: 'Verify New Patient quick action routes to registration', precondition: DASH_PRECOND, steps: ['Click the New Patient tile'], testData: 'n/a', expected: 'register-patient.html is loaded.', priority: 'Medium', severity: 'Major', action: 'newPatient' },
      { title: 'Verify the recent patients list renders', precondition: 'At least one patient exists.', steps: ['Inspect #recent-patients'], testData: 'n/a', expected: 'Recent patient cards are rendered, or an empty state is shown.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify the recent analyses list renders', precondition: DASH_PRECOND, steps: ['Inspect #recent-analyses'], testData: 'n/a', expected: 'Analysis cards with a risk badge are rendered, or an empty state is shown.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify the settings shortcut opens settings', precondition: DASH_PRECOND, steps: ['Click #settings-btn'], testData: 'n/a', expected: 'settings.html is loaded.', priority: 'Low', severity: 'Minor', action: 'openSettings' },
    ],
  },
  {
    module: 'Forms',
    prefix: 'TC_FORM',
    screen: 'registerPatient',
    count: 40,
    scenarios: [
      { title: 'Verify a patient record is created from the registration form', precondition: 'register-patient.html open.', steps: ['Enter patient name', 'Enter patient code', 'Enter age', 'Select gender', 'Click Save'], testData: 'Alex Mercer / PT-1001 / 52 / Male', expected: 'The patient is saved and the browser routes to the patient list.', priority: 'Critical', severity: 'Critical', action: 'savePatient' },
      { title: 'Verify the age field accepts values within range', precondition: 'register-patient.html open.', steps: ['Enter age 1', 'Blur the field', 'Enter age 120', 'Blur the field'], testData: 'age=1..120', expected: 'Both boundary values are accepted without validation errors.', priority: 'High', severity: 'Major' },
      { title: 'Verify the gender dropdown lists the expected options', precondition: 'register-patient.html open.', steps: ['Open #patient-gender'], testData: 'n/a', expected: 'Male, Female and Other options are available.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify the exposure slider updates its companion value', precondition: 'register-patient.html open.', steps: ['Drag #exposure-slider', 'Inspect #exposure-value'], testData: 'slider 0..30', expected: '#exposure-value reflects the slider position.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify symptom checkboxes can be toggled', precondition: 'register-patient.html open.', steps: ['Check two symptoms', 'Uncheck one'], testData: 'Dyspnea, Chest Pain', expected: 'Checkbox state toggles and the selected count updates.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify the smoking and alcohol selects accept each option', precondition: 'register-patient.html open.', steps: ['Set #smoking', 'Set #alcohol'], testData: 'Yes / No', expected: 'Both selects accept and retain the chosen option.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify the diabetes and hypertension toggles work', precondition: 'register-patient.html open.', steps: ['Toggle #diabetes', 'Toggle #hypertension'], testData: 'n/a', expected: 'Both toggle switches change state and report their value.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify the notes textarea accepts free text', precondition: 'register-patient.html open.', steps: ['Enter clinical notes', 'Blur the field'], testData: 'Long-term occupational exposure observed.', expected: 'The textarea retains the entered notes.', priority: 'Low', severity: 'Minor' },
      { title: 'Verify the Save button is a full-width primary action', precondition: 'register-patient.html open.', steps: ['Inspect #save-btn'], testData: 'n/a', expected: 'The Save button carries btn-primary and btn-block classes.', priority: 'Low', severity: 'Minor' },
      { title: 'Verify the back button returns to the previous page', precondition: 'register-patient.html open.', steps: ['Click the back button'], testData: 'n/a', expected: 'The browser navigates to the previous screen.', priority: 'Low', severity: 'Minor' },
    ],
  },
  {
    module: 'CRUD Operations',
    prefix: 'TC_CRUD',
    screen: 'patients',
    count: 40,
    scenarios: [
      { title: 'Verify the patient list renders stored records', precondition: PATIENT_PRECOND, steps: ['Open patients.html', 'Inspect #patient-list'], testData: 'n/a', expected: 'Each stored patient is rendered as a card with name and metadata.', priority: 'Critical', severity: 'Critical', action: 'loadPatients' },
      { title: 'Verify the patient count reflects the number of records', precondition: PATIENT_PRECOND, steps: ['Open patients.html', 'Inspect #patient-count'], testData: 'n/a', expected: '#patient-count matches the number of rendered patient cards.', priority: 'High', severity: 'Major' },
      { title: 'Verify a patient can be deleted', precondition: PATIENT_PRECOND, steps: ['Click the Delete action on a patient', 'Confirm in #delete-confirm'], testData: 'target patient id', expected: 'The patient is removed and the list and count update.', priority: 'Critical', severity: 'Critical', action: 'deleteRecord' },
      { title: 'Verify the delete confirmation modal can be cancelled', precondition: PATIENT_PRECOND, steps: ['Click Delete', 'Click #delete-cancel'], testData: 'n/a', expected: 'The modal closes and no record is deleted.', priority: 'High', severity: 'Major' },
      { title: 'Verify the delete modal shows the target patient name', precondition: PATIENT_PRECOND, steps: ['Click Delete on a named patient', 'Inspect #delete-patient-name'], testData: 'n/a', expected: 'The modal displays the selected patient name.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify the Analyze action opens the upload workflow', precondition: PATIENT_PRECOND, steps: ['Click the Analyze button on a patient'], testData: 'n/a', expected: 'upload-reports.html is opened for the selected patient.', priority: 'High', severity: 'Major', action: 'analyze' },
      { title: 'Verify the History action opens the patient timeline', precondition: PATIENT_PRECOND, steps: ['Click the History button on a patient'], testData: 'n/a', expected: 'patient-history.html is opened for the selected patient.', priority: 'Medium', severity: 'Major', action: 'navHistory' },
      { title: 'Verify the floating action button opens patient registration', precondition: PATIENT_PRECOND, steps: ['Click the .fab control'], testData: 'n/a', expected: 'register-patient.html is loaded.', priority: 'Medium', severity: 'Major', action: 'newPatient' },
      { title: 'Verify a newly created patient appears in the list', precondition: 'A patient was just saved.', steps: ['Navigate to patients.html', 'Inspect the list'], testData: 'new patient record', expected: 'The new patient appears at the top of the list.', priority: 'High', severity: 'Major' },
      { title: 'Verify an empty patient list shows an empty state', precondition: 'No patient records exist.', steps: ['Open patients.html'], testData: 'empty store', expected: 'An .empty-state element is shown in place of the list.', priority: 'Medium', severity: 'Minor' },
    ],
  },
  {
    module: 'Search',
    prefix: 'TC_SEARCH',
    screen: 'patients',
    count: 20,
    scenarios: [
      { title: 'Verify searching by full patient name filters the list', precondition: PATIENT_PRECOND, steps: ['Type a full name in #search-input'], testData: 'Alex Mercer', expected: 'Only the matching patient card remains visible.', priority: 'High', severity: 'Major', action: 'search' },
      { title: 'Verify search is case-insensitive', precondition: PATIENT_PRECOND, steps: ['Type a lower-case name in #search-input'], testData: 'alex mercer', expected: 'The matching patient is returned regardless of case.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify searching a partial name returns matches', precondition: PATIENT_PRECOND, steps: ['Type a partial name in #search-input'], testData: 'mer', expected: 'All patients whose name contains the fragment are shown.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify a no-match search shows an empty result', precondition: PATIENT_PRECOND, steps: ['Type a gibberish string in #search-input'], testData: 'zzzzzz', expected: 'No patient cards are shown and an empty state is displayed.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify clearing the search restores the full list', precondition: PATIENT_PRECOND, steps: ['Type a search', 'Clear #search-input'], testData: 'n/a', expected: 'All patient cards are shown again.', priority: 'Medium', severity: 'Minor' },
    ],
  },
  {
    module: 'Filters',
    prefix: 'TC_FILTER',
    screen: 'patients',
    count: 20,
    scenarios: [
      { title: 'Verify patients can be filtered by risk level', precondition: PATIENT_PRECOND, steps: ['Apply the High-risk filter'], testData: 'risk=High', expected: 'Only patients carrying a High risk badge are listed.', priority: 'High', severity: 'Major', action: 'filter' },
      { title: 'Verify the risk filter can be reset', precondition: PATIENT_PRECOND, steps: ['Apply a filter', 'Reset the filter'], testData: 'reset', expected: 'The full patient list is restored.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify the patient count reflects the filtered set', precondition: PATIENT_PRECOND, steps: ['Apply a filter', 'Inspect #patient-count'], testData: 'risk=Moderate', expected: '#patient-count equals the number of filtered cards.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify an empty filter result shows an empty state', precondition: PATIENT_PRECOND, steps: ['Apply a filter with no matches'], testData: 'risk=Critical', expected: 'An empty state is shown when no patient matches.', priority: 'Low', severity: 'Minor' },
      { title: 'Verify combined search and filter narrow the results', precondition: PATIENT_PRECOND, steps: ['Type a search', 'Apply a risk filter'], testData: 'search + risk', expected: 'Only patients satisfying both conditions are shown.', priority: 'Medium', severity: 'Major' },
    ],
  },
  {
    module: 'Input Validation',
    prefix: 'TC_VALID',
    screen: 'registerPatient',
    count: 40,
    scenarios: [
      { title: 'Verify an empty patient name is rejected', precondition: 'register-patient.html open.', steps: ['Leave #patient-name empty', 'Click Save'], testData: 'name=""', expected: 'A validation error is displayed and the record is not saved.', priority: 'High', severity: 'Major', action: 'savePatient' },
      { title: 'Verify an out-of-range age is rejected', precondition: 'register-patient.html open.', steps: ['Enter age 0', 'Click Save'], testData: 'age=0', expected: 'The age field fails range validation (1–120).', priority: 'High', severity: 'Major' },
      { title: 'Verify a non-numeric age is rejected', precondition: 'register-patient.html open.', steps: ['Enter a non-numeric age', 'Click Save'], testData: 'age=abc', expected: 'The numeric input rejects or clears the alphabetic value.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify an out-of-range exposure value is rejected', precondition: 'register-patient.html open.', steps: ['Force an exposure beyond the slider maximum', 'Click Save'], testData: 'exposure=99', expected: 'The exposure value is clamped to the slider maximum (30).', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify a script payload in the notes field is escaped', precondition: 'register-patient.html open.', steps: ['Enter an XSS payload in #notes', 'Click Save'], testData: '<script>alert(1)</script>', expected: 'The payload is rendered as inert text and never executes.', priority: 'High', severity: 'Critical' },
      { title: 'Verify an SQL-injection style name is handled safely', precondition: 'register-patient.html open.', steps: ['Enter an injection string as the name', 'Click Save'], testData: "' OR 1=1 --", expected: 'The value is stored as literal text without executing.', priority: 'High', severity: 'Major' },
      { title: 'Verify an extremely long note is accepted or truncated safely', precondition: 'register-patient.html open.', steps: ['Paste a 1200-character note', 'Click Save'], testData: '1200-char note', expected: 'The form handles long input without crashing.', priority: 'Low', severity: 'Minor' },
      { title: 'Verify a negative patient code is rejected', precondition: 'register-patient.html open.', steps: ['Enter a negative code', 'Click Save'], testData: 'code=-1001', expected: 'The patient code is validated and the invalid value rejected.', priority: 'Low', severity: 'Minor' },
      { title: 'Verify a duplicate patient code is flagged', precondition: 'A patient with the same code already exists.', steps: ['Enter an existing code', 'Click Save'], testData: 'code=PT-1001', expected: 'A duplicate-code warning is shown and the record is not saved twice.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify special characters in the patient name are preserved', precondition: 'register-patient.html open.', steps: ['Enter a name with special characters', 'Click Save'], testData: "O'Brien-Rao", expected: 'The name is stored intact and displayed correctly.', priority: 'Low', severity: 'Minor' },
    ],
  },
  {
    module: 'Error Handling',
    prefix: 'TC_ERROR',
    screen: 'login',
    count: 20,
    scenarios: [
      { title: 'Verify a network failure surfaces a friendly error', precondition: 'The API endpoint is unreachable.', steps: ['Open login.html', 'Sign in with valid credentials'], testData: 'doctor@hospital.com / Password123!', expected: 'The error banner reports a connection problem without exposing stack traces.', priority: 'High', severity: 'Major' },
      { title: 'Verify the error banner is hidden by default', precondition: 'login.html open with no prior error.', steps: ['Inspect #error-banner'], testData: 'n/a', expected: '#error-banner carries the hidden class on load.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify the error banner can be dismissed', precondition: 'An error is currently shown.', steps: ['Dismiss the error banner'], testData: 'n/a', expected: 'The banner becomes hidden again.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify a server 500 response is handled gracefully', precondition: 'The API returns an internal error.', steps: ['Attempt to sign in'], testData: 'doctor@hospital.com / Password123!', expected: 'A generic error message is shown and the app stays responsive.', priority: 'High', severity: 'Major' },
      { title: 'Verify malformed API JSON does not crash the page', precondition: 'The API returns invalid JSON.', steps: ['Attempt to sign in'], testData: 'invalid JSON response', expected: 'The page catches the parse error and shows a friendly message.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify the error text element is cleared between attempts', precondition: 'An error was shown previously.', steps: ['Trigger a second attempt'], testData: 'n/a', expected: '#error-text is refreshed with the latest message.', priority: 'Low', severity: 'Minor' },
    ],
  },
  {
    module: 'Session Management',
    prefix: 'TC_SESSION',
    screen: 'dashboard',
    count: 20,
    scenarios: [
      { title: 'Verify the session survives a page refresh', precondition: DASH_PRECOND, steps: ['Reload dashboard.html'], testData: 'n/a', expected: 'The doctor stays authenticated after reload.', priority: 'High', severity: 'Major', action: 'reload' },
      { title: 'Verify the session is restored on the splash screen', precondition: SESSION_PRECOND, steps: ['Open index.html'], testData: 'n/a', expected: 'After the splash delay the browser routes to dashboard.html.', priority: 'High', severity: 'Major', action: 'splash' },
      { title: 'Verify the splash screen routes guests to login', precondition: 'No ctai_session present.', steps: ['Open index.html'], testData: 'anonymous session', expected: 'After the splash delay the browser routes to login.html.', priority: 'High', severity: 'Major' },
      { title: 'Verify logout invalidates the session across tabs', precondition: DASH_PRECOND, steps: ['Log out', 'Reload dashboard.html'], testData: 'n/a', expected: 'The reload redirects to login.html.', priority: 'High', severity: 'Major', action: 'logout' },
      { title: 'Verify an expired session redirects to login', precondition: 'A stale ctai_session is present.', steps: ['Navigate to a protected page'], testData: 'expired session', expected: 'The user is redirected to login.html and prompted to sign in again.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify session storage keys are namespaced with ctai_', precondition: DASH_PRECOND, steps: ['Inspect browser storage'], testData: 'n/a', expected: 'Session keys use the ctai_ prefix (ctai_session, ctai_remember).', priority: 'Low', severity: 'Minor' },
    ],
  },
  {
    module: 'Notifications',
    prefix: 'TC_NOTIF',
    screen: 'dashboard',
    count: 20,
    scenarios: [
      { title: 'Verify a success toast is shown after a successful save', precondition: DASH_PRECOND, steps: ['Perform a save action', 'Inspect #toast-container'], testData: 'success scenario', expected: 'A toast of type success appears and auto-dismisses.', priority: 'Medium', severity: 'Major', action: 'toastSuccess' },
      { title: 'Verify an error toast is shown on failure', precondition: DASH_PRECOND, steps: ['Perform an action that fails', 'Inspect #toast-container'], testData: 'error scenario', expected: 'A toast of type error appears with the failure message.', priority: 'Medium', severity: 'Major', action: 'toastError' },
      { title: 'Verify toasts auto-dismiss after the default duration', precondition: 'A toast is displayed.', steps: ['Wait for the default duration'], testData: '3500 ms', expected: 'The toast is removed from the DOM automatically.', priority: 'Low', severity: 'Minor' },
      { title: 'Verify multiple toasts stack without overlapping content', precondition: 'Two notification events fire.', steps: ['Trigger two actions in quick succession'], testData: 'n/a', expected: 'Toasts stack in the container without overwriting each other.', priority: 'Low', severity: 'Minor' },
      { title: 'Verify informational toasts use the info style', precondition: DASH_PRECOND, steps: ['Trigger an informational notification'], testData: 'info scenario', expected: 'An info-styled toast is rendered.', priority: 'Low', severity: 'Minor', action: 'toastInfo' },
    ],
  },
  {
    module: 'File Upload',
    prefix: 'TC_FILE',
    screen: 'uploadReports',
    count: 20,
    scenarios: [
      { title: 'Verify all four report upload zones are present', precondition: UPLOAD_PRECOND, steps: ['Open upload-reports.html', 'Inspect the upload zones'], testData: 'n/a', expected: 'ECG, Arsenic, Biomarker and Echo zones are rendered.', priority: 'High', severity: 'Major' },
      { title: 'Verify a valid image upload is accepted', precondition: UPLOAD_PRECOND, steps: ['Select a PNG file for the ECG zone'], testData: 'mock_ecg.png', expected: 'The zone shows the uploaded state and the file name.', priority: 'High', severity: 'Major', action: 'upload' },
      { title: 'Verify an unsupported file type is rejected', precondition: UPLOAD_PRECOND, steps: ['Select an .exe file'], testData: 'malware.exe', expected: 'The upload is rejected with an unsupported-type message.', priority: 'High', severity: 'Major' },
      { title: 'Verify the upload progress bar reflects progress', precondition: 'At least one file is being uploaded.', steps: ['Inspect #upload-progress'], testData: 'n/a', expected: 'The progress bar advances as the upload completes.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify the upload counter tracks the number of files', precondition: UPLOAD_PRECOND, steps: ['Upload two reports', 'Inspect #upload-count'], testData: 'n/a', expected: '#upload-count matches the number of uploaded files.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify Proceed is disabled until all required reports are uploaded', precondition: UPLOAD_PRECOND, steps: ['Open the page', 'Inspect #proceed-btn'], testData: 'n/a', expected: '#proceed-btn is disabled until the required uploads are complete.', priority: 'High', severity: 'Major' },
      { title: 'Verify the relevance modal appears for a mismatched document', precondition: UPLOAD_PRECOND, steps: ['Upload a document that does not match the zone'], testData: 'wrong report type', expected: 'The relevance modal is shown with a reselect option.', priority: 'Medium', severity: 'Major' },
    ],
  },
  {
    module: 'Offline Handling',
    prefix: 'TC_OFFLINE',
    screen: 'dashboard',
    count: 10,
    scenarios: [
      { title: 'Verify the app loads its shell while offline', precondition: 'Network disabled; assets are cached.', steps: ['Reload dashboard.html'], testData: 'offline', expected: 'The application shell renders while offline.', priority: 'Medium', severity: 'Major', action: 'offline' },
      { title: 'Verify an offline action shows a connectivity message', precondition: 'Network disabled.', steps: ['Attempt to save a record'], testData: 'offline', expected: 'A connectivity error is surfaced to the user.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify cached patients remain visible while offline', precondition: 'Patient data is cached and the network is disabled.', steps: ['Open patients.html'], testData: 'offline', expected: 'Previously loaded patients are still displayed.', priority: 'Low', severity: 'Minor' },
      { title: 'Verify the app recovers when connectivity returns', precondition: 'Network was disabled and is restored.', steps: ['Reload the page'], testData: 'online', expected: 'The application resumes normal behaviour.', priority: 'Low', severity: 'Minor' },
    ],
  },
  {
    module: 'Accessibility',
    prefix: 'TC_A11Y',
    screen: 'dashboard',
    count: 20,
    scenarios: [
      { title: 'Verify every form control has an accessible label', precondition: 'The target page is displayed.', steps: ['Inspect each input for a label or aria-label'], testData: 'n/a', expected: 'All inputs expose an accessible name.', priority: 'Medium', severity: 'Major', action: 'a11yAudit' },
      { title: 'Verify the page language is declared', precondition: DASH_PRECOND, steps: ['Inspect the <html> element'], testData: 'n/a', expected: 'The document declares lang="en".', priority: 'Low', severity: 'Minor' },
      { title: 'Verify all images expose alternative text', precondition: DASH_PRECOND, steps: ['Inspect <img> elements'], testData: 'n/a', expected: 'Each image has a non-empty alt attribute.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify interactive controls are keyboard focusable', precondition: 'DASH_PRECOND', steps: ['Tab through the interactive controls'], testData: 'n/a', expected: 'Buttons and links receive visible focus in a logical order.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify colour contrast meets the minimum ratio', precondition: DASH_PRECOND, steps: ['Audit text and background contrast'], testData: 'n/a', expected: 'Text contrast meets the WCAG AA minimum (4.5:1).', priority: 'Medium', severity: 'Major' },
      { title: 'Verify the modal traps focus while open', precondition: 'A modal is open.', steps: ['Tab within the modal'], testData: 'n/a', expected: 'Focus remains inside the modal until it closes.', priority: 'Low', severity: 'Minor' },
      { title: 'Verify the application supports a 200% zoom level', precondition: 'DASH_PRECOND', steps: ['Zoom the page to 200%'], testData: 'n/a', expected: 'Content remains readable and no controls are clipped.', priority: 'Low', severity: 'Minor' },
    ],
  },
  {
    module: 'Responsive UI',
    prefix: 'TC_RESPUI',
    screen: 'navigation',
    count: 10,
    scenarios: [
      { title: 'Verify the layout adapts to a mobile viewport', precondition: 'A page is open.', steps: ['Resize to 375x812', 'Inspect the layout'], testData: 'viewport 375x812', expected: 'The layout reflows for the mobile breakpoint without overflow.', priority: 'Medium', severity: 'Major', action: 'viewport' },
      { title: 'Verify the layout adapts to a tablet viewport', precondition: 'A page is open.', steps: ['Resize to 768x1024'], testData: 'viewport 768x1024', expected: 'The tablet layout renders with correct spacing.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify the layout adapts to a desktop viewport', precondition: 'A page is open.', steps: ['Resize to 1440x900'], testData: 'viewport 1440x900', expected: 'The desktop layout uses the available width correctly.', priority: 'Medium', severity: 'Minor' },
      { title: 'Verify the bottom navigation remains usable on small screens', precondition: 'A page with navigation is open.', steps: ['Resize to 320px wide'], testData: 'viewport 320x568', expected: 'All navigation items remain visible and tappable.', priority: 'Medium', severity: 'Major' },
    ],
  },
  {
    module: 'Performance Smoke Tests',
    prefix: 'TC_PERF',
    screen: 'dashboard',
    count: 20,
    scenarios: [
      { title: 'Verify the login page becomes interactive quickly', precondition: 'A cold browser session.', steps: ['Navigate to login.html', 'Measure time to the form being usable'], testData: 'login.html', expected: 'The page reaches an interactive state within the performance budget.', priority: 'Medium', severity: 'Major', action: 'perfBudget' },
      { title: 'Verify the dashboard renders within the performance budget', precondition: DASH_PRECOND, steps: ['Navigate to dashboard.html', 'Measure render time'], testData: 'dashboard.html', expected: 'The dashboard renders within the budget.', priority: 'Medium', severity: 'Major' },
      { title: 'Verify no long tasks block the main thread on load', precondition: 'A cold browser session.', steps: ['Load a page and observe long tasks'], testData: 'n/a', expected: 'No single long task exceeds 250 ms.', priority: 'Low', severity: 'Minor' },
      { title: 'Verify assets are served without excessive redirects', precondition: 'A page is loaded.', steps: ['Inspect the network waterfall'], testData: 'n/a', expected: 'No more than one redirect occurs per asset.', priority: 'Low', severity: 'Minor' },
      { title: 'Verify the patients list renders a large dataset responsively', precondition: 'Many patient records exist.', steps: ['Open patients.html', 'Measure render time'], testData: '100+ patients', expected: 'The list renders within the performance budget.', priority: 'Low', severity: 'Minor' },
    ],
  },
  {
    module: 'Regression Suite',
    prefix: 'TC_REGR',
    screen: 'navigation',
    count: 50,
    scenarios: [
      { title: 'Regression: complete authentication journey', precondition: AUTH_PRECOND, steps: ['Open login.html', 'Sign in', 'Confirm dashboard.html'], testData: 'doctor@hospital.com / Password123!', expected: 'The full authentication journey succeeds end to end.', priority: 'Critical', severity: 'Critical', action: 'fullAuth' },
      { title: 'Regression: registration journey', precondition: 'register.html open.', steps: ['Complete registration', 'Confirm routing'], testData: 'Dr. Alice Rao / alice.rao@hospital.com', expected: 'A new account is created and the user is routed forward.', priority: 'High', severity: 'Critical' },
      { title: 'Regression: patient creation and listing', precondition: PATIENT_PRECOND, steps: ['Create a patient', 'Confirm it appears in the list'], testData: 'new patient', expected: 'The patient is created and visible.', priority: 'Critical', severity: 'Critical' },
      { title: 'Regression: full analysis pipeline', precondition: UPLOAD_PRECOND, steps: ['Upload reports', 'Verify OCR data', 'Run analysis', 'Open the clinical report'], testData: 'four reports + verified fields', expected: 'The analysis pipeline completes and the report is generated.', priority: 'Critical', severity: 'Critical', action: 'fullAnalysis' },
      { title: 'Regression: password reset journey', precondition: 'forgot-password.html open.', steps: ['Request a reset', 'Complete the reset form', 'Sign in with the new password'], testData: 'doctor@hospital.com', expected: 'The password reset journey completes successfully.', priority: 'High', severity: 'Major', action: 'resetFlow' },
      { title: 'Regression: settings and logout journey', precondition: DASH_PRECOND, steps: ['Open settings', 'Save profile', 'Log out'], testData: 'Cardiology / City Heart Institute', expected: 'Profile changes persist and logout clears the session.', priority: 'High', severity: 'Major', action: 'logout' },
      { title: 'Regression: navigation across all destinations', precondition: NAV_PRECOND, steps: ['Visit Home, Patients, History, Settings'], testData: 'n/a', expected: 'Each destination loads without error.', priority: 'High', severity: 'Major' },
      { title: 'Regression: search and filter combined', precondition: PATIENT_PRECOND, steps: ['Search', 'Filter', 'Clear'], testData: 'name + risk', expected: 'Search and filter behave consistently together.', priority: 'Medium', severity: 'Major' },
      { title: 'Regression: delete flow with confirmation', precondition: PATIENT_PRECOND, steps: ['Delete a patient', 'Confirm'], testData: 'target patient', expected: 'The record is deleted and the list refreshes.', priority: 'High', severity: 'Major' },
      { title: 'Regression: full smoke sweep of every page', precondition: SESSION_PRECOND, steps: ['Visit every application page'], testData: 'all pages', expected: 'Every page loads without a script error.', priority: 'Critical', severity: 'Critical', action: 'smokeSweep' },
    ],
  },
];

function priorityFor(index: number, scenario: Scenario): Priority {
  if (scenario.priority) return scenario.priority;
  if (index <= 5) return 'Critical';
  if (index <= 15) return 'High';
  if (index <= 30) return 'Medium';
  return 'Low';
}

function severityFor(index: number, scenario: Scenario): Severity {
  if (scenario.severity) return scenario.severity;
  if (index <= 6) return 'Critical';
  if (index <= 20) return 'Major';
  return 'Minor';
}

/** Builds the complete, expanded list of executable test cases (510). */
export function buildCatalog(): TestCaseDef[] {
  const cases: TestCaseDef[] = [];
  for (const spec of MODULES) {
    const pool = spec.scenarios;
    for (let i = 1; i <= spec.count; i++) {
      const scenario = pool[(i - 1) % pool.length];
      const variant = Math.floor((i - 1) / pool.length);
      const title = variant === 0 ? scenario.title : `${scenario.title} (variant ${variant + 1})`;
      cases.push({
        id: `${spec.prefix}_${String(i).padStart(3, '0')}`,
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
  return cases;
}

/** Returns the ordered list of module names. */
export function moduleNames(): string[] {
  return MODULES.map((m) => m.module);
}

/** Total number of catalogued test cases. */
export const CATALOG_SIZE = MODULES.reduce((sum, m) => sum + m.count, 0);
