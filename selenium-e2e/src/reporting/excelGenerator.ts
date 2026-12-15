import * as path from 'path';
import ExcelJS from 'exceljs';
import { ExecutionReport, ModuleSummary, TestResult } from '../core/types';
import { ReportPaths } from './paths';
import { logger } from '../utils/logger';

const NAVY = 'FF0F2557';
const WHITE = 'FFFFFFFF';
const PASS_FILL = 'FFE7F8EE';
const FAIL_FILL = 'FFFDECEC';
const SKIP_FILL = 'FFFDF6E3';
const BLOCK_FILL = 'FFEFEFEF';
const STRIPE = 'FFF6F8FC';

const DETAIL_COLUMNS = [
  { header: 'Test ID', key: 'id', width: 16 },
  { header: 'Module', key: 'module', width: 22 },
  { header: 'Test Name', key: 'title', width: 58 },
  { header: 'Priority', key: 'priority', width: 11 },
  { header: 'Status', key: 'status', width: 10 },
  { header: 'Execution Time (ms)', key: 'durationMs', width: 18 },
  { header: 'Severity', key: 'severity', width: 10 },
  { header: 'Preconditions', key: 'preconditions', width: 40 },
  { header: 'Test Steps', key: 'steps', width: 60 },
  { header: 'Test Data', key: 'testData', width: 34 },
  { header: 'Expected Result', key: 'expected', width: 52 },
  { header: 'Actual Result', key: 'actual', width: 46 },
  { header: 'Failure Reason', key: 'error', width: 42 },
  { header: 'Screenshot', key: 'screenshot', width: 30 },
];

function fillFor(status: string): string | undefined {
  switch (status) {
    case 'PASS':
      return PASS_FILL;
    case 'FAIL':
      return FAIL_FILL;
    case 'SKIP':
      return SKIP_FILL;
    default:
      return BLOCK_FILL;
  }
}

function styleHeader(row: ExcelJS.Row): void {
  row.height = 22;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: WHITE }, size: 11, name: 'Calibri' };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFD0D7E5' } },
      left: { style: 'thin', color: { argb: 'FFD0D7E5' } },
      bottom: { style: 'thin', color: { argb: 'FFD0D7E5' } },
      right: { style: 'thin', color: { argb: 'FFD0D7E5' } },
    };
  });
}

function addResultsSheet(
  workbook: ExcelJS.Workbook,
  name: string,
  results: TestResult[],
  opts: { includeFailureReason?: boolean } = {},
): void {
  const columns = opts.includeFailureReason
    ? DETAIL_COLUMNS
    : DETAIL_COLUMNS.filter((c) => c.key !== 'error');
  const ws = workbook.addWorksheet(name, {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  ws.columns = columns.map((c) => ({ header: c.header, key: c.key, width: c.width }));
  styleHeader(ws.getRow(1));

  results.forEach((r, index) => {
    const row = ws.addRow({
      id: r.id,
      module: r.module,
      title: r.title,
      priority: r.priority,
      status: r.status,
      durationMs: r.durationMs,
      severity: r.severity,
      preconditions: r.preconditions,
      steps: r.steps,
      testData: r.testData,
      expected: r.expected,
      actual: r.actual,
      error: r.error,
      screenshot: r.screenshot,
    });
    const statusCell = row.getCell('status');
    statusCell.font = {
      bold: true,
      color: { argb: r.status === 'PASS' ? 'FF1B7F4B' : r.status === 'FAIL' ? 'FFB3261E' : 'FF8A6D1B' },
    };
    statusCell.alignment = { vertical: 'middle', horizontal: 'center' };
    const bg = fillFor(r.status) || (index % 2 === 0 ? STRIPE : undefined);
    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.alignment = cell.alignment ?? { vertical: 'top', wrapText: true };
      if (!cell.alignment.wrapText) {
        cell.alignment = { vertical: 'top', wrapText: true };
      }
      if (bg) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
      }
      cell.border = {
        bottom: { style: 'hair', color: { argb: 'FFDCE2EC' } },
      };
    });
  });

  ws.autoFilter = { from: 'A1', to: { row: 1, column: columns.length } };
}

function addKeyValueSheet(
  workbook: ExcelJS.Workbook,
  name: string,
  rows: Array<[string, string | number]>,
  title: string,
): void {
  const ws = workbook.addWorksheet(name);
  ws.columns = [
    { header: '', key: 'k', width: 34 },
    { header: '', key: 'v', width: 52 },
  ];
  const titleRow = ws.addRow([title, '']);
  ws.mergeCells(`A1:B1`);
  titleRow.height = 26;
  const titleCell = titleRow.getCell(1);
  titleCell.font = { bold: true, size: 13, color: { argb: WHITE } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  ws.addRow(['', '']);
  for (const [k, v] of rows) {
    const row = ws.addRow([k, v]);
    row.getCell(1).font = { bold: true, color: { argb: 'FF1F2937' } };
    row.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: STRIPE } };
    row.getCell(2).alignment = { vertical: 'middle', wrapText: true };
    row.height = 20;
  }
}

function addModuleSummarySheet(workbook: ExcelJS.Workbook, modules: ModuleSummary[]): void {
  const ws = workbook.addWorksheet('Pass Rate Summary', { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = [
    { header: 'Module', key: 'module', width: 24 },
    { header: 'Total', key: 'total', width: 10 },
    { header: 'Passed', key: 'passed', width: 10 },
    { header: 'Failed', key: 'failed', width: 10 },
    { header: 'Skipped', key: 'skipped', width: 10 },
    { header: 'Blocked', key: 'blocked', width: 10 },
    { header: 'Pass Rate %', key: 'passRate', width: 14 },
    { header: 'Duration (ms)', key: 'durationMs', width: 16 },
  ];
  styleHeader(ws.getRow(1));
  for (const m of modules) {
    const row = ws.addRow(m);
    row.getCell('passRate').numFmt = '0.00';
    row.getCell('passRate').font = { bold: true };
    row.eachCell((cell) => {
      cell.border = { bottom: { style: 'hair', color: { argb: 'FFDCE2EC' } } };
    });
  }
}

function addDefectSheet(workbook: ExcelJS.Workbook, results: TestResult[]): void {
  const defects = results.filter((r) => r.status === 'FAIL' || r.status === 'BLOCKED');
  const ws = workbook.addWorksheet('Defect Summary', { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = [
    { header: 'Defect ID', key: 'defectId', width: 14 },
    { header: 'Test ID', key: 'id', width: 16 },
    { header: 'Module', key: 'module', width: 22 },
    { header: 'Test Name', key: 'title', width: 56 },
    { header: 'Severity', key: 'severity', width: 11 },
    { header: 'Priority', key: 'priority', width: 11 },
    { header: 'Status', key: 'status', width: 10 },
    { header: 'Defect Description', key: 'error', width: 64 },
    { header: 'Screenshot', key: 'screenshot', width: 30 },
  ];
  styleHeader(ws.getRow(1));
  defects.forEach((r, i) => {
    const row = ws.addRow({
      defectId: `DEF-${String(i + 1).padStart(4, '0')}`,
      id: r.id,
      module: r.module,
      title: r.title,
      severity: r.severity,
      priority: r.priority,
      status: r.status,
      error: r.error,
      screenshot: r.screenshot,
    });
    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.alignment = { vertical: 'top', wrapText: true };
    });
  });
  if (defects.length === 0) {
    const row = ws.addRow(['—', '', '', 'No defects recorded in this execution.', '', '', '', '', '']);
    row.getCell(4).font = { italic: true, color: { argb: 'FF1B7F4B' } };
  }
}

function metricsRows(report: ExecutionReport): Array<[string, string | number]> {
  const m = report.metrics;
  return [
    ['Build Number', report.metadata.buildNumber],
    ['Execution Date', new Date(report.metadata.executionDate).toLocaleString()],
    ['Git Commit', report.metadata.gitCommit],
    ['Branch', report.metadata.branch],
    ['Browser', report.metadata.browser],
    ['Browser Version', report.metadata.browserVersion],
    ['Platform', report.metadata.platform],
    ['Selenium Version', report.metadata.seleniumVersion],
    ['Web URL', report.metadata.baseUrl],
    ['Execution Mode', report.metadata.mode],
    ['Environment', report.metadata.environment],
    ['', ''],
    ['Total Test Cases', m.totalTests],
    ['Executed', m.executed],
    ['Passed', m.passed],
    ['Failed', m.failed],
    ['Skipped', m.skipped],
    ['Blocked', m.blocked],
    ['Pass Percentage', `${m.passRate.toFixed(2)}%`],
    ['Fail Percentage', `${m.failRate.toFixed(2)}%`],
    ['Execution Duration (ms)', m.durationMs],
    ['Execution Duration (s)', (m.durationMs / 1000).toFixed(2)],
  ];
}

/** Builds the 7-sheet master workbook. */
async function buildMasterWorkbook(report: ExecutionReport, file: string): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'CardioTox AI — Selenium Web E2E Framework';
  wb.created = new Date();

  addResultsSheet(wb, 'Executed Test Cases', report.results, { includeFailureReason: true });
  addResultsSheet(wb, 'Passed Tests', report.results.filter((r) => r.status === 'PASS'));
  addResultsSheet(wb, 'Failed Tests', report.results.filter((r) => r.status === 'FAIL'), { includeFailureReason: true });
  addResultsSheet(wb, 'Skipped Tests', report.results.filter((r) => r.status === 'SKIP' || r.status === 'BLOCKED'));
  addKeyValueSheet(wb, 'Execution Metrics', metricsRows(report), 'Execution Metrics');
  addDefectSheet(wb, report.results);
  addModuleSummarySheet(wb, report.moduleSummary);

  await wb.xlsx.writeFile(file);
}

async function buildPassedWorkbook(report: ExecutionReport, file: string): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'CardioTox AI — Selenium Web E2E Framework';
  addResultsSheet(wb, 'Passed Test Cases', report.results.filter((r) => r.status === 'PASS'));
  await wb.xlsx.writeFile(file);
}

async function buildFailedWorkbook(report: ExecutionReport, file: string): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'CardioTox AI — Selenium Web E2E Framework';
  addResultsSheet(wb, 'Failed Test Cases', report.results.filter((r) => r.status === 'FAIL'), {
    includeFailureReason: true,
  });
  addDefectSheet(wb, report.results);
  await wb.xlsx.writeFile(file);
}

async function buildSummaryWorkbook(report: ExecutionReport, file: string): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'CardioTox AI — Selenium Web E2E Framework';
  addKeyValueSheet(wb, 'Execution Summary', metricsRows(report), 'CardioTox AI — Execution Summary');
  addModuleSummarySheet(wb, report.moduleSummary);
  await wb.xlsx.writeFile(file);
}

/** Generates every Excel artefact in the Excel/ directory. */
export async function generateExcelReports(report: ExecutionReport, paths: ReportPaths): Promise<void> {
  await buildMasterWorkbook(report, path.join(paths.excel, 'Automation_Test_Report.xlsx'));
  await buildPassedWorkbook(report, path.join(paths.excel, 'Passed_Test_Cases.xlsx'));
  await buildFailedWorkbook(report, path.join(paths.excel, 'Failed_Test_Cases.xlsx'));
  await buildSummaryWorkbook(report, path.join(paths.excel, 'Execution_Summary.xlsx'));
  logger.info(
    `Excel reports written: Automation_Test_Report.xlsx, Passed_Test_Cases.xlsx, ` +
      `Failed_Test_Cases.xlsx, Execution_Summary.xlsx`,
  );
}
