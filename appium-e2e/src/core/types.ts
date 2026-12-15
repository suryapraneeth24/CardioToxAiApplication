/**
 * CardioTox AI — Appium E2E framework core contracts.
 * These types are the single source of truth shared by the catalog, the executor,
 * the WebdriverIO reporter and every report generator.
 */

export type Priority = 'Critical' | 'High' | 'Medium' | 'Low';
export type Severity = 'Critical' | 'Major' | 'Minor';
export type TestStatus = 'PASS' | 'FAIL' | 'SKIP' | 'BLOCKED';

/** Execution mode: live = real Appium/UiAutomator2 device session, deterministic = contract verification without a device. */
export type AutomationMode = 'live' | 'deterministic';

/** Logical Android screen keys used to resolve Page Objects. */
export type ScreenKey =
  | 'splash'
  | 'login'
  | 'register'
  | 'otp'
  | 'forgotPassword'
  | 'resetPassword'
  | 'dashboard'
  | 'patientList'
  | 'patientHistory'
  | 'registerPatient'
  | 'uploadReports'
  | 'ocrProcessing'
  | 'ocrVerification'
  | 'aiPrediction'
  | 'clinicalReport'
  | 'settings'
  | 'navigation';

/** A single executable test case definition (data-driven). */
export interface TestCaseDef {
  id: string;
  module: string;
  screen: ScreenKey;
  title: string;
  priority: Priority;
  severity: Severity;
  preconditions: string;
  steps: string[];
  testData: string;
  expected: string;
  /** Optional lightweight action reference used by the live executor. */
  action?: string;
}

/** The outcome of a single executed test case. */
export interface TestResult {
  id: string;
  module: string;
  screen: ScreenKey;
  title: string;
  priority: Priority;
  severity: Severity;
  status: TestStatus;
  durationMs: number;
  preconditions: string;
  steps: string;
  testData: string;
  expected: string;
  actual: string;
  error: string;
  screenshot: string;
  log: string;
  automation: string;
  timestamp: string;
}

/** Run-level environment / build metadata. */
export interface RunMetadata {
  buildNumber: string;
  executionDate: string;
  gitCommit: string;
  branch: string;
  apkVersion: string;
  device: string;
  androidVersion: string;
  appiumVersion: string;
  platform: string;
  environment: string;
  mode: AutomationMode;
}

/** Aggregated metrics for one module. */
export interface ModuleSummary {
  module: string;
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  blocked: number;
  passRate: number;
  durationMs: number;
}

/** Aggregated run metrics. */
export interface RunMetrics {
  totalTests: number;
  executed: number;
  passed: number;
  failed: number;
  skipped: number;
  blocked: number;
  passRate: number;
  failRate: number;
  durationMs: number;
}

/** Full execution report consumed by the report generators. */
export interface ExecutionReport {
  metadata: RunMetadata;
  metrics: RunMetrics;
  moduleSummary: ModuleSummary[];
  results: TestResult[];
  generatedAt: string;
}

/**
 * Contract implemented by every Page Object.
 * In live mode `assertLoaded()` performs a real UiAutomator2 element check.
 */
export interface IPage {
  readonly screen: ScreenKey;
  /** Waits for the screen's anchor element and throws when it is not present. */
  assertLoaded(): Promise<void>;
  /** Executes an optional, named screen action (used by a subset of live cases). */
  perform(action: string, data?: string): Promise<void>;
}

/** Resolver that maps a logical screen key to a driver-bound Page Object. */
export type PageResolver = (screen: ScreenKey) => IPage;

/** Summary entry persisted into the historical trend index. */
export interface HistoryEntry {
  buildNumber: string;
  executionDate: string;
  gitCommit: string;
  branch: string;
  totalTests: number;
  passed: number;
  failed: number;
  skipped: number;
  blocked: number;
  passRate: number;
  durationMs: number;
}
