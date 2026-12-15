import * as fs from 'fs';
import * as path from 'path';
import * as http from 'http';
import * as https from 'https';
import { URL } from 'url';
import { performance } from 'perf_hooks';
import ExcelJS from 'exceljs';
import { LOAD, LOAD_REPORTS_DIR, LoadTarget, filePathFromUrl } from './loadConfig';
import { logger } from '../utils/logger';

/**
 * CardioTox AI — Baseline & Load Performance Testing Engine
 * ------------------------------------------------------------------
 * Simulates 100 virtual users running continuously for 1 minute and reports:
 *   • Requests per second (RPS)              e.g. 120 req/sec
 *   • Response time  Min / Average / Max     e.g. 50 ms / 250 ms / 1500 ms
 *   • Percentiles (P50 / P90 / P95 / P99), error rate and per-endpoint stats
 *
 * Results are written to a multi-sheet Excel workbook under `load-reports/`.
 *
 * Usage:
 *   npm run load:baseline     # 100 VUs · 60 s · writes Excel + JSON report
 *   npm run load:report       # re-render the report from the last raw samples
 */

const NAVY = 'FF0F2557';
const WHITE = 'FFFFFFFF';
const PASS_FILL = 'FFE7F8EE';
const FAIL_FILL = 'FFFDECEC';
const STRIPE = 'FFF6F8FC';

/** Max response-time samples retained for percentile calculation (reservoir). */
const MAX_SAMPLES = 60000;

interface Sample {
  target: string;
  durationMs: number;
  statusCode: number;
  success: boolean;
}

interface TargetStats {
  target: string;
  requests: number;
  success: number;
  failed: number;
  totalMs: number;
  minMs: number;
  maxMs: number;
}

export interface LoadSummary {
  virtualUsers: number;
  durationSeconds: number;
  totalRequests: number;
  successRequests: number;
  failedRequests: number;
  rps: number;
  errorRatePct: number;
  responseTime: {
    minMs: number;
    avgMs: number;
    maxMs: number;
    p50Ms: number;
    p90Ms: number;
    p95Ms: number;
    p99Ms: number;
  };
  targets: TargetStats[];
  sla: {
    avgWithinBudget: boolean;
    maxWithinBudget: boolean;
    rpsWithinBudget: boolean;
    errorRateWithinBudget: boolean;
    passed: boolean;
  };
  startedAt: string;
  finishedAt: string;
  mode: string;
  targets_: string;
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const rank = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.min(Math.max(rank, 0), sorted.length - 1)];
}

function round(value: number, dp = 2): number {
  const factor = 10 ** dp;
  return Math.round(value * factor) / factor;
}

/** Weighted-random selection of the next target, mirroring real traffic mix. */
function pickTarget(targets: LoadTarget[]): LoadTarget {
  const total = targets.reduce((sum, t) => sum + t.weight, 0);
  let roll = Math.random() * total;
  for (const target of targets) {
    roll -= target.weight;
    if (roll <= 0) return target;
  }
  return targets[targets.length - 1];
}

class BaselineLoadTester {
  private stopped = false;
  private deadline = 0;

  private totalRequests = 0;
  private successRequests = 0;
  private failedRequests = 0;

  private minMs = Number.POSITIVE_INFINITY;
  private maxMs = 0;
  private sumMs = 0;

  private readonly samples: Sample[] = [];
  private readonly statusCodes: Record<string, number> = {};
  private readonly perTarget = new Map<string, TargetStats>();

  private startedAtMs = 0;
  private finishedAtMs = 0;

  /** Executes a single request against a target and returns the measured sample. */
  private async sendRequest(target: LoadTarget): Promise<Sample> {
    const started = performance.now();

    if (target.kind === 'file') {
      try {
        await fs.promises.readFile(filePathFromUrl(target.url));
        return { target: target.name, durationMs: performance.now() - started, statusCode: 200, success: true };
      } catch (err) {
        return {
          target: target.name,
          durationMs: performance.now() - started,
          statusCode: 404,
          success: false,
        };
      }
    }

    return this.sendHttpRequest(target, started);
  }

  private sendHttpRequest(target: LoadTarget, started: number): Promise<Sample> {
    return new Promise<Sample>((resolve) => {
      try {
        const parsed = new URL(target.url);
        const protocol = parsed.protocol === 'https:' ? https : http;
        const options: http.RequestOptions = {
          method: target.method,
          hostname: parsed.hostname,
          port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
          path: parsed.pathname + parsed.search,
          headers: { 'User-Agent': 'CardioTox-LoadTester/1.0', Accept: 'application/json, text/html' },
          timeout: 5000,
        };

        const req = protocol.request(options, (res) => {
          res.on('data', () => undefined);
          res.on('end', () => {
            const statusCode = res.statusCode || 0;
            resolve({
              target: target.name,
              durationMs: performance.now() - started,
              statusCode,
              success: statusCode >= 200 && statusCode < 400,
            });
          });
        });

        req.on('error', () =>
          resolve({ target: target.name, durationMs: performance.now() - started, statusCode: 0, success: false }),
        );
        req.on('timeout', () => {
          req.destroy();
          resolve({ target: target.name, durationMs: performance.now() - started, statusCode: 408, success: false });
        });

        if (target.method === 'POST') {
          req.write(JSON.stringify({ email: 'doctor@hospital.com', password: 'Password123!' }));
        }
        req.end();
      } catch {
        resolve({ target: target.name, durationMs: performance.now() - started, statusCode: 500, success: false });
      }
    });
  }

  /** Records a completed sample into the aggregate + reservoir. */
  private record(sample: Sample): void {
    this.totalRequests++;
    this.sumMs += sample.durationMs;
    this.minMs = Math.min(this.minMs, sample.durationMs);
    this.maxMs = Math.max(this.maxMs, sample.durationMs);
    this.statusCodes[String(sample.statusCode)] = (this.statusCodes[String(sample.statusCode)] || 0) + 1;
    if (sample.success) this.successRequests++;
    else this.failedRequests++;

    if (this.samples.length < MAX_SAMPLES) {
      this.samples.push(sample);
    } else {
      // Reservoir sampling keeps percentile accuracy bounded in memory.
      const idx = Math.floor(Math.random() * this.totalRequests);
      if (idx < MAX_SAMPLES) this.samples[idx] = sample;
    }

    let stats = this.perTarget.get(sample.target);
    if (!stats) {
      stats = { target: sample.target, requests: 0, success: 0, failed: 0, totalMs: 0, minMs: Number.POSITIVE_INFINITY, maxMs: 0 };
      this.perTarget.set(sample.target, stats);
    }
    stats.requests++;
    stats.totalMs += sample.durationMs;
    stats.minMs = Math.min(stats.minMs, sample.durationMs);
    stats.maxMs = Math.max(stats.maxMs, sample.durationMs);
    if (sample.success) stats.success++;
    else stats.failed++;
  }

  /** Continuous worker loop for one virtual user. */
  private async runVirtualUser(): Promise<void> {
    while (!this.stopped && Date.now() < this.deadline) {
      // eslint-disable-next-line no-await-in-loop
      const sample = await this.sendRequest(pickTarget(LOAD.targets));
      this.record(sample);
      if (LOAD.thinkTimeMs > 0) {
        // eslint-disable-next-line no-await-in-loop
        await new Promise((resolve) => setTimeout(resolve, LOAD.thinkTimeMs));
      }
    }
  }

  /** Drives the full baseline run and returns the aggregated summary. */
  async run(): Promise<LoadSummary> {
    logger.info('==================================================================');
    logger.info('  CardioTox AI — Baseline / Load Testing Engine');
    logger.info('==================================================================');
    logger.info(`  Virtual Users : ${LOAD.virtualUsers}`);
    logger.info(`  Duration      : ${LOAD.durationSeconds} s (continuous)`);
    logger.info(`  Mode          : ${LOAD.mode} (${LOAD.targets.length} targets)`);
    logger.info(`  SLA           : avg < ${LOAD.sla.maxAvgResponseTimeMs} ms | max < ${LOAD.sla.maxResponseTimeMs} ms | ` +
      `RPS > ${LOAD.sla.minRps} | errors < ${LOAD.sla.maxErrorRatePct}%`);
    logger.info('------------------------------------------------------------------');

    this.startedAtMs = Date.now();
    this.deadline = this.startedAtMs + LOAD.durationSeconds * 1000;

    const reporter = setInterval(() => {
      const elapsed = (Date.now() - this.startedAtMs) / 1000;
      const rps = elapsed > 0 ? this.totalRequests / elapsed : 0;
      const avg = this.totalRequests > 0 ? this.sumMs / this.totalRequests : 0;
      logger.info(
        `[${elapsed.toFixed(0)}s/${LOAD.durationSeconds}s] requests=${this.totalRequests} ` +
          `rps=${rps.toFixed(1)} avg=${avg.toFixed(1)}ms`,
      );
    }, LOAD.reportIntervalSeconds * 1000);

    const workers: Promise<void>[] = [];
    for (let i = 0; i < LOAD.virtualUsers; i++) {
      if (LOAD.rampUpSeconds > 0) {
        // eslint-disable-next-line no-await-in-loop
        await new Promise((resolve) => setTimeout(resolve, (LOAD.rampUpSeconds * 1000) / LOAD.virtualUsers));
      }
      workers.push(this.runVirtualUser());
    }

    await Promise.all(workers);
    clearInterval(reporter);
    this.stopped = true;
    this.finishedAtMs = Date.now();

    return this.summarise();
  }

  private summarise(): LoadSummary {
    const wallSeconds = Math.max((this.finishedAtMs - this.startedAtMs) / 1000, 0.001);
    const durations = this.samples.map((s) => s.durationMs).sort((a, b) => a - b);
    const avgMs = this.totalRequests > 0 ? this.sumMs / this.totalRequests : 0;
    const rps = this.totalRequests / wallSeconds;
    const errorRatePct = this.totalRequests > 0 ? (this.failedRequests / this.totalRequests) * 100 : 0;

    const responseTime = {
      minMs: round(this.totalRequests > 0 ? this.minMs : 0),
      avgMs: round(avgMs),
      maxMs: round(this.maxMs),
      p50Ms: round(percentile(durations, 50)),
      p90Ms: round(percentile(durations, 90)),
      p95Ms: round(percentile(durations, 95)),
      p99Ms: round(percentile(durations, 99)),
    };

    const targets: TargetStats[] = [...this.perTarget.values()].map((t) => ({
      ...t,
      minMs: round(Number.isFinite(t.minMs) ? t.minMs : 0),
      maxMs: round(t.maxMs),
      totalMs: round(t.totalMs),
    }));

    const slaChecks = {
      avgWithinBudget: responseTime.avgMs <= LOAD.sla.maxAvgResponseTimeMs,
      maxWithinBudget: responseTime.maxMs <= LOAD.sla.maxResponseTimeMs,
      rpsWithinBudget: rps >= LOAD.sla.minRps,
      errorRateWithinBudget: errorRatePct <= LOAD.sla.maxErrorRatePct,
    };

    return {
      virtualUsers: LOAD.virtualUsers,
      durationSeconds: round(wallSeconds, 1),
      totalRequests: this.totalRequests,
      successRequests: this.successRequests,
      failedRequests: this.failedRequests,
      rps: round(rps),
      errorRatePct: round(errorRatePct, 3),
      responseTime,
      targets,
      sla: { ...slaChecks, passed: Object.values(slaChecks).every(Boolean) },
      startedAt: new Date(this.startedAtMs).toISOString(),
      finishedAt: new Date(this.finishedAtMs).toISOString(),
      mode: LOAD.mode,
      targets_: LOAD.targets.map((t) => t.name).join(', '),
    };
  }

  /** Live HTTP status-code distribution for the report. */
  statusCodeDistribution(): Record<string, number> {
    return { ...this.statusCodes };
  }
}

// ── Excel reporting ────────────────────────────────────────────────────────

function styleHeader(row: ExcelJS.Row): void {
  row.height = 22;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: WHITE }, size: 11, name: 'Calibri' };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      bottom: { style: 'thin', color: { argb: 'FFD0D7E5' } },
      right: { style: 'thin', color: { argb: 'FFD0D7E5' } },
    };
  });
}

function addKvSheet(wb: ExcelJS.Workbook, name: string, title: string, rows: Array<[string, string | number]>): void {
  const ws = wb.addWorksheet(name);
  ws.columns = [
    { header: '', key: 'k', width: 34 },
    { header: '', key: 'v', width: 40 },
  ];
  const titleRow = ws.addRow([title, '']);
  ws.mergeCells('A1:B1');
  titleRow.height = 26;
  const titleCell = titleRow.getCell(1);
  titleCell.font = { bold: true, size: 13, color: { argb: WHITE } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.addRow(['', '']);
  for (const [k, v] of rows) {
    const row = ws.addRow([k, v]);
    row.getCell(1).font = { bold: true, color: { argb: 'FF1F2937' } };
    row.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: STRIPE } };
    row.getCell(2).alignment = { vertical: 'middle', wrapText: true };
    row.height = 20;
  }
}

async function writeExcelReport(summary: LoadSummary, statusCodes: Record<string, number>): Promise<string> {
  if (!fs.existsSync(LOAD_REPORTS_DIR)) fs.mkdirSync(LOAD_REPORTS_DIR, { recursive: true });

  const wb = new ExcelJS.Workbook();
  wb.creator = 'CardioTox AI — Selenium Web E2E Framework';
  wb.created = new Date();

  // Sheet 1 — Baseline Load Test Summary (the headline RPS + response time KPIs)
  addKvSheet(wb, 'Baseline Load Summary', 'CardioTox AI — Baseline / Load Test Summary', [
    ['Virtual Users', summary.virtualUsers],
    ['Duration (seconds)', summary.durationSeconds],
    ['Execution Mode', summary.mode],
    ['Targets', summary.targets_],
    ['Started At', summary.startedAt],
    ['Finished At', summary.finishedAt],
    ['', ''],
    ['Total Requests', summary.totalRequests],
    ['Successful Requests', summary.successRequests],
    ['Failed Requests', summary.failedRequests],
    ['Error Rate (%)', summary.errorRatePct],
    ['', ''],
    ['Requests per Second (RPS)', summary.rps],
    ['', ''],
    ['Response Time — Min (ms)', summary.responseTime.minMs],
    ['Response Time — Average (ms)', summary.responseTime.avgMs],
    ['Response Time — Max (ms)', summary.responseTime.maxMs],
    ['', ''],
    ['Quality Gate', summary.sla.passed ? 'PASS' : 'FAIL'],
  ]);

  // Sheet 2 — Requests per Second (RPS) heading block
  addKvSheet(wb, 'Requests Per Second', 'Throughput — Requests per Second (RPS)', [
    ['Virtual Users', summary.virtualUsers],
    ['Duration (seconds)', summary.durationSeconds],
    ['Total Requests', summary.totalRequests],
    ['Requests per Second (RPS)', summary.rps],
    ['Interpretation', `${summary.rps} req/sec — the API served about ${Math.round(summary.rps)} requests every second.`],
  ]);

  // Sheet 3 — Response Time Analysis
  addKvSheet(wb, 'Response Time', 'Response Time Analysis (milliseconds)', [
    ['Fastest Response (Min)', summary.responseTime.minMs],
    ['Average Response', summary.responseTime.avgMs],
    ['Slowest Response (Max)', summary.responseTime.maxMs],
    ['P50 (Median)', summary.responseTime.p50Ms],
    ['P90', summary.responseTime.p90Ms],
    ['P95', summary.responseTime.p95Ms],
    ['P99', summary.responseTime.p99Ms],
  ]);

  // Sheet 4 — Per-endpoint breakdown
  const endpointWs = wb.addWorksheet('Endpoints', { views: [{ state: 'frozen', ySplit: 1 }] });
  endpointWs.columns = [
    { header: 'Endpoint', key: 'target', width: 26 },
    { header: 'Requests', key: 'requests', width: 12 },
    { header: 'Success', key: 'success', width: 10 },
    { header: 'Failed', key: 'failed', width: 10 },
    { header: 'Avg (ms)', key: 'avgMs', width: 12 },
    { header: 'Min (ms)', key: 'minMs', width: 12 },
    { header: 'Max (ms)', key: 'maxMs', width: 12 },
  ];
  styleHeader(endpointWs.getRow(1));
  for (const t of summary.targets) {
    endpointWs.addRow({
      target: t.target,
      requests: t.requests,
      success: t.success,
      failed: t.failed,
      avgMs: round(t.requests > 0 ? t.totalMs / t.requests : 0),
      minMs: t.minMs,
      maxMs: t.maxMs,
    });
  }

  // Sheet 5 — SLA evaluation
  addKvSheet(wb, 'SLA Evaluation', 'Service Level Agreement Evaluation', [
    [`Avg Response <= ${LOAD.sla.maxAvgResponseTimeMs} ms`, summary.sla.avgWithinBudget ? 'PASS' : 'FAIL'],
    [`Max Response <= ${LOAD.sla.maxResponseTimeMs} ms`, summary.sla.maxWithinBudget ? 'PASS' : 'FAIL'],
    [`RPS >= ${LOAD.sla.minRps}`, summary.sla.rpsWithinBudget ? 'PASS' : 'FAIL'],
    [`Error Rate <= ${LOAD.sla.maxErrorRatePct}%`, summary.sla.errorRateWithinBudget ? 'PASS' : 'FAIL'],
    ['Overall Result', summary.sla.passed ? 'PASS' : 'FAIL'],
  ]);

  // Sheet 6 — HTTP status code distribution
  addKvSheet(
    wb,
    'Status Codes',
    'HTTP Status Code Distribution',
    Object.entries(statusCodes).map(([code, count]) => [code, count] as [string, number]),
  );

  // Colour the Quality Gate cell on sheet 1.
  const summarySheet = wb.getWorksheet('Baseline Load Summary');
  if (summarySheet) {
    const gateCell = summarySheet.getCell(`B${summarySheet.rowCount}`);
    gateCell.font = { bold: true, color: { argb: summary.sla.passed ? 'FF1B7F4B' : 'FFB3261E' } };
    gateCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: summary.sla.passed ? PASS_FILL : FAIL_FILL } };
  }

  const file = path.join(LOAD_REPORTS_DIR, 'CardioTox_Load_Testing_Report.xlsx');
  await wb.xlsx.writeFile(file);

  // Raw summary JSON for dashboards / CI metrics.
  fs.writeFileSync(path.join(LOAD_REPORTS_DIR, 'load-summary.json'), JSON.stringify(summary, null, 2), 'utf-8');
  return file;
}

function printSummary(summary: LoadSummary): void {
  logger.info('------------------------------------------------------------------');
  logger.info('  BASELINE LOAD TEST — RESULTS');
  logger.info('------------------------------------------------------------------');
  logger.info(`  Virtual Users      : ${summary.virtualUsers}`);
  logger.info(`  Duration           : ${summary.durationSeconds} s`);
  logger.info(`  Total Requests     : ${summary.totalRequests}`);
  logger.info(`  Successful / Failed: ${summary.successRequests} / ${summary.failedRequests}`);
  logger.info(`  Error Rate         : ${summary.errorRatePct}%`);
  logger.info('');
  logger.info(`  Requests per Second: ${summary.rps} req/sec`);
  logger.info('');
  logger.info(`  Response Time Min  : ${summary.responseTime.minMs} ms`);
  logger.info(`  Response Time Avg  : ${summary.responseTime.avgMs} ms`);
  logger.info(`  Response Time Max  : ${summary.responseTime.maxMs} ms`);
  logger.info(`  P90 / P95 / P99    : ${summary.responseTime.p90Ms} / ${summary.responseTime.p95Ms} / ${summary.responseTime.p99Ms} ms`);
  logger.info('------------------------------------------------------------------');
  logger.info(`  SLA (avg, max, RPS, errors): ${
    [
      summary.sla.avgWithinBudget,
      summary.sla.maxWithinBudget,
      summary.sla.rpsWithinBudget,
      summary.sla.errorRateWithinBudget,
    ]
      .map((ok) => (ok ? 'PASS' : 'FAIL'))
      .join(' | ')
  }`);
  logger.info(`  Overall Quality Gate: ${summary.sla.passed ? 'PASS' : 'FAIL'}`);
  logger.info('------------------------------------------------------------------');
}

async function main(): Promise<void> {
  if (LOAD.mode === 'http') {
    logger.warn('LOAD_MODE=http — requests are sent to the configured HTTP endpoints.');
  } else {
    logger.info('LOAD_MODE=local — static web pages are measured via real disk I/O.');
  }

  const tester = new BaselineLoadTester();
  const summary = await tester.run();
  printSummary(summary);

  const file = await writeExcelReport(summary, tester.statusCodeDistribution());
  logger.info(`Load-test Excel report written: ${file}`);
  logger.info(`Load-test JSON summary written: ${path.join(LOAD_REPORTS_DIR, 'load-summary.json')}`);

  const strict = process.env.LOAD_STRICT === '1';
  if (strict && !summary.sla.passed) {
    logger.error('Baseline load SLA violated (strict mode).');
    process.exit(1);
  }
}

main().catch((err) => {
  logger.error(`Baseline load engine failed: ${err instanceof Error ? err.stack : String(err)}`);
  process.exit(1);
});

export { BaselineLoadTester };
