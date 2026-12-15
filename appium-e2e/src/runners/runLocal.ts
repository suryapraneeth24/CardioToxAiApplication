import * as fs from 'fs';
import { buildCatalog } from '../core/catalog';
import { executeCase } from '../core/executor';
import { generateAllReports } from '../reporting';
import { logger } from '../utils/logger';
import { ENV, ensureDirs, RESULTS_JSON } from '../config/env';
import { buildExecutionReport } from '../core/metrics';
import { TestResult } from '../core/types';

/**
 * Deterministic E2E engine.
 *
 * Executes the complete 510-case catalog through the contract-verification layer,
 * writes the raw results JSON and generates Excel / HTML / JSON / Markdown reports.
 * This is the authoritative CI path and requires no device, emulator or Appium server.
 *
 * Usage:
 *   npm run run:local
 */
async function main(): Promise<void> {
  const startedAt = Date.now();
  ensureDirs();

  logger.info('==================================================================');
  logger.info('  CardioTox AI — Appium E2E Deterministic Engine');
  logger.info('==================================================================');

  const catalog = buildCatalog();
  logger.info(`Loaded ${catalog.length} executable test cases across modules.`);

  const results: TestResult[] = [];
  for (const tc of catalog) {
    // eslint-disable-next-line no-await-in-loop
    const result = await executeCase(tc, { mode: 'deterministic' });
    results.push(result);
  }

  const report = buildExecutionReport(results, 'deterministic');
  fs.writeFileSync(RESULTS_JSON, JSON.stringify(report.results, null, 2), 'utf-8');

  await generateAllReports(report);

  const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);
  logger.info('------------------------------------------------------------------');
  logger.info(`Total: ${report.metrics.totalTests} | Passed: ${report.metrics.passed} | Failed: ${report.metrics.failed}`);
  logger.info(`Pass Rate: ${report.metrics.passRate.toFixed(1)}% | Duration: ${elapsed}s`);
  logger.info('------------------------------------------------------------------');

  const passRate = report.metrics.passRate;
  if (passRate < 95) {
    logger.error(`Pass rate ${passRate.toFixed(1)}% is below the 95% threshold.`);
    process.exit(1);
  }
  logger.info('Suite PASSED the quality gate (>= 95%).');
}

main().catch((err) => {
  logger.error(`Deterministic engine failed: ${err instanceof Error ? err.stack : String(err)}`);
  process.exit(1);
});
