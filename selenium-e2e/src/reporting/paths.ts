import * as fs from 'fs';
import * as path from 'path';
import { ENV } from '../config/env';

/**
 * Canonical report output layout (mirrors the "Test Results" deliverable):
 *
 *   reports/
 *   ├── Excel/        Automation_Test_Report.xlsx, Passed/Failed/Execution_Summary
 *   ├── HTML/         execution-report.html, dashboard.html, trends.html
 *   ├── JSON/         execution-results.json
 *   ├── Summary/      summary.md
 *   ├── Screenshots/
 *   ├── Logs/
 *   ├── history/      build-NNN/ + history.json   (execution history)
 *   └── latest/       flattened bundle published to GitHub Pages
 */
export interface ReportPaths {
  root: string;
  excel: string;
  html: string;
  json: string;
  summary: string;
  screenshots: string;
  logs: string;
  history: string;
  latest: string;
}

export function reportPaths(): ReportPaths {
  const root = ENV.reportsDir;
  return {
    root,
    excel: path.join(root, 'Excel'),
    html: path.join(root, 'HTML'),
    json: path.join(root, 'JSON'),
    summary: path.join(root, 'Summary'),
    screenshots: path.join(root, 'Screenshots'),
    logs: path.join(root, 'Logs'),
    history: path.join(root, 'history'),
    latest: path.join(root, 'latest'),
  };
}

export function ensureDir(dir: string): void {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

export function ensureReportDirs(): ReportPaths {
  const paths = reportPaths();
  [paths.root, paths.excel, paths.html, paths.json, paths.summary, paths.screenshots, paths.logs, paths.history, paths.latest].forEach(ensureDir);
  return paths;
}

export function copyFileSafe(src: string, dest: string): void {
  if (!fs.existsSync(src)) return;
  ensureDir(path.dirname(dest));
  fs.copyFileSync(src, dest);
}

/** Recursively copies a directory (no-op when the source does not exist). */
export function copyDirSafe(src: string, dest: string): void {
  if (!fs.existsSync(src)) return;
  ensureDir(dest);
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDirSafe(from, to);
    else fs.copyFileSync(from, to);
  }
}

/** Writes a placeholder so empty artifact directories survive archiving. */
export function touchPlaceholder(dir: string, message: string): void {
  ensureDir(dir);
  if (fs.readdirSync(dir).length === 0) {
    fs.writeFileSync(path.join(dir, '.gitkeep'), `${message}\n`, 'utf-8');
  }
}

export function padBuild(buildNumber: string): string {
  const numeric = parseInt(buildNumber, 10);
  if (Number.isNaN(numeric)) return buildNumber;
  return String(numeric).padStart(3, '0');
}
