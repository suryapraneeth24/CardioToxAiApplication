import * as fs from 'fs';
import * as path from 'path';
import { ExecutionReport } from '../core/types';
import { ReportPaths } from './paths';
import { logger } from '../utils/logger';

/** Serialises the full structured report to JSON/execution-results.json. */
export function generateJsonReport(report: ExecutionReport, paths: ReportPaths): void {
  const payload = {
    ...report,
    automationFramework: 'Appium 2.x / UiAutomator2 (WebdriverIO + TypeScript)',
    generatedBy: 'CardioTox AI Appium E2E Framework',
  };
  const file = path.join(paths.json, 'execution-results.json');
  fs.writeFileSync(file, JSON.stringify(payload, null, 2), 'utf-8');
  logger.info(`JSON report written: ${path.basename(file)}`);
}
