import * as fs from 'fs';
import { RESULTS_JSON, ensureDirs } from '../config/env';
import { buildExecutionReport } from '../core/metrics';
import { generateAllReports } from '../reporting';
import { TestResult } from '../core/types';
import { logger } from '../utils/logger';

/**
 * Regenerates every report format from the raw results JSON produced by a
 * previous run (`reports/execution-results.json`). Useful for re-rendering the
 * Excel / HTML / Markdown outputs without re-running the suite.
 *
 * Usage: npm run report
 */
async function main(): Promise<void> {
  ensureDirs();
  if (!fs.existsSync(RESULTS_JSON)) {
    logger.error(`No results found at ${RESULTS_JSON}. Run "npm run run:local" first.`);
    process.exit(1);
  }
  const results: TestResult[] = JSON.parse(fs.readFileSync(RESULTS_JSON, 'utf-8'));
  const report = buildExecutionReport(results, 'deterministic');
  await generateAllReports(report);
  logger.info(`Re-generated all reports from ${RESULTS_JSON}`);
}

main().catch((err) => {
  logger.error(String(err));
  process.exit(1);
});
