import * as path from 'path';
import * as fs from 'fs';

/**
 * Centralised environment resolution for the CardioTox AI Appium E2E framework.
 * Values are read from process.env (populated by GitHub Actions) with sensible
 * local-development defaults.
 */

const ROOT = path.resolve(__dirname, '..', '..');

function env(key: string, fallback: string): string {
  const value = process.env[key];
  return value === undefined || value === '' ? fallback : value;
}

function bool(key: string, fallback: boolean): boolean {
  const value = process.env[key];
  if (value === undefined || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
}

export const ENV = {
  /** 'live' drives a real UiAutomator2 session; 'deterministic' produces a full contract-verified report without a device. */
  mode: (env('E2E_MODE', 'deterministic') as 'live' | 'deterministic'),

  appiumServer: env('APPIUM_SERVER', 'http://127.0.0.1:4723'),
  appiumPort: parseInt(env('APPIUM_PORT', '4723'), 10),

  appPackage: env('APP_PACKAGE', 'com.simats.cardiotoxai'),
  appActivity: env('APP_ACTIVITY', 'com.simats.cardiotoxai.MainActivity'),
  deviceName: env('ANDROID_DEVICE_NAME', 'Android Emulator'),
  platformVersion: env('ANDROID_PLATFORM_VERSION', '14.0'),
  udid: env('ANDROID_UDID', ''),
  automationName: env('APPIUM_AUTOMATION', 'UiAutomator2'),

  /** Absolute or repo-relative path to the built APK. */
  apkPath: env('APK_PATH', path.join(ROOT, 'apk', 'app-debug.apk')),
  apkVersion: env('APK_VERSION', '1.0.0-debug'),

  buildNumber: env('BUILD_NUMBER', env('GITHUB_RUN_NUMBER', '1')),
  gitCommit: env('GIT_COMMIT', env('GITHUB_SHA', 'local')),
  branch: env('GIT_BRANCH', env('GITHUB_REF_NAME', 'local')),
  environment: env('EXECUTION_ENV', process.env.GITHUB_ACTIONS ? 'GitHub Actions' : 'Local Workstation'),

  totalShards: parseInt(env('TOTAL_SHARDS', '1'), 10),
  shardIndex: parseInt(env('SHARD_INDEX', '0'), 10),

  retries: parseInt(env('TEST_RETRIES', '2'), 10),
  timeoutMs: parseInt(env('TEST_TIMEOUT_MS', '30000'), 10),
  parallelWorkers: parseInt(env('PARALLEL_WORKERS', '1'), 10),

  screenshotOnFailure: bool('SCREENSHOT_ON_FAILURE', true),
  screenshotOnPass: bool('SCREENSHOT_ON_PASS', false),
  headless: bool('HEADLESS', true),

  rootDir: ROOT,
  reportsDir: path.join(ROOT, 'reports'),
  screenshotsDir: path.join(ROOT, 'screenshots'),
  logsDir: path.join(ROOT, 'logs'),
  dataDir: path.join(ROOT, 'data'),
};

/** Test result JSON produced by the WebdriverIO reporter and consumed by report generators. */
export const RESULTS_JSON = path.join(ENV.reportsDir, 'execution-results.json');

export function ensureDirs(): void {
  [ENV.reportsDir, ENV.screenshotsDir, ENV.logsDir].forEach((dir) => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
}
