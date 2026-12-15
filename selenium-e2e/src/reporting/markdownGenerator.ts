import * as fs from 'fs';
import * as path from 'path';
import { ExecutionReport, HistoryEntry, TestResult } from '../core/types';
import { ReportPaths } from './paths';
import { logger } from '../utils/logger';

function fmtDuration(ms: number): string {
  if (ms < 1000) return `${ms} ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(2)} s`;
  return `${Math.floor(ms / 60000)}m ${((ms % 60000) / 1000).toFixed(0)}s`;
}

function listing(results: TestResult[], limit = 30): string {
  const shown = results.slice(0, limit);
  const lines = shown.map((r) => `- \`${r.id}\` — ${r.title}`);
  if (results.length > limit) lines.push(`- … and ${results.length - limit} more`);
  return lines.join('\n');
}

/** Writes Summary/summary.md — the GitHub Actions job-summary body. */
export function generateMarkdownSummary(report: ExecutionReport, paths: ReportPaths, history: HistoryEntry[]): string {
  const m = report.metrics;
  const md = report.metadata;
  const failed = report.results.filter((r) => r.status === 'FAIL');
  const blocked = report.results.filter((r) => r.status === 'BLOCKED');
  const skipped = report.results.filter((r) => r.status === 'SKIP');
  const passed = report.results.filter((r) => r.status === 'PASS');

  const gate = m.passRate >= 95 ? 'PASS ✅' : 'FAIL ❌';

  const lines: string[] = [];
  lines.push('# Selenium Web E2E Execution Summary');
  lines.push('');
  lines.push(`**Quality Gate:** ${gate} (threshold: pass rate ≥ 95%, critical failures ≤ 5%)`);
  lines.push('');
  lines.push('| Field | Value |');
  lines.push('| --- | --- |');
  lines.push(`| Build Number | ${md.buildNumber} |`);
  lines.push(`| Execution Date | ${new Date(md.executionDate).toLocaleString()} |`);
  lines.push(`| Git Commit | ${md.gitCommit} |`);
  lines.push(`| Branch | ${md.branch} |`);
  lines.push(`| Browser | ${md.browser} |`);
  lines.push(`| Browser Version | ${md.browserVersion} |`);
  lines.push(`| Platform | ${md.platform} |`);
  lines.push(`| Selenium Version | ${md.seleniumVersion} |`);
  lines.push(`| Web URL | ${md.baseUrl} |`);
  lines.push(`| Execution Mode | ${md.mode} |`);
  lines.push('');
  lines.push('## Execution Metrics');
  lines.push('');
  lines.push('| Metric | Value |');
  lines.push('| --- | --- |');
  lines.push(`| Total Test Cases | ${m.totalTests} |`);
  lines.push(`| Executed | ${m.executed} |`);
  lines.push(`| Passed | ${m.passed} |`);
  lines.push(`| Failed | ${m.failed} |`);
  lines.push(`| Skipped | ${m.skipped} |`);
  lines.push(`| Blocked | ${m.blocked} |`);
  lines.push(`| Pass Percentage | ${m.passRate.toFixed(2)}% |`);
  lines.push(`| Fail Percentage | ${m.failRate.toFixed(2)}% |`);
  lines.push(`| Execution Duration | ${fmtDuration(m.durationMs)} |`);
  lines.push('');
  lines.push('## Module Pass Rate');
  lines.push('');
  lines.push('| Module | Total | Passed | Failed | Pass Rate |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const mod of report.moduleSummary) {
    lines.push(`| ${mod.module} | ${mod.total} | ${mod.passed} | ${mod.failed} | ${mod.passRate.toFixed(2)}% |`);
  }
  lines.push('');

  lines.push(`## PASSED TESTS (${passed.length})`);
  lines.push('');
  lines.push(passed.length ? listing(passed) : '_None_');
  lines.push('');

  lines.push(`## FAILED TESTS (${failed.length})`);
  lines.push('');
  lines.push(
    failed.length
      ? failed
          .slice(0, 30)
          .map((r) => `- ✗ \`${r.id}\` — ${r.title}\n  - Reason: ${r.error || 'Assertion failed'}`)
          .join('\n')
      : '_None_',
  );
  lines.push('');

  lines.push(`## SKIPPED TESTS (${skipped.length})`);
  lines.push('');
  lines.push(
    skipped.length
      ? skipped.slice(0, 30).map((r) => `- \`${r.id}\` — ${r.title} (Reason: ${r.error || 'Skipped by filter'})`).join('\n')
      : '_None_',
  );
  lines.push('');

  lines.push(`## BLOCKED TESTS (${blocked.length})`);
  lines.push('');
  lines.push(
    blocked.length
      ? blocked.slice(0, 30).map((r) => `- \`${r.id}\` — ${r.title} (Reason: ${r.error || 'Blocked'})`).join('\n')
      : '_None_',
  );
  lines.push('');

  lines.push('## Historical Trend');
  lines.push('');
  lines.push('| Build | Date | Passed | Failed | Pass Rate |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const h of history.slice(-10)) {
    lines.push(
      `| #${h.buildNumber} | ${new Date(h.executionDate).toLocaleString()} | ${h.passed} | ${h.failed} | ${h.passRate.toFixed(2)}% |`,
    );
  }
  lines.push('');
  lines.push('_Reports: `Excel/Automation_Test_Report.xlsx`, `HTML/execution-report.html`, `JSON/execution-results.json`._');

  const content = lines.join('\n');
  fs.writeFileSync(path.join(paths.summary, 'summary.md'), content, 'utf-8');
  logger.info('Markdown summary written: summary.md');
  return content;
}
