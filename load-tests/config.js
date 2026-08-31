/**
 * CardioTox AI — Load & Baseline Performance Test Configuration
 */
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const loginPageUrl = `file://${path.join(rootDir, 'login.html').replace(/\\/g, '/')}`;
const dashboardUrl = `file://${path.join(rootDir, 'dashboard.html').replace(/\\/g, '/')}`;

module.exports = {
  // Baseline load test requirements
  virtualUsers: 100,          // 100 virtual users concurrently
  durationSeconds: 60,        // 1 minute continuous run
  targetEndpoints: [
    { name: 'Login Page UI', url: process.env.LOGIN_URL || loginPageUrl, weight: 40 },
    { name: 'Dashboard Page UI', url: process.env.DASHBOARD_URL || dashboardUrl, weight: 30 },
    { name: 'API Login Endpoint', url: 'http://localhost/cardiotox_api/login.php', method: 'POST', weight: 15 },
    { name: 'API Patients Endpoint', url: 'http://localhost/cardiotox_api/patients.php', method: 'GET', weight: 15 }
  ],
  sla: {
    maxAvgResponseTimeMs: 300,  // Target average < 300ms (e.g. 250ms target)
    maxResponseTimeMs: 2000,   // Target max < 2000ms
    minRps: 100,                // Target > 100 requests per second
    maxErrorRatePct: 1.0       // Target < 1.0% error rate
  }
};
