import * as path from 'path';
import * as fs from 'fs';

/**
 * Centralised environment resolution for the CardioTox AI Selenium E2E framework.
 * Values are read from process.env (populated by GitHub Actions) with sensible
 * local-development defaults.
 */

const ROOT = path.resolve(__dirname, '..', '..');
/** The static web application lives one level above the selenium-e2e folder. */
const WEB_ROOT = path.resolve(ROOT, '..');

function env(key: string, fallback: string): string {
  const value = process.env[key];
  return value === undefined || value === '' ? fallback : value;
}

function bool(key: string, fallback: boolean): boolean {
  const value = process.env[key];
  if (value === undefined || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
}

/** Builds a browser-safe `file:///` URL for a page served from the web root. */
export function webUrl(file: string): string {
  const abs = path.resolve(WEB_ROOT, file);
  return `file:///${abs.replace(/\\/g, '/')}`;
}

function platformName(): string {
  switch (process.platform) {
    case 'win32':
      return 'Windows';
    case 'darwin':
      return 'macOS';
    case 'linux':
      return 'Linux';
    default:
      return process.platform;
  }
}

export const ENV = {
  /** 'live' drives a real browser session; 'deterministic' produces a full contract-verified report without a browser. */
  mode: env('E2E_MODE', 'deterministic') as 'live' | 'deterministic',

  /** Target browser under test. */
  browser: env('BROWSER', 'chrome') as 'chrome' | 'firefox' | 'edge',
  browserVersion: env('BROWSER_VERSION', 'stable'),
  headless: bool('HEADLESS', true),
  windowWidth: parseInt(env('WINDOW_WIDTH', '1440'), 10),
  windowHeight: parseInt(env('WINDOW_HEIGHT', '900'), 10),

  /** Web application entry points (all pages are static HTML served from the web root). */
  webRoot: WEB_ROOT,
  baseUrl: env('BASE_URL', webUrl('login.html')),
  dashboardUrl: env('DASHBOARD_URL', webUrl('dashboard.html')),

  platform: env('PLATFORM', platformName()),
  seleniumVersion: env('SELENIUM_VERSION', '4.x'),

  buildNumber: env('BUILD_NUMBER', env('GITHUB_RUN_NUMBER', '1')),
  gitCommit: env('GIT_COMMIT', env('GITHUB_SHA', 'local')),
  branch: env('GIT_BRANCH', env('GITHUB_REF_NAME', 'local')),
  environment: env('EXECUTION_ENV', process.env.GITHUB_ACTIONS ? 'GitHub Actions' : 'Local Workstation'),

  totalShards: parseInt(env('TOTAL_SHARDS', '1'), 10),
  shardIndex: parseInt(env('SHARD_INDEX', '0'), 10),

  retries: parseInt(env('TEST_RETRIES', '2'), 10),
  timeoutMs: parseInt(env('TEST_TIMEOUT_MS', '30000'), 10),
  implicitWaitMs: parseInt(env('IMPLICIT_WAIT_MS', '0'), 10),
  explicitWaitMs: parseInt(env('EXPLICIT_WAIT_MS', '10000'), 10),
  parallelWorkers: parseInt(env('PARALLEL_WORKERS', '1'), 10),

  screenshotOnFailure: bool('SCREENSHOT_ON_FAILURE', true),
  screenshotOnPass: bool('SCREENSHOT_ON_PASS', false),

  rootDir: ROOT,
  reportsDir: path.join(ROOT, 'reports'),
  screenshotsDir: path.join(ROOT, 'screenshots'),
  logsDir: path.join(ROOT, 'logs'),
  dataDir: path.join(ROOT, 'data'),
};

/** Test result JSON produced by the runner and consumed by report generators. */
export const RESULTS_JSON = path.join(ENV.reportsDir, 'execution-results.json');

export function ensureDirs(): void {
  [ENV.reportsDir, ENV.screenshotsDir, ENV.logsDir].forEach((dir) => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
}
