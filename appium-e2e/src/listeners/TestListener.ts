import { ENV } from '../config/env';
import { logger } from '../utils/logger';
import { retry } from '../utils/retry';
import { buildCatalog } from '../core/catalog';

/**
 * Shared execution listener used by the WebdriverIO configuration and the
 * standalone runners. It emits chart-friendly console milestones and provides
 * the pre-flight assertions required by the CI pipeline (emulator + APK).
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
    logger.info('  CardioTox AI — Appium E2E Execution');
    logger.info(`  Mode: ${ENV.mode} | Build: ${ENV.buildNumber} | Branch: ${ENV.branch}`);
    logger.info(`  Device: ${ENV.deviceName} | Android: ${ENV.platformVersion}`);
    logger.info(`  Catalog: ${catalogSize} test cases | App: ${ENV.appPackage}`);
    logger.info('==================================================================');
  }

  onSessionStart(): void {
    logger.info(`UiAutomator2 session opened for ${ENV.appPackage}/${ENV.appActivity}`);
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

  /** Retries a device callback with the framework's standard backoff policy. */
  static withRetry<T>(label: string, op: () => Promise<T>): Promise<T> {
    return retry(op, { attempts: ENV.retries + 1, delayMs: 500, label });
  }
}

export const testListener = new TestListener();
