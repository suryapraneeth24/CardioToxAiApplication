import { buildCatalog } from '../core/catalog';
import { buildExecutionReport, buildMetrics, buildModuleSummary } from '../core/metrics';
import { TestCaseDef, TestResult, TestStatus } from '../core/types';
import { generateAllReports } from '../reporting';
import { takeScreenshot } from '../core/artifacts';
import { logger } from '../utils/logger';
import { ENV } from '../config/env';

/**
 * Custom WebdriverIO reporter.
 *
 * It enriches each Mocha test (titled "<TC_ID> | <title>") with the catalog
 * metadata and, on completion, writes the raw results JSON and triggers the
 * Excel / HTML / JSON / Markdown report generation.
 */
export default class CardioToxReporter {
  private readonly catalogById: Map<string, TestCaseDef> = new Map();
  private readonly results: TestResult[] = [];
  private readonly startTimes: Map<string, number> = new Map();
  private runStart = Date.now();

  constructor() {
    for (const tc of buildCatalog()) {
      this.catalogById.set(tc.id, tc);
    }
  }

  private static extractId(title: string): string {
    const match = title.match(/(TC_[A-Z0-9]+_\d+)/);
    return match ? match[1] : title;
  }

  private push(title: string, status: TestStatus, durationMs: number, error = ''): void {
    const id = CardioToxReporter.extractId(title);
    const tc = this.catalogById.get(id);
    const screenshot = takeScreenshot(id);
    this.results.push({
      id,
      module: tc?.module || 'Unmapped',
      screen: tc?.screen || 'navigation',
      title: tc ? tc.title : title,
      priority: tc?.priority || 'Medium',
      severity: tc?.severity || 'Minor',
      status,
      durationMs,
      preconditions: tc?.preconditions || '',
      steps: tc ? tc.steps.join(' -> ') : '',
      testData: tc?.testData || '',
      expected: tc?.expected || '',
      actual: status === 'PASS' ? 'Verified on device.' : error || 'Failed on device.',
      error,
      screenshot,
      log: `${id} ${status} in ${durationMs} ms`,
      automation: 'Appium 2.x / UiAutomator2 (WebdriverIO + TypeScript)',
      timestamp: new Date().toISOString(),
    });
  }

  onRunnerStart(): void {
    this.runStart = Date.now();
    logger.info('CardioTox WDIO reporter attached.');
  }

  onTestStart(test: { title: string }): void {
    this.startTimes.set(test.title, Date.now());
  }

  onTestPass(test: { title: string }): void {
    const start = this.startTimes.get(test.title) || Date.now();
    this.push(test.title, 'PASS', Date.now() - start);
  }

  onTestFail(test: { title: string }, err: { message?: string; stack?: string }): void {
    const start = this.startTimes.get(test.title) || Date.now();
    this.push(test.title, 'FAIL', Date.now() - start, err?.message || 'Unknown failure');
  }

  onTestSkip(test: { title: string }): void {
    this.push(test.title, 'SKIP', 0, 'Skipped by filter or configuration.');
  }

  async onComplete(): Promise<void> {
    const report = buildExecutionReport(this.results, ENV.mode);
    report.metrics = buildMetrics(this.results);
    report.moduleSummary = buildModuleSummary(this.results);
    await generateAllReports(report);
    logger.info(
      `Live run finished: ${report.metrics.passed}/${report.metrics.totalTests} passed ` +
        `(${report.metrics.passRate.toFixed(1)}%) in ${Date.now() - this.runStart} ms`,
    );
  }
}
