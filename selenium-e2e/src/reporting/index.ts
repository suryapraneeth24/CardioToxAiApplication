import * as fs from 'fs';
import * as path from 'path';
import { ENV } from '../config/env';
import { ExecutionReport } from '../core/types';
import { toHistoryEntry } from '../core/metrics';
import { logger } from '../utils/logger';
import {
  ReportPaths,
  ensureReportDirs,
  copyDirSafe,
  copyFileSafe,
  touchPlaceholder,
} from './paths';
import { generateExcelReports } from './excelGenerator';
import { generateHtmlReports } from './htmlGenerator';
import { generateJsonReport } from './jsonGenerator';
import { generateMarkdownSummary } from './markdownGenerator';
import { archiveBuild, mergeHistory, readHistory, writeHistory } from './historyManager';

/** Copies runtime screenshots and logs into the report bundle. */
function syncRuntimeArtifacts(paths: ReportPaths): void {
  copyDirSafe(ENV.screenshotsDir, paths.screenshots);
  copyDirSafe(ENV.logsDir, paths.logs);
  // HTML pages reference screenshots/logs with a flat relative path.
  copyDirSafe(ENV.screenshotsDir, path.join(paths.html, 'screenshots'));
  copyDirSafe(ENV.logsDir, path.join(paths.html, 'logs'));
  touchPlaceholder(paths.screenshots, 'Screenshots are captured here for every failed live test case.');
  touchPlaceholder(paths.logs, 'Execution and WebDriver logs are written here.');
}

/**
 * Builds the flattened `reports/latest/` bundle published to GitHub Pages.
 * Layout: execution-report.html, dashboard.html, trends.html, summary.md,
 * execution-results.json, Excel/, screenshots/, logs/.
 */
function writeLatestBundle(paths: ReportPaths): void {
  ensureReportDirs();
  const latest = paths.latest;
  for (const file of ['execution-report.html', 'dashboard.html', 'trends.html']) {
    copyFileSafe(path.join(paths.html, file), path.join(latest, file));
  }
  copyFileSafe(path.join(paths.summary, 'summary.md'), path.join(latest, 'summary.md'));
  copyFileSafe(path.join(paths.json, 'execution-results.json'), path.join(latest, 'execution-results.json'));
  copyDirSafe(paths.excel, path.join(latest, 'Excel'));
  copyDirSafe(paths.screenshots, path.join(latest, 'screenshots'));
  copyDirSafe(paths.logs, path.join(latest, 'logs'));
  copyDirSafe(path.join(paths.html, 'screenshots'), path.join(latest, 'screenshots'));
}

/**
 * Entry point used by both the deterministic engine, the live WebdriverIO
 * reporter and the standalone report runner.
 *
 * Generates every mandated artefact:
 *   Excel/  Automation_Test_Report.xlsx, Passed_Test_Cases.xlsx,
 *           Failed_Test_Cases.xlsx, Execution_Summary.xlsx
 *   HTML/   execution-report.html, dashboard.html, trends.html
 *   JSON/   execution-results.json
 *   Summary/summary.md
 *   history/ build-NNN/ + history.json
 *   latest/ flattened GitHub Pages bundle
 */
export async function generateAllReports(report: ExecutionReport): Promise<void> {
  const started = Date.now();
  const paths = ensureReportDirs();

  const entry = toHistoryEntry(report);
  const history = mergeHistory(readHistory(paths), entry);

  await generateExcelReports(report, paths);
  generateJsonReport(report, paths);
  generateMarkdownSummary(report, paths, history);
  generateHtmlReports(report, paths, history);

  writeHistory(paths, history);
  archiveBuild(report, paths);

  syncRuntimeArtifacts(paths);
  writeLatestBundle(paths);

  logger.info(
    `All reports generated in ${Date.now() - started} ms → ${path.relative(ENV.rootDir, paths.root).replace(/\\/g, '/')}`,
  );
  // Fail loudly if a required artefact is missing.
  const required = [
    path.join(paths.excel, 'Automation_Test_Report.xlsx'),
    path.join(paths.excel, 'Passed_Test_Cases.xlsx'),
    path.join(paths.excel, 'Failed_Test_Cases.xlsx'),
    path.join(paths.excel, 'Execution_Summary.xlsx'),
    path.join(paths.html, 'execution-report.html'),
    path.join(paths.html, 'dashboard.html'),
    path.join(paths.html, 'trends.html'),
    path.join(paths.json, 'execution-results.json'),
    path.join(paths.summary, 'summary.md'),
    path.join(paths.latest, 'execution-report.html'),
  ];
  const missing = required.filter((f) => !fs.existsSync(f));
  if (missing.length) {
    throw new Error(`Report generation incomplete. Missing: ${missing.join(', ')}`);
  }
}

export { ensureReportDirs, reportPaths } from './paths';
