import { ENV } from './env';

/**
 * Describes the browser session targeted by the Selenium WebDriver factory.
 * When E2E_MODE=deterministic the framework never opens a browser and these
 * capabilities are used for documentation/metadata purposes only.
 */
export interface BrowserCapabilities {
  browserName: string;
  platform: string;
  headless: boolean;
  windowSize: string;
  acceptInsecureCerts: boolean;
}

/** Builds the browser capability set used by the Selenium session factory. */
export function buildCapabilities(): BrowserCapabilities {
  return {
    browserName: ENV.browser,
    platform: ENV.platform,
    headless: ENV.headless,
    windowSize: `${ENV.windowWidth}x${ENV.windowHeight}`,
    acceptInsecureCerts: true,
  };
}

/** Chrome command-line switches shared by headless and headed execution. */
export const CHROME_ARGS: ReadonlyArray<string> = [
  '--no-sandbox',
  '--disable-dev-shm-usage',
  '--disable-gpu',
  '--window-size=1440,900',
  '--allow-file-access-from-files',
  '--disable-notifications',
];

/** Firefox preferences applied to the session. */
export const FIREFOX_PREFS: Record<string, unknown> = {
  'security.fileuri.strict_origin_policy': false,
  'dom.webnotifications.enabled': false,
};
