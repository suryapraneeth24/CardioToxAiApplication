import { remote } from 'webdriverio';
import { ENV } from '../config/env';
import { buildCapabilities } from '../config/appium.config';
import { logger } from '../utils/logger';

/**
 * Standalone session factory.
 *
 * The WebdriverIO runner manages the primary session automatically; this helper
 * exists for ad-hoc scripts, driver diagnostics and Appium health checks that
 * need their own short-lived session.
 */
export async function createSession(): Promise<WebdriverIO.Browser> {
  logger.info(`Creating standalone Appium session against ${ENV.appiumServer}`);
  return remote({
    hostname: process.env.APPIUM_HOST || '127.0.0.1',
    port: ENV.appiumPort,
    path: '/',
    protocol: 'http',
    logLevel: 'warn',
    capabilities: buildCapabilities() as WebdriverIO.Capabilities,
    connectionRetryTimeout: ENV.timeoutMs,
    connectionRetryCount: 2,
  });
}

/** Opens a session, runs the supplied callback, then always ends the session. */
export async function withSession<T>(callback: (driver: WebdriverIO.Browser) => Promise<T>): Promise<T> {
  const driver = await createSession();
  try {
    return await callback(driver);
  } finally {
    try {
      await driver.deleteSession();
    } catch (err) {
      logger.warn(`Failed to close session cleanly: ${String(err)}`);
    }
  }
}
