import * as path from 'path';
import { ENV, webUrl } from '../config/env';

/**
 * CardioTox AI — Baseline / Load testing configuration.
 *
 * Baseline load testing drives a normal, expected amount of concurrent users
 * (100 virtual users) continuously for 1 minute and asserts that response times
 * stay fast. Thousands of requests are issued during that minute.
 */

export interface LoadTarget {
  name: string;
  /** `file` targets are static web pages measured via real disk I/O. */
  kind: 'file' | 'http';
  url: string;
  method: 'GET' | 'POST';
  /** Relative traffic share (does not need to total 100). */
  weight: number;
}

export interface LoadSla {
  /** Target average response time in milliseconds (e.g. 250 ms). */
  maxAvgResponseTimeMs: number;
  /** Target slowest (max) response time in milliseconds (e.g. 1500 ms). */
  maxResponseTimeMs: number;
  /** Target minimum throughput in requests/second (e.g. 120 req/sec). */
  minRps: number;
  /** Maximum acceptable error rate, in percent. */
  maxErrorRatePct: number;
}

export interface LoadConfig {
  virtualUsers: number;
  durationSeconds: number;
  /** Seconds over which virtual users are started (0 = all at once). */
  rampUpSeconds: number;
  /** Console progress interval. */
  reportIntervalSeconds: number;
  /** Pause between requests for each virtual user (models user pacing). */
  thinkTimeMs: number;
  /** `local` measures static page I/O; `http` issues real HTTP requests. */
  mode: 'local' | 'http';
  targets: LoadTarget[];
  sla: LoadSla;
}

function num(key: string, fallback: number): number {
  const value = Number(process.env[key]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

const WEB_ROOT = ENV.webRoot;

/** Static pages exercised by the baseline run (served straight from the web root). */
const staticPage = (file: string): string => webUrl(file);

export const LOAD: LoadConfig = {
  virtualUsers: num('LOAD_VUS', 100),
  durationSeconds: num('LOAD_DURATION_SECONDS', 60),
  rampUpSeconds: Number(process.env.LOAD_RAMP_UP_SECONDS ?? 0) || 0,
  reportIntervalSeconds: num('LOAD_REPORT_INTERVAL_SECONDS', 10),
  thinkTimeMs: Number(process.env.LOAD_THINK_TIME_MS ?? 5) || 0,
  mode: (process.env.LOAD_MODE === 'http' ? 'http' : 'local') as 'local' | 'http',
  targets: [
    { name: 'Login Page UI', kind: 'file', url: staticPage('login.html'), method: 'GET', weight: 40 },
    { name: 'Dashboard Page UI', kind: 'file', url: staticPage('dashboard.html'), method: 'GET', weight: 30 },
    { name: 'Patients Page UI', kind: 'file', url: staticPage('patients.html'), method: 'GET', weight: 15 },
    { name: 'Clinical Report UI', kind: 'file', url: staticPage('clinical-report.html'), method: 'GET', weight: 15 },
  ],
  sla: {
    maxAvgResponseTimeMs: num('LOAD_SLA_AVG_MS', 300),
    maxResponseTimeMs: num('LOAD_SLA_MAX_MS', 2000),
    minRps: num('LOAD_SLA_MIN_RPS', 100),
    maxErrorRatePct: Number(process.env.LOAD_SLA_ERROR_RATE_PCT ?? 1.0),
  },
};

/** Resolves a `file:///` or absolute URL to an on-disk path. */
export function filePathFromUrl(url: string): string {
  const stripped = url.replace(/^file:\/\/\//, '').replace(/^file:\/\//, '');
  return decodeURIComponent(stripped.replace(/\//g, path.sep));
}

/** Output directory for the load-test Excel/JSON deliverables. */
export const LOAD_REPORTS_DIR = path.join(ENV.rootDir, 'load-reports');
export const LOAD_WEB_ROOT = WEB_ROOT;
