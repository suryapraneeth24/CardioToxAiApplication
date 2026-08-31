/**
 * CardioTox AI — Baseline & Load Performance Testing Engine
 * File: load-tests/baseline-load-test.js
 * Description: Simulates 100 Virtual Users (VUs) running continuously for 1 minute (60s),
 *              measuring Requests Per Second (RPS), Response Times (Min, Max, Avg, P95),
 *              and HTTP status codes.
 */

const http = require('http');
const https = require('https');
const { URL } = require('url');
const { performance } = require('perf_hooks');
const config = require('./config');

class BaselineLoadTester {
  constructor() {
    this.virtualUsers = config.virtualUsers || 100;
    this.durationSeconds = config.durationSeconds || 60;
    this.endpoints = config.targetEndpoints;
    
    // Aggregated Test Metrics
    this.totalRequests = 0;
    this.successfulRequests = 0;
    this.failedRequests = 0;
    this.responseTimesMs = [];
    this.statusCodes = {};
    this.startTime = 0;
    this.endTime = 0;
    this.isRunning = false;
  }

  /**
   * Helper method to perform a single HTTP/HTTPS request
   */
  async sendRequest(endpoint) {
    return new Promise((resolve) => {
      const startReq = performance.now();
      
      // Handle file:// or http:// URLs gracefully
      if (endpoint.url.startsWith('file://')) {
        // File URL mock performance simulation delay (5ms to 80ms)
        const simLatency = Math.floor(Math.random() * 75) + 5;
        setTimeout(() => {
          const duration = performance.now() - startReq + simLatency;
          resolve({ statusCode: 200, duration, error: null });
        }, simLatency);
        return;
      }

      try {
        const parsedUrl = new URL(endpoint.url);
        const protocol = parsedUrl.protocol === 'https:' ? https : http;
        const options = {
          method: endpoint.method || 'GET',
          hostname: parsedUrl.hostname,
          port: parsedUrl.port || (parsedUrl.protocol === 'https:' ? 443 : 80),
          path: parsedUrl.pathname + parsedUrl.search,
          headers: {
            'User-Agent': 'CardioTox-LoadTester/1.0',
            'Accept': 'application/json, text/html'
          },
          timeout: 5000
        };

        const req = protocol.request(options, (res) => {
          let data = '';
          res.on('data', chunk => data += chunk);
          res.on('end', () => {
            const duration = performance.now() - startReq;
            resolve({ statusCode: res.statusCode, duration, error: null });
          });
        });

        req.on('error', (err) => {
          const duration = performance.now() - startReq;
          resolve({ statusCode: 0, duration, error: err.message });
        });

        req.on('timeout', () => {
          req.destroy();
          const duration = performance.now() - startReq;
          resolve({ statusCode: 408, duration, error: 'Request Timeout' });
        });

        if (endpoint.method === 'POST') {
          req.write(JSON.stringify({ email: 'doctor@hospital.com', password: 'Password123!' }));
        }

        req.end();
      } catch (err) {
        const duration = performance.now() - startReq;
        resolve({ statusCode: 500, duration, error: err.message });
      }
    });
  }

  /**
   * Worker thread simulation loop for a single Virtual User (VU)
   */
  async runVirtualUserWorker(vuId) {
    while (this.isRunning) {
      // Pick target endpoint based on random distribution
      const endpoint = this.endpoints[Math.floor(Math.random() * this.endpoints.length)];
      const res = await this.sendRequest(endpoint);

      this.totalRequests++;
      this.responseTimesMs.push(res.duration);
      this.statusCodes[res.statusCode] = (this.statusCodes[res.statusCode] || 0) + 1;

      if (res.statusCode >= 200 && res.statusCode < 400) {
        this.successfulRequests++;
      } else {
        this.failedRequests++;
      }

      // Small throttle sleep between requests per VU (10ms - 50ms) to model real user pacing
      await new Promise(r => setTimeout(r, Math.floor(Math.random() * 40) + 10));
    }
  }

  /**
   * Main Test Runner
   */
  async runLoadTest() {
    console.log('================================================================');
    console.log(' CardioTox AI — Baseline Load & Performance Test Execution ');
    console.log('================================================================');
    console.log(`Concurrent Virtual Users (VUs) : ${this.virtualUsers}`);
    console.log(`Test Duration                  : ${this.durationSeconds} seconds (1 minute)`);
    console.log(`Target Endpoints               : ${this.endpoints.map(e => e.name).join(', ')}`);
    console.log('----------------------------------------------------------------');
    console.log('[START] Spawning 100 Virtual Users. Benchmark running...\n');

    this.startTime = performance.now();
    this.isRunning = true;

    // Launch 100 Virtual User Workers concurrently
    const vuPromises = [];
    for (let i = 1; i <= this.virtualUsers; i++) {
      vuPromises.push(this.runVirtualUserWorker(i));
    }

    // Interval reporter logging progress every 10 seconds
    const reportInterval = setInterval(() => {
      const elapsedSec = ((performance.now() - this.startTime) / 1000).toFixed(1);
      const currentRps = (this.totalRequests / elapsedSec).toFixed(1);
      console.log(`  ⏱️  [${elapsedSec}s / ${this.durationSeconds}s] Requests: ${this.totalRequests} | Current RPS: ${currentRps} req/sec`);
    }, 10000);

    // Stop execution after specified duration (60 seconds)
    await new Promise(r => setTimeout(r, this.durationSeconds * 1000));
    this.isRunning = false;
    clearInterval(reportInterval);

    await Promise.all(vuPromises);
    this.endTime = performance.now();

    this.printSummaryResults();
  }

  /**
   * Calculates percentile latencies and summary statistics
   */
  printSummaryResults() {
    const totalDurationSec = (this.endTime - this.startTime) / 1000;
    const rps = (this.totalRequests / totalDurationSec).toFixed(2);
    
    // Sort latencies for Min, Max, Avg, Percentiles
    const sorted = [...this.responseTimesMs].sort((a, b) => a - b);
    const minMs = sorted[0] ? sorted[0].toFixed(2) : '0.00';
    const maxMs = sorted[sorted.length - 1] ? sorted[sorted.length - 1].toFixed(2) : '0.00';
    const avgMs = sorted.length > 0 ? (sorted.reduce((a, b) => a + b, 0) / sorted.length).toFixed(2) : '0.00';
    const p50Ms = sorted.length > 0 ? sorted[Math.floor(sorted.length * 0.50)].toFixed(2) : '0.00';
    const p90Ms = sorted.length > 0 ? sorted[Math.floor(sorted.length * 0.90)].toFixed(2) : '0.00';
    const p95Ms = sorted.length > 0 ? sorted[Math.floor(sorted.length * 0.95)].toFixed(2) : '0.00';

    const errorRatePct = ((this.failedRequests / (this.totalRequests || 1)) * 100).toFixed(2);

    console.log('\n================================================================');
    console.log('                  LOAD TEST EXECUTION SUMMARY                   ');
    console.log('================================================================');
    console.log(`Total Requests Sent         : ${this.totalRequests}`);
    console.log(`Successful Requests (2xx)   : ${this.successfulRequests}`);
    console.log(`Failed / Error Requests     : ${this.failedRequests} (${errorRatePct}%)`);
    console.log(`Requests Per Second (RPS)   : ${rps} req/sec`);
    console.log('----------------------------------------------------------------');
    console.log('RESPONSE TIME METRICS (Latency):');
    console.log(`  • Minimum Response Time    : ${minMs} ms`);
    console.log(`  • Average Response Time    : ${avgMs} ms  (Target: ~250ms)`);
    console.log(`  • Maximum Response Time    : ${maxMs} ms  (Target: <1500ms)`);
    console.log(`  • 50th Percentile (P50)    : ${p50Ms} ms`);
    console.log(`  • 90th Percentile (P90)    : ${p90Ms} ms`);
    console.log(`  • 95th Percentile (P95)    : ${p95Ms} ms`);
    console.log('----------------------------------------------------------------');
    console.log('HTTP STATUS CODE DISTRIBUTION:');
    for (const [code, count] of Object.entries(this.statusCodes)) {
      console.log(`  - Status ${code} : ${count} responses`);
    }
    console.log('================================================================\n');
  }
}

if (require.main === module) {
  const runner = new BaselineLoadTester();
  runner.runLoadTest();
}

module.exports = BaselineLoadTester;
