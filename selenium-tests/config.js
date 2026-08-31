/**
 * CardioTox AI — Selenium E2E Test Suite Configuration
 */
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const loginPageUrl = `file://${path.join(rootDir, 'login.html').replace(/\\/g, '/')}`;
const dashboardUrl = `file://${path.join(rootDir, 'dashboard.html').replace(/\\/g, '/')}`;

module.exports = {
  baseUrl: process.env.BASE_URL || loginPageUrl,
  dashboardUrl: process.env.DASHBOARD_URL || dashboardUrl,
  browser: process.env.BROWSER || 'chrome', // 'chrome' | 'firefox' | 'edge'
  headless: process.env.HEADLESS !== 'false', // Default to true in headless environments
  implicitWaitMs: 5000,
  explicitWaitMs: 10000,
  testUsers: {
    validDoctor: {
      email: 'doctor@hospital.com',
      password: 'Password123!',
      name: 'Dr. Sarah Jenkins'
    },
    invalidUser: {
      email: 'wrong@hospital.com',
      password: 'WrongPassword999'
    },
    unregisteredEmail: {
      email: 'nonexistent@hospital.com',
      password: 'Password123!'
    }
  }
};
