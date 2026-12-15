import { createDriver, quitDriver } from '../src/drivers/session';
import { ENV } from '../src/config/env';
import { testListener } from '../src/listeners/TestListener';
import { logger } from '../src/utils/logger';

/**
 * Mocha root hooks.
 *
 * Opens a single Selenium WebDriver session for the whole live run and always
 * closes it afterwards. In non-live mode no browser is launched — the suites are
 * registered as pending and the deterministic engine produces the report.
 */
export const mochaHooks = {
  async beforeAll(this: Mocha.Context): Promise<void> {
    this.timeout(ENV.timeoutMs);
    testListener.onPrepare();
    if (ENV.mode === 'live') {
      try {
        await createDriver();
        testListener.onSessionStart();
      } catch (err) {
        logger.error(`Unable to start the ${ENV.browser} WebDriver session: ${String(err)}`);
        throw err;
      }
    } else {
      logger.warn('E2E_MODE is not "live" — browser actions are skipped. Use "npm run test:live".');
    }
  },

  async afterAll(): Promise<void> {
    if (ENV.mode === 'live') {
      await quitDriver();
    }
    testListener.onComplete();
  },
};
