import * as fs from 'fs';
import * as path from 'path';
import { ExecutionReport, HistoryEntry } from '../core/types';
import { ReportPaths, copyFileSafe, ensureDir, padBuild } from './paths';
import { toHistoryEntry } from '../core/metrics';
import { logger } from '../utils/logger';

const HISTORY_INDEX = 'history.json';

function indexFile(paths: ReportPaths): string {
  return path.join(paths.history, HISTORY_INDEX);
}

/** Reads the persisted execution history index (if any). */
export function readHistory(paths: ReportPaths): HistoryEntry[] {
  const file = indexFile(paths);
  if (!fs.existsSync(file)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf-8'));
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.entries)) return parsed.entries;
    return [];
  } catch {
    logger.warn('history.json was unreadable; starting a fresh execution history index.');
    return [];
  }
}

/** Upserts a run entry into the index and returns it in chronological order. */
export function mergeHistory(existing: HistoryEntry[], entry: HistoryEntry): HistoryEntry[] {
  const merged = existing.filter((e) => e.buildNumber !== entry.buildNumber);
  merged.push(entry);
  merged.sort((a, b) => new Date(a.executionDate).getTime() - new Date(b.executionDate).getTime());
  return merged;
}

/** Persists the accumulated history index. */
export function writeHistory(paths: ReportPaths, history: HistoryEntry[]): void {
  ensureDir(paths.history);
  fs.writeFileSync(indexFile(paths), JSON.stringify(history, null, 2), 'utf-8');
}

/**
 * Archives the current run under `history/build-NNN/`:
 * the structured JSON, the markdown summary, the HTML report and the raw entry.
 */
export function archiveBuild(report: ExecutionReport, paths: ReportPaths): void {
  const buildDir = path.join(paths.history, `build-${padBuild(report.metadata.buildNumber)}`);
  ensureDir(buildDir);

  copyFileSafe(path.join(paths.json, 'execution-results.json'), path.join(buildDir, 'execution-results.json'));
  copyFileSafe(path.join(paths.summary, 'summary.md'), path.join(buildDir, 'summary.md'));
  copyFileSafe(path.join(paths.html, 'execution-report.html'), path.join(buildDir, 'execution-report.html'));
  fs.writeFileSync(
    path.join(buildDir, 'history-entry.json'),
    JSON.stringify(toHistoryEntry(report), null, 2),
    'utf-8',
  );
  logger.info(`Archived build-${padBuild(report.metadata.buildNumber)} into reports/history/`);
}
