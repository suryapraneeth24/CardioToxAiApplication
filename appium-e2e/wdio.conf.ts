import * as fs from 'fs';
import * as path from 'path';
import { ENV, ensureDirs } from './src/config/env';
import { buildCapabilities } from './src/config/appium.config';
import CardioToxReporter from './src/reporters/JsonResultReporter';
import { setScreenshot, saveBase64Screenshot } from './src/core/artifacts';
import { logger } from './src/utils/logger';

/**
 * CardioTox AI — WebdriverIO + Appium (UiAutomator2) configuration.
 *
 * Run against a real device/emulator:
 *   E2E_MODE=live wdio run ./wdio.conf.ts
 *
 * The authoritative CI/report path uses the deterministic engine
 * (`ts-node ./src/runners/runLocal.ts`) which never requires a device.
 */
export const config: WebdriverIO.Config = {
  runner: 'local',

  specs: ['./tests/**/*.spec.ts'],
  exclude: [],

  maxInstances: ENV.parallelWorkers,
  capabilities: [buildCapabilities() as unknown as WebdriverIO.Capabilities],

  logLevel: 'warn',
  bail: 0,
  baseUrl: '',
  waitforTimeout: ENV.timeoutMs,
  connectionRetryTimeout: 120000,
  connectionRetryCount: 2,

  hostname: process.env.APPIUM_HOST || '127.0.0.1',
  port: ENV.appiumPort,
  path: '/',
  protocol: 'http',

  framework: 'mocha',
  reporters: [
    'spec',
    [CardioToxReporter as unknown as string, {}],
  ],

  mochaOpts: {
    ui: 'bdd',
    timeout: ENV.timeoutMs * 3,
    retries: ENV.retries,
    grep: process.env.MOCHA_GREP || undefined,
  },

  onPrepare: function (): void {
    ensureDirs();
    logger.info(`Preparing Appium E2E run (mode=${ENV.mode})`);
    logger.info(`APK: ${ENV.apkPath} (exists=${fs.existsSync(ENV.apkPath)})`);
    logger.info(`Appium server: ${ENV.appiumServer}`);
  },

  beforeSession: function (): void {
    logger.info(`Starting UiAutomator2 session for ${ENV.appPackage}/${ENV.appActivity}`);
  },

  afterTest: async function (test, _context, result): Promise<void> {
    const idMatch = test.title.match(/(TC_[A-Z0-9]+_\d+)/);
    const id = idMatch ? idMatch[1] : test.title;
    if (!result.passed && ENV.screenshotOnFailure) {
      try {
        const base64 = await (browser as unknown as { takeScreenshot(): Promise<string> }).takeScreenshot();
        const file = saveBase64Screenshot(id, base64);
        setScreenshot(id, path.relative(ENV.rootDir, file).replace(/\\/g, '/'));
        logger.warn(`Captured failure screenshot for ${id}: ${file}`);
      } catch (err) {
        logger.warn(`Screenshot capture failed for ${id}: ${String(err)}`);
      }
    } else if (result.passed && ENV.screenshotOnPass) {
      try {
        const base64 = await (browser as unknown as { takeScreenshot(): Promise<string> }).takeScreenshot();
        const file = saveBase64Screenshot(id, base64);
        setScreenshot(id, path.relative(ENV.rootDir, file).replace(/\\/g, '/'));
      } catch (err) {
        logger.warn(`Screenshot capture failed for ${id}: ${String(err)}`);
      }
    }
  },

  onComplete: function (): void {
    logger.info('Appium E2E run complete. Reports written to ./reports');
  },
};

export default config;
