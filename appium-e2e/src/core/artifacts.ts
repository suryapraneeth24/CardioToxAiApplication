import * as fs from 'fs';
import * as path from 'path';
import { ENV } from '../config/env';

/**
 * In-process registry used to pass screenshot paths from the WebdriverIO
 * `afterTest` hook to the custom reporter (both run in the same worker process).
 */
const screenshots = new Map<string, string>();

export function setScreenshot(testId: string, filePath: string): void {
  screenshots.set(testId, filePath);
}

export function takeScreenshot(testId: string): string {
  return screenshots.get(testId) || '';
}

/** Saves a base64 PNG payload to the screenshots directory and returns its path. */
export function saveBase64Screenshot(testId: string, base64: string): string {
  const dir = ENV.screenshotsDir;
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${testId}_${Date.now()}.png`);
  fs.writeFileSync(file, Buffer.from(base64, 'base64'));
  return file;
}
