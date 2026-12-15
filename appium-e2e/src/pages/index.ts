import { IPage, ScreenKey } from '../core/types';
import { BasePage } from './base.page';
import { SplashPage } from './splash.page';
import { LoginPage } from './login.page';
import { RegisterPage } from './register.page';
import { OtpPage } from './otp.page';
import { ForgotPasswordPage } from './forgot-password.page';
import { ResetPasswordPage } from './reset-password.page';
import { DashboardPage } from './dashboard.page';
import { PatientListPage } from './patient-list.page';
import { PatientHistoryPage } from './patient-history.page';
import { RegisterPatientPage } from './register-patient.page';
import { UploadReportsPage } from './upload-reports.page';
import { OcrProcessingPage } from './ocr-processing.page';
import { OcrVerificationPage } from './ocr-verification.page';
import { AiPredictionPage } from './ai-prediction.page';
import { ClinicalReportPage } from './clinical-report.page';
import { SettingsPage } from './settings.page';
import { NavigationPage } from './navigation.page';

/**
 * Page Object registry.
 *
 * Page Objects are stateless — they resolve elements against the active
 * WebdriverIO `browser` session — so a single instance per screen is reused.
 */
const REGISTRY: Record<ScreenKey, IPage> = {
  splash: new SplashPage(),
  login: new LoginPage(),
  register: new RegisterPage(),
  otp: new OtpPage(),
  forgotPassword: new ForgotPasswordPage(),
  resetPassword: new ResetPasswordPage(),
  dashboard: new DashboardPage(),
  patientList: new PatientListPage(),
  patientHistory: new PatientHistoryPage(),
  registerPatient: new RegisterPatientPage(),
  uploadReports: new UploadReportsPage(),
  ocrProcessing: new OcrProcessingPage(),
  ocrVerification: new OcrVerificationPage(),
  aiPrediction: new AiPredictionPage(),
  clinicalReport: new ClinicalReportPage(),
  settings: new SettingsPage(),
  navigation: new NavigationPage(),
};

/** Resolves the Page Object bound to a logical screen key. */
export function getPage(screen: ScreenKey): IPage {
  const page = REGISTRY[screen];
  if (!page) {
    throw new Error(`No Page Object registered for screen "${screen}".`);
  }
  return page;
}

export {
  BasePage,
  SplashPage,
  LoginPage,
  RegisterPage,
  OtpPage,
  ForgotPasswordPage,
  ResetPasswordPage,
  DashboardPage,
  PatientListPage,
  PatientHistoryPage,
  RegisterPatientPage,
  UploadReportsPage,
  OcrProcessingPage,
  OcrVerificationPage,
  AiPredictionPage,
  ClinicalReportPage,
  SettingsPage,
  NavigationPage,
};
