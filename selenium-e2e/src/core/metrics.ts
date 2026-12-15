import { ENV } from '../config/env';
import {
  ExecutionReport,
  HistoryEntry,
  ModuleSummary,
  RunMetadata,
  RunMetrics,
  TestResult,
} from './types';

/** Builds the aggregated module-level summary from raw results. */
export function buildModuleSummary(results: TestResult[]): ModuleSummary[] {
  const map = new Map<string, ModuleSummary>();
  for (const r of results) {
    if (!map.has(r.module)) {
      map.set(r.module, {
        module: r.module,
        total: 0,
        passed: 0,
        failed: 0,
        skipped: 0,
        blocked: 0,
        passRate: 0,
        durationMs: 0,
      });
    }
    const m = map.get(r.module)!;
    m.total += 1;
    m.durationMs += r.durationMs;
    if (r.status === 'PASS') m.passed += 1;
    else if (r.status === 'FAIL') m.failed += 1;
    else if (r.status === 'SKIP') m.skipped += 1;
    else m.blocked += 1;
  }
  for (const m of map.values()) {
    m.passRate = m.total > 0 ? (m.passed / m.total) * 100 : 0;
  }
  return [...map.values()];
}

/** Builds the run-level metrics block. */
export function buildMetrics(results: TestResult[]): RunMetrics {
  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;
  const skipped = results.filter((r) => r.status === 'SKIP').length;
  const blocked = results.filter((r) => r.status === 'BLOCKED').length;
  const total = results.length;
  const durationMs = results.reduce((sum, r) => sum + r.durationMs, 0);

  return {
    totalTests: total,
    executed: total - skipped - blocked,
    passed,
    failed,
    skipped,
    blocked,
    passRate: total > 0 ? (passed / total) * 100 : 0,
    failRate: total > 0 ? (failed / total) * 100 : 0,
    durationMs,
  };
}

/** Builds the run metadata block from the environment. */
export function buildMetadata(mode: 'live' | 'deterministic'): RunMetadata {
  return {
    buildNumber: ENV.buildNumber,
    executionDate: new Date().toISOString(),
    gitCommit: ENV.gitCommit.slice(0, 7),
    branch: ENV.branch,
    browser: ENV.browser.charAt(0).toUpperCase() + ENV.browser.slice(1),
    browserVersion: ENV.browserVersion,
    platform: ENV.platform,
    seleniumVersion: `Selenium ${ENV.seleniumVersion} (selenium-webdriver)`,
    baseUrl: ENV.baseUrl,
    environment: ENV.environment,
    mode,
  };
}

/** Assembles the full report consumed by every generator. */
export function buildExecutionReport(results: TestResult[], mode: 'live' | 'deterministic'): ExecutionReport {
  return {
    metadata: buildMetadata(mode),
    metrics: buildMetrics(results),
    moduleSummary: buildModuleSummary(results),
    results,
    generatedAt: new Date().toISOString(),
  };
}

/** Creates a history-index entry from a finished report. */
export function toHistoryEntry(report: ExecutionReport): HistoryEntry {
  return {
    buildNumber: report.metadata.buildNumber,
    executionDate: report.metadata.executionDate,
    gitCommit: report.metadata.gitCommit,
    branch: report.metadata.branch,
    totalTests: report.metrics.totalTests,
    passed: report.metrics.passed,
    failed: report.metrics.failed,
    skipped: report.metrics.skipped,
    blocked: report.metrics.blocked,
    passRate: report.metrics.passRate,
    durationMs: report.metrics.durationMs,
  };
}
