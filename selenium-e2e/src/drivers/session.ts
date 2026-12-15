import { Builder, WebDriver } from 'selenium-webdriver';
import * as chrome from 'selenium-webdriver/chrome';
import * as firefox from 'selenium-webdriver/firefox';
import * as edge from 'selenium-webdriver/edge';
import { ENV } from '../config/env';
import { CHROME_ARGS, FIREFOX_PREFS } from '../config/browser.config';
import { logger } from '../utils/logger';

/**
 * Selenium WebDriver session factory.
 *
 * A single browser session is shared by every Page Object for the duration of a
 * run. `createDriver()` builds the session for the configured browser; `getDriver()`
 * is used by the Page Objects; `quitDriver()` always closes it.
 */

let driverInstance: WebDriver | null = null;

function applyBrowserOptions(builder: Builder): Builder {
  switch (ENV.browser) {
    case 'firefox': {
      const options = new firefox.Options();
      if (ENV.headless) options.addArguments('-headless');
      for (const [key, value] of Object.entries(FIREFOX_PREFS)) {
        options.setPreference(key, value as string | number | boolean);
      }
      return builder.setFirefoxOptions(options);
    }
    case 'edge': {
      const options = new edge.Options();
      CHROME_ARGS.forEach((arg) => options.addArguments(arg));
      if (ENV.headless) options.addArguments('--headless=new');
      return builder.setEdgeOptions(options);
    }
    case 'chrome':
    default: {
      const options = new chrome.Options();
      CHROME_ARGS.forEach((arg) => options.addArguments(arg));
      if (ENV.headless) options.addArguments('--headless=new');
      return builder.setChromeOptions(options);
    }
  }
}

/** Builds (or returns the existing) browser session. */
export async function createDriver(): Promise<WebDriver> {
  if (driverInstance) return driverInstance;

  logger.info(`Launching ${ENV.browser} session (headless=${ENV.headless})`);
  const builder = applyBrowserOptions(new Builder().forBrowser(ENV.browser));

  driverInstance = await builder.build();
  await driverInstance.manage().setTimeouts({
    implicit: ENV.implicitWaitMs,
    pageLoad: ENV.timeoutMs,
    script: ENV.timeoutMs,
  });
  await driverInstance.manage().window().setRect({ width: ENV.windowWidth, height: ENV.windowHeight });
  return driverInstance;
}

/** Returns the active session; throws when no session was created. */
export function getDriver(): WebDriver {
  if (!driverInstance) {
    throw new Error('No active Selenium session. Call createDriver() before using a Page Object.');
  }
  return driverInstance;
}

export function hasDriver(): boolean {
  return driverInstance !== null;
}

/** Navigates the active session to a URL, waiting for the document to load. */
export async function open(url: string): Promise<void> {
  const driver = getDriver();
  await driver.get(url);
}

/** Closes the active session and clears the singleton reference. */
export async function quitDriver(): Promise<void> {
  if (!driverInstance) return;
  const driver = driverInstance;
  driverInstance = null;
  try {
    await driver.quit();
  } catch (err) {
    logger.warn(`Failed to close the browser session cleanly: ${String(err)}`);
  }
}

/** Opens a session, runs the callback, then always closes the session. */
export async function withDriver<T>(callback: (driver: WebDriver) => Promise<T>): Promise<T> {
  const driver = await createDriver();
  try {
    return await callback(driver);
  } finally {
    await quitDriver();
  }
}
