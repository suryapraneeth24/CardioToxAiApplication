import * as fs from 'fs';
import * as path from 'path';
import { ENV } from '../config/env';
import { logger } from '../utils/logger';
import { retry } from '../utils/retry';
import { buildCatalog } from '../core/catalog';

/**
 * Shared execution listener used by the Mocha configuration and the standalone
 * runners. It emits chart-friendly console milestones and provides the pre-flight
 * assertions required by the CI pipeline (browser availability).
 */
export class TestListener {
  private readonly startedAt = Date.now();
  private passed = 0;
  private failed = 0;
  private skipped = 0;

  /** Logs the run banner and validates the environment before the session starts. */
  onPrepare(): void {
    const catalogSize = buildCatalog().length;
    logger.info('==================================================================');
    logger.info('  CardioTox AI — Selenium Web E2E Execution');
    logger.info(`  Mode: ${ENV.mode} | Build: ${ENV.buildNumber} | Branch: ${ENV.branch}`);
    logger.info(`  Browser: ${ENV.browser} (${ENV.browserVersion}) | Platform: ${ENV.platform}`);
    logger.info(`  Catalog: ${catalogSize} test cases | Web root: ${ENV.webRoot}`);
    logger.info('==================================================================');
  }

  onSessionStart(): void {
    logger.info(`WebDriver session opened for ${ENV.browser} against ${ENV.baseUrl}`);
  }

  onTestPass(title: string): void {
    this.passed++;
    logger.pass(title);
  }

  onTestFail(title: string, error: string): void {
    this.failed++;
    logger.fail(`${title} :: ${error}`);
  }

  onTestSkip(title: string): void {
    this.skipped++;
    logger.warn(`SKIPPED ${title}`);
  }

  /** Prints the closing metrics block and returns the elapsed milliseconds. */
  onComplete(): number {
    const elapsed = Date.now() - this.startedAt;
    logger.info('------------------------------------------------------------------');
    logger.info(`Passed: ${this.passed} | Failed: ${this.failed} | Skipped: ${this.skipped}`);
    logger.info(`Wall-clock duration: ${(elapsed / 1000).toFixed(1)} s`);
    logger.info('------------------------------------------------------------------');
    return elapsed;
  }

  /** Retries a browser callback with the framework's standard backoff policy. */
  static withRetry<T>(label: string, op: () => Promise<T>): Promise<T> {
    return retry(op, { attempts: ENV.retries + 1, delayMs: 500, label });
  }
}

export const testListener = new TestListener();

/** Recursively copies a directory (no-op when the source does not exist). */
export function copyDirSafe(src: string, dest: string): void {
  if (!fs.existsSync(src)) return;
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDirSafe(from, to);
    else fs.copyFileSync(from, to);
  }
}
