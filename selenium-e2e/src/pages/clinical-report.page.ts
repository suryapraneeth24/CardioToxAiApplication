import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** Clinical risk report page (clinical-report.html). */
export class ClinicalReportPage extends BasePage {
  readonly screen: ScreenKey = 'clinicalReport';

  protected pageFile(): string {
    return 'clinical-report.html';
  }

  /** clinical-report.js redirects to dashboard.html unless a recordId is present. */
  protected requiredQuery(): string {
    return 'recordId=REC-0001';
  }

  protected anchors(): ElementDescriptor[] {
    return [{ id: 'report-id' }, { id: 'overall-score' }, { css: '.report-card' }];
  }
}
