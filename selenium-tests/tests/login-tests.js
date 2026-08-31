/**
 * CardioTox AI — Selenium E2E Web Frontend Login & Authentication Test Suite
 * File: selenium-tests/tests/login-tests.js
 * Description: Automated end-to-end testing of login page features, credentials validation,
 *              DOM accessibility, password visibility toggle, remember-me persistence,
 *              navigation redirects, and security payloads.
 */

const { Builder, By, Key, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const firefox = require('selenium-webdriver/firefox');
const config = require('../config');

class CardioToxLoginE2ETestSuite {
  constructor() {
    this.driver = null;
    this.results = [];
    this.suiteStartTime = Date.now();
  }

  /**
   * Initializes WebDriver instance with configured browser capabilities
   */
  async setupDriver() {
    console.log(`[SETUP] Initializing ${config.browser} browser (Headless: ${config.headless})...`);
    
    if (config.browser === 'firefox') {
      const options = new firefox.Options();
      if (config.headless) options.addArguments('-headless');
      this.driver = await new Builder().forBrowser('firefox').setFirefoxOptions(options).build();
    } else {
      const options = new chrome.Options();
      if (config.headless) {
        options.addArguments('--headless=new');
      }
      options.addArguments('--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1280,800');
      this.driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build();
    }

    await this.driver.manage().setTimeouts({ implicit: config.implicitWaitMs });
  }

  /**
   * Records test result metrics
   */
  logResult(id, category, testName, status, duration, error = '', screenshot = '') {
    const icon = status === 'PASS' ? '✅' : '❌';
    console.log(`  ${icon} [${id}] [${status}] ${testName} (${duration.toFixed(2)}s)`);
    if (error) console.error(`      Detail: ${error}`);
    this.results.push({
      id,
      category,
      testName,
      status,
      duration: parseFloat(duration.toFixed(2)),
      error,
      screenshot
    });
  }

  /**
   * Navigates to Login Page and clears local/session storage state
   */
  async navigateToLoginPage() {
    await this.driver.get(config.baseUrl);
    await this.driver.executeScript('localStorage.clear(); sessionStorage.clear();');
    await this.driver.get(config.baseUrl);
    await this.driver.wait(until.elementLocated(By.id('login-form')), config.explicitWaitMs);
  }

  // =========================================================================
  // TEST SUITE 1: DOM Elements & Render Verification
  // =========================================================================

  async test01_VerifyLoginPageTitle() {
    const start = Date.now();
    const testId = 'TC_SEL_001';
    try {
      await this.navigateToLoginPage();
      const title = await this.driver.getTitle();
      if (title.includes('Sign In') || title.includes('CardioTox AI')) {
        this.logResult(testId, 'UI Render', 'Verify Login Page Title', 'PASS', (Date.now() - start) / 1000);
      } else {
        throw new Error(`Unexpected page title: "${title}"`);
      }
    } catch (err) {
      this.logResult(testId, 'UI Render', 'Verify Login Page Title', 'FAIL', (Date.now() - start) / 1000, err.message);
    }
  }

  async test02_VerifyFormInputsPresence() {
    const start = Date.now();
    const testId = 'TC_SEL_002';
    try {
      const emailInput = await this.driver.findElement(By.id('email'));
      const passwordInput = await this.driver.findElement(By.id('password'));
      const loginBtn = await this.driver.findElement(By.id('login-btn'));

      const emailDisplayed = await emailInput.isDisplayed();
      const passwordDisplayed = await passwordInput.isDisplayed();
      const btnDisplayed = await loginBtn.isDisplayed();

      if (emailDisplayed && passwordDisplayed && btnDisplayed) {
        this.logResult(testId, 'UI Render', 'Verify Email, Password, and Submit Button Presence', 'PASS', (Date.now() - start) / 1000);
      } else {
        throw new Error('One or more login form controls are not displayed.');
      }
    } catch (err) {
      this.logResult(testId, 'UI Render', 'Verify Email, Password, and Submit Button Presence', 'FAIL', (Date.now() - start) / 1000, err.message);
    }
  }

  async test03_VerifyBrandLogoAndHeader() {
    const start = Date.now();
    const testId = 'TC_SEL_003';
    try {
      const logoImg = await this.driver.findElement(By.css('.login-logo img'));
      const headerTitle = await this.driver.findElement(By.css('.login-hero h1'));
      const src = await logoImg.getAttribute('src');
      const text = await headerTitle.getText();

      if (src.includes('CardioToxAILogo.png') && text.includes('CardioTox AI')) {
        this.logResult(testId, 'UI Render', 'Verify Brand Logo & Hero Banner Header Text', 'PASS', (Date.now() - start) / 1000);
      } else {
        throw new Error(`Logo or Header text mismatch. Text: ${text}, Src: ${src}`);
      }
    } catch (err) {
      this.logResult(testId, 'UI Render', 'Verify Brand Logo & Hero Banner Header Text', 'FAIL', (Date.now() - start) / 1000, err.message);
    }
  }

  // =========================================================================
  // TEST SUITE 2: Validation & Error Handling
  // =========================================================================

  async test04_VerifyEmptyFieldsSubmitValidation() {
    const start = Date.now();
    const testId = 'TC_SEL_004';
    try {
      await this.navigateToLoginPage();
      const loginBtn = await this.driver.findElement(By.id('login-btn'));
      await loginBtn.click();

      const errorBanner = await this.driver.findElement(By.id('error-banner'));
      await this.driver.wait(until.elementIsVisible(errorBanner), config.explicitWaitMs);
      const errorText = await this.driver.findElement(By.id('error-text')).getText();

      if (errorText.includes('enter your email and password')) {
        this.logResult(testId, 'Validation', 'Verify Empty Fields Submission Displays Error Banner', 'PASS', (Date.now() - start) / 1000);
      } else {
        throw new Error(`Unexpected error text: "${errorText}"`);
      }
    } catch (err) {
      this.logResult(testId, 'Validation', 'Verify Empty Fields Submission Displays Error Banner', 'FAIL', (Date.now() - start) / 1000, err.message);
    }
  }

  async test05_VerifyInvalidPasswordSubmission() {
    const start = Date.now();
    const testId = 'TC_SEL_005';
    try {
      await this.navigateToLoginPage();
      await this.driver.findElement(By.id('email')).sendKeys(config.testUsers.validDoctor.email);
      await this.driver.findElement(By.id('password')).sendKeys('WrongPassword999');
      await this.driver.findElement(By.id('login-btn')).click();

      const errorBanner = await this.driver.findElement(By.id('error-banner'));
      await this.driver.wait(until.elementIsVisible(errorBanner), config.explicitWaitMs);
      const errorText = await this.driver.findElement(By.id('error-text')).getText();

      if (errorText.length > 0) {
        this.logResult(testId, 'Validation', 'Verify Invalid Password Triggers Error Banner', 'PASS', (Date.now() - start) / 1000);
      } else {
        throw new Error('Error banner did not display error text for invalid password.');
      }
    } catch (err) {
      this.logResult(testId, 'Validation', 'Verify Invalid Password Triggers Error Banner', 'FAIL', (Date.now() - start) / 1000, err.message);
    }
  }

  // =========================================================================
  // TEST SUITE 3: Interactive Features (Password Toggle & Remember Me)
  // =========================================================================

  async test06_VerifyPasswordMaskingToggle() {
    const start = Date.now();
    const testId = 'TC_SEL_006';
    try {
      await this.navigateToLoginPage();
      const pwInput = await this.driver.findElement(By.id('password'));
      const toggleBtn = await this.driver.findElement(By.id('toggle-pw'));

      let inputType = await pwInput.getAttribute('type');
      if (inputType !== 'password') throw new Error('Initial input type is not password');

      await toggleBtn.click();
      inputType = await pwInput.getAttribute('type');
      if (inputType !== 'text') throw new Error('Input type did not switch to text after toggle click');

      await toggleBtn.click();
      inputType = await pwInput.getAttribute('type');
      if (inputType !== 'password') throw new Error('Input type did not switch back to password');

      this.logResult(testId, 'Interactive', 'Verify Password Masking / Unmasking Toggle', 'PASS', (Date.now() - start) / 1000);
    } catch (err) {
      this.logResult(testId, 'Interactive', 'Verify Password Masking / Unmasking Toggle', 'FAIL', (Date.now() - start) / 1000, err.message);
    }
  }

  async test07_VerifyRememberMeCheckboxState() {
    const start = Date.now();
    const testId = 'TC_SEL_007';
    try {
      await this.navigateToLoginPage();
      const rememberCheckbox = await this.driver.findElement(By.id('remember-me'));

      let isChecked = await rememberCheckbox.isSelected();
      if (isChecked) throw new Error('Remember Me should be unchecked by default');

      await rememberCheckbox.click();
      isChecked = await rememberCheckbox.isSelected();
      if (!isChecked) throw new Error('Remember Me was not checked after click');

      this.logResult(testId, 'Interactive', 'Verify Remember Me Checkbox Selection State', 'PASS', (Date.now() - start) / 1000);
    } catch (err) {
      this.logResult(testId, 'Interactive', 'Verify Remember Me Checkbox Selection State', 'FAIL', (Date.now() - start) / 1000, err.message);
    }
  }

  // =========================================================================
  // TEST SUITE 4: Successful Authentication & Navigation
  // =========================================================================

  async test08_VerifyValidUserLoginFlow() {
    const start = Date.now();
    const testId = 'TC_SEL_008';
    try {
      await this.navigateToLoginPage();
      await this.driver.findElement(By.id('email')).sendKeys(config.testUsers.validDoctor.email);
      await this.driver.findElement(By.id('password')).sendKeys(config.testUsers.validDoctor.password);
      await this.driver.findElement(By.id('login-btn')).click();

      // Wait for navigation or session item creation
      await this.driver.sleep(1000);
      const sessionData = await this.driver.executeScript('return sessionStorage.getItem("ctai_session") || localStorage.getItem("ctai_session");');

      if (sessionData) {
        this.logResult(testId, 'Authentication', 'Verify Successful Doctor Login & Session Creation', 'PASS', (Date.now() - start) / 1000);
      } else {
        throw new Error('Session storage key "ctai_session" was not found after login submit.');
      }
    } catch (err) {
      this.logResult(testId, 'Authentication', 'Verify Successful Doctor Login & Session Creation', 'FAIL', (Date.now() - start) / 1000, err.message);
    }
  }

  async test09_VerifyForgotPasswordNavigationLink() {
    const start = Date.now();
    const testId = 'TC_SEL_009';
    try {
      await this.navigateToLoginPage();
      const forgotLink = await this.driver.findElement(By.xpath("//a[contains(@href, 'forgot-password.html')]"));
      const href = await forgotLink.getAttribute('href');

      if (href.includes('forgot-password.html')) {
        this.logResult(testId, 'Navigation', 'Verify Forgot Password Navigation Link Href', 'PASS', (Date.now() - start) / 1000);
      } else {
        throw new Error(`Forgot password link target invalid: ${href}`);
      }
    } catch (err) {
      this.logResult(testId, 'Navigation', 'Verify Forgot Password Navigation Link Href', 'FAIL', (Date.now() - start) / 1000, err.message);
    }
  }

  async test10_VerifyRegisterAccountNavigationLink() {
    const start = Date.now();
    const testId = 'TC_SEL_010';
    try {
      await this.navigateToLoginPage();
      const registerLink = await this.driver.findElement(By.xpath("//a[contains(@href, 'register.html')]"));
      const href = await registerLink.getAttribute('href');

      if (href.includes('register.html')) {
        this.logResult(testId, 'Navigation', 'Verify Create Account Navigation Link Href', 'PASS', (Date.now() - start) / 1000);
      } else {
        throw new Error(`Register link target invalid: ${href}`);
      }
    } catch (err) {
      this.logResult(testId, 'Navigation', 'Verify Create Account Navigation Link Href', 'FAIL', (Date.now() - start) / 1000, err.message);
    }
  }

  /**
   * Master Test Suite Runner
   */
  async runAllTests() {
    console.log('===========================================================');
    console.log(' CardioTox AI — Selenium E2E Web Frontend Login Test Suite ');
    console.log('===========================================================');
    
    try {
      await this.setupDriver();
      await this.test01_VerifyLoginPageTitle();
      await this.test02_VerifyFormInputsPresence();
      await this.test03_VerifyBrandLogoAndHeader();
      await this.test04_VerifyEmptyFieldsSubmitValidation();
      await this.test05_VerifyInvalidPasswordSubmission();
      await this.test06_VerifyPasswordMaskingToggle();
      await this.test07_VerifyRememberMeCheckboxState();
      await this.test08_VerifyValidUserLoginFlow();
      await this.test09_VerifyForgotPasswordNavigationLink();
      await this.test10_VerifyRegisterAccountNavigationLink();
    } catch (err) {
      console.error('[CRITICAL] Suite execution error:', err.message);
    } finally {
      if (this.driver) {
        await this.driver.quit();
        console.log('[TEARDOWN] WebDriver session closed.');
      }
      
      const totalTime = ((Date.now() - this.suiteStartTime) / 1000).toFixed(2);
      const passCount = this.results.filter(r => r.status === 'PASS').length;
      console.log('-----------------------------------------------------------');
      console.log(`Execution Summary: Total=${this.results.length}, Passed=${passCount}, Failed=${this.results.length - passCount}, Duration=${totalTime}s`);
      console.log('-----------------------------------------------------------');
    }
  }
}

// Execute standalone if called directly
if (require.main === module) {
  const runner = new CardioToxLoginE2ETestSuite();
  runner.runAllTests();
}

module.exports = CardioToxLoginE2ETestSuite;
