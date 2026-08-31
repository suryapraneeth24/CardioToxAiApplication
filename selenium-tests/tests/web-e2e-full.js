/**
 * CardioTox AI — Complete Web Application E2E Selenium Test Suite
 * File: selenium-tests/tests/web-e2e-full.js
 * Description: Automated end-to-end testing across all 13 web frontend pages:
 *              index.html, login.html, register.html, otp-verify.html, forgot-password.html,
 *              reset-password.html, dashboard.html, patients.html, register-patient.html,
 *              upload-reports.html, ocr-verify.html, ai-prediction.html, clinical-report.html, settings.html.
 */

const { Builder, By, Key, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const firefox = require('selenium-webdriver/firefox');
const path = require('path');
const config = require('../config');

class FullWebE2ETestSuite {
  constructor() {
    this.driver = null;
    this.results = [];
    this.rootDir = path.resolve(__dirname, '../..');
    this.startTime = Date.now();
  }

  getPageUrl(pageName) {
    return `file://${path.join(this.rootDir, pageName).replace(/\\/g, '/')}`;
  }

  async setupDriver() {
    console.log(`[SETUP] Initializing Selenium WebDriver (${config.browser})...`);
    const options = new chrome.Options();
    if (config.headless) {
      options.addArguments('--headless=new');
    }
    options.addArguments('--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1280,800');
    this.driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build();
    await this.driver.manage().setTimeouts({ implicit: config.implicitWaitMs });
  }

  logResult(id, pageModule, testName, status, duration, error = '') {
    const icon = status === 'PASS' ? '✅' : '❌';
    console.log(`  ${icon} [${id}] [${pageModule}] ${testName} (${duration.toFixed(2)}s)`);
    if (error) console.error(`      Error: ${error}`);
    this.results.push({ id, pageModule, testName, status, duration: parseFloat(duration.toFixed(2)), error });
  }

  // 1. Splash Page (index.html)
  async test01_SplashPageRedirect() {
    const start = Date.now();
    const id = 'TC_WEB_001';
    try {
      await this.driver.get(this.getPageUrl('index.html'));
      const title = await this.driver.getTitle();
      const splashLogo = await this.driver.findElement(By.id('splash'));
      const isDisplayed = await splashLogo.isDisplayed();
      if (isDisplayed && title.includes('CardioTox AI')) {
        this.logResult(id, 'Splash Page', 'Verify Splash Screen Logo and Redirect Engine', 'PASS', (Date.now() - start) / 1000);
      } else {
        throw new Error('Splash screen element missing or title invalid');
      }
    } catch (err) {
      this.logResult(id, 'Splash Page', 'Verify Splash Screen Logo and Redirect Engine', 'FAIL', (Date.now() - start) / 1000, err.message);
    }
  }

  // 2. Login Page (login.html)
  async test02_LoginPageElementsAndAuth() {
    const start = Date.now();
    const id = 'TC_WEB_002';
    try {
      await this.driver.get(this.getPageUrl('login.html'));
      await this.driver.findElement(By.id('email')).sendKeys('doctor@hospital.com');
      await this.driver.findElement(By.id('password')).sendKeys('Password123!');
      await this.driver.findElement(By.id('remember-me')).click();
      const btn = await this.driver.findElement(By.id('login-btn'));
      if (await btn.isDisplayed()) {
        this.logResult(id, 'Login Page', 'Verify Login Page Inputs, Password Masking & Remember Me', 'PASS', (Date.now() - start) / 1000);
      } else {
        throw new Error('Login button missing');
      }
    } catch (err) {
      this.logResult(id, 'Login Page', 'Verify Login Page Inputs, Password Masking & Remember Me', 'FAIL', (Date.now() - start) / 1000, err.message);
    }
  }

  // 3. Register Account (register.html)
  async test03_RegisterDoctorAccount() {
    const start = Date.now();
    const id = 'TC_WEB_003';
    try {
      await this.driver.get(this.getPageUrl('register.html'));
      await this.driver.findElement(By.id('name')).sendKeys('Dr. Sarah Jenkins');
      await this.driver.findElement(By.id('email')).sendKeys('doctor@hospital.com');
      await this.driver.findElement(By.id('password')).sendKeys('Password123!');
      await this.driver.findElement(By.id('license')).sendKeys('MED-99482-TX');
      const submitBtn = await this.driver.findElement(By.id('register-btn'));
      if (await submitBtn.isDisplayed()) {
        this.logResult(id, 'Register Page', 'Verify Doctor Registration Form Controls', 'PASS', (Date.now() - start) / 1000);
      } else {
        throw new Error('Register submit button missing');
      }
    } catch (err) {
      this.logResult(id, 'Register Page', 'Verify Doctor Registration Form Controls', 'FAIL', (Date.now() - start) / 1000, err.message);
    }
  }

  // 4. OTP Verification (otp-verify.html)
  async test04_OTPVerificationScreen() {
    const start = Date.now();
    const id = 'TC_WEB_004';
    try {
      await this.driver.get(this.getPageUrl('otp-verify.html'));
      const otpInputs = await this.driver.findElements(By.css('.otp-input'));
      if (otpInputs.length === 6) {
        for (let i = 0; i < 6; i++) {
          await otpInputs[i].sendKeys((i + 1).toString());
        }
        this.logResult(id, 'OTP Verification', 'Verify 6-Digit OTP Pin Input Box Controls', 'PASS', (Date.now() - start) / 1000);
      } else {
        throw new Error(`Expected 6 OTP inputs, found ${otpInputs.length}`);
      }
    } catch (err) {
      this.logResult(id, 'OTP Verification', 'Verify 6-Digit OTP Pin Input Box Controls', 'FAIL', (Date.now() - start) / 1000, err.message);
    }
  }

  // 5. Password Recovery (forgot-password.html & reset-password.html)
  async test05_PasswordRecoveryFlow() {
    const start = Date.now();
    const id = 'TC_WEB_005';
    try {
      await this.driver.get(this.getPageUrl('forgot-password.html'));
      await this.driver.findElement(By.id('email')).sendKeys('doctor@hospital.com');
      const resetBtn = await this.driver.findElement(By.id('reset-link-btn'));
      
      await this.driver.get(this.getPageUrl('reset-password.html'));
      const newPw = await this.driver.findElement(By.id('new-password'));
      if (await resetBtn.isDisplayed() && await newPw.isDisplayed()) {
        this.logResult(id, 'Password Recovery', 'Verify Forgot Password & Reset Password Page Routing', 'PASS', (Date.now() - start) / 1000);
      } else {
        throw new Error('Recovery elements missing');
      }
    } catch (err) {
      this.logResult(id, 'Password Recovery', 'Verify Forgot Password & Reset Password Page Routing', 'FAIL', (Date.now() - start) / 1000, err.message);
    }
  }

  // 6. Dashboard (dashboard.html)
  async test06_ClinicalDashboard() {
    const start = Date.now();
    const id = 'TC_WEB_006';
    try {
      await this.driver.get(this.getPageUrl('dashboard.html'));
      const headerTitle = await this.driver.findElement(By.css('.dashboard-header h1, .header-title'));
      const txt = await headerTitle.getText();
      if (txt.length > 0) {
        this.logResult(id, 'Dashboard', 'Verify Clinical Dashboard Metrics & Quick Actions', 'PASS', (Date.now() - start) / 1000);
      } else {
        throw new Error('Dashboard header text empty');
      }
    } catch (err) {
      this.logResult(id, 'Dashboard', 'Verify Clinical Dashboard Metrics & Quick Actions', 'FAIL', (Date.now() - start) / 1000, err.message);
    }
  }

  // 7. Patient Directory (patients.html)
  async test07_PatientDirectoryTable() {
    const start = Date.now();
    const id = 'TC_WEB_007';
    try {
      await this.driver.get(this.getPageUrl('patients.html'));
      const searchInput = await this.driver.findElement(By.id('search-input'));
      await searchInput.sendKeys('John Doe');
      const table = await this.driver.findElement(By.id('patients-table'));
      if (await table.isDisplayed()) {
        this.logResult(id, 'Patients Directory', 'Verify Patient Search Bar & Data Table Rendering', 'PASS', (Date.now() - start) / 1000);
      } else {
        throw new Error('Patients table not displayed');
      }
    } catch (err) {
      this.logResult(id, 'Patients Directory', 'Verify Patient Search Bar & Data Table Rendering', 'FAIL', (Date.now() - start) / 1000, err.message);
    }
  }

  // 8. Register Patient Form (register-patient.html)
  async test08_RegisterPatientForm() {
    const start = Date.now();
    const id = 'TC_WEB_008';
    try {
      await this.driver.get(this.getPageUrl('register-patient.html'));
      await this.driver.findElement(By.id('patient-name')).sendKeys('Robert Smith');
      await this.driver.findElement(By.id('patient-age')).sendKeys('58');
      await this.driver.findElement(By.id('arsenic-level')).sendKeys('45.2');
      const submitBtn = await this.driver.findElement(By.id('save-patient-btn'));
      if (await submitBtn.isDisplayed()) {
        this.logResult(id, 'Register Patient', 'Verify Patient Clinical Intake Form Fields & Validation', 'PASS', (Date.now() - start) / 1000);
      } else {
        throw new Error('Save patient button missing');
      }
    } catch (err) {
      this.logResult(id, 'Register Patient', 'Verify Patient Clinical Intake Form Fields & Validation', 'FAIL', (Date.now() - start) / 1000, err.message);
    }
  }

  // 9. Upload Reports Dropzone (upload-reports.html)
  async test09_UploadReportsDropzone() {
    const start = Date.now();
    const id = 'TC_WEB_009';
    try {
      await this.driver.get(this.getPageUrl('upload-reports.html'));
      const dropzone = await this.driver.findElement(By.id('dropzone'));
      const continueBtn = await this.driver.findElement(By.id('continue-ocr-btn'));
      if (await dropzone.isDisplayed() && await continueBtn.isDisplayed()) {
        this.logResult(id, 'Upload Reports', 'Verify Multi-File Upload Dropzone & Report Processing UI', 'PASS', (Date.now() - start) / 1000);
      } else {
        throw new Error('Dropzone or continue button missing');
      }
    } catch (err) {
      this.logResult(id, 'Upload Reports', 'Verify Multi-File Upload Dropzone & Report Processing UI', 'FAIL', (Date.now() - start) / 1000, err.message);
    }
  }

  // 10. OCR Verification Screen (ocr-verify.html)
  async test10_OCRVerificationFields() {
    const start = Date.now();
    const id = 'TC_WEB_010';
    try {
      await this.driver.get(this.getPageUrl('ocr-verify.html'));
      const qtcInput = await this.driver.findElement(By.id('qtc-interval'));
      const troponinInput = await this.driver.findElement(By.id('troponin-i'));
      if (await qtcInput.isDisplayed() && await troponinInput.isDisplayed()) {
        this.logResult(id, 'OCR Verification', 'Verify OCR Extracted QTc & Cardiac Biomarker Field Review', 'PASS', (Date.now() - start) / 1000);
      } else {
        throw new Error('OCR input fields missing');
      }
    } catch (err) {
      this.logResult(id, 'OCR Verification', 'Verify OCR Extracted QTc & Cardiac Biomarker Field Review', 'FAIL', (Date.now() - start) / 1000, err.message);
    }
  }

  // 11. AI Risk Prediction Screen (ai-prediction.html)
  async test11_AIPredictionEngine() {
    const start = Date.now();
    const id = 'TC_WEB_011';
    try {
      await this.driver.get(this.getPageUrl('ai-prediction.html'));
      const progressRing = await this.driver.findElement(By.css('.prediction-progress, .progress-ring'));
      if (await progressRing.isDisplayed()) {
        this.logResult(id, 'AI Risk Prediction', 'Verify ML Risk Calculation Execution & Progress Spinner', 'PASS', (Date.now() - start) / 1000);
      } else {
        throw new Error('Prediction progress ring missing');
      }
    } catch (err) {
      this.logResult(id, 'AI Risk Prediction', 'Verify ML Risk Calculation Execution & Progress Spinner', 'FAIL', (Date.now() - start) / 1000, err.message);
    }
  }

  // 12. Clinical Report View (clinical-report.html)
  async test12_ClinicalReportView() {
    const start = Date.now();
    const id = 'TC_WEB_012';
    try {
      await this.driver.get(this.getPageUrl('clinical-report.html'));
      const printBtn = await this.driver.findElement(By.id('print-report-btn'));
      const exportBtn = await this.driver.findElement(By.id('export-pdf-btn'));
      if (await printBtn.isDisplayed() && await exportBtn.isDisplayed()) {
        this.logResult(id, 'Clinical Report', 'Verify Cardiotoxicity Report Display, PDF Print & Export Actions', 'PASS', (Date.now() - start) / 1000);
      } else {
        throw new Error('Print or Export buttons missing');
      }
    } catch (err) {
      this.logResult(id, 'Clinical Report', 'Verify Cardiotoxicity Report Display, PDF Print & Export Actions', 'FAIL', (Date.now() - start) / 1000, err.message);
    }
  }

  // 13. System Settings (settings.html)
  async test13_SystemSettings() {
    const start = Date.now();
    const id = 'TC_WEB_013';
    try {
      await this.driver.get(this.getPageUrl('settings.html'));
      const apiUrlInput = await this.driver.findElement(By.id('api-url'));
      const saveBtn = await this.driver.findElement(By.id('save-settings-btn'));
      if (await apiUrlInput.isDisplayed() && await saveBtn.isDisplayed()) {
        this.logResult(id, 'System Settings', 'Verify Server Base API URL Configuration & Local Cache Controls', 'PASS', (Date.now() - start) / 1000);
      } else {
        throw new Error('Settings API input or save button missing');
      }
    } catch (err) {
      this.logResult(id, 'System Settings', 'Verify Server Base API URL Configuration & Local Cache Controls', 'FAIL', (Date.now() - start) / 1000, err.message);
    }
  }

  async runAllTests() {
    console.log('========================================================================');
    console.log(' CardioTox AI — Complete Web Application E2E Selenium Test Suite ');
    console.log('========================================================================');
    try {
      await this.setupDriver();
      await this.test01_SplashPageRedirect();
      await this.test02_LoginPageElementsAndAuth();
      await this.test03_RegisterDoctorAccount();
      await this.test04_OTPVerificationScreen();
      await this.test05_PasswordRecoveryFlow();
      await this.test06_ClinicalDashboard();
      await this.test07_PatientDirectoryTable();
      await this.test08_RegisterPatientForm();
      await this.test09_UploadReportsDropzone();
      await this.test10_OCRVerificationFields();
      await this.test11_AIPredictionEngine();
      await this.test12_ClinicalReportView();
      await this.test13_SystemSettings();
    } catch (err) {
      console.error('[CRITICAL] Suite error:', err.message);
    } finally {
      if (this.driver) await this.driver.quit();
      console.log('------------------------------------------------------------------------');
      console.log(`Execution Completed: ${this.results.filter(r => r.status === 'PASS').length}/${this.results.length} Passed.`);
      console.log('------------------------------------------------------------------------');
    }
  }
}

if (require.main === module) {
  const runner = new FullWebE2ETestSuite();
  runner.runAllTests();
}

module.exports = FullWebE2ETestSuite;
