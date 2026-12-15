import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** Clinical risk report — the final deliverable of the analysis flow. */
export class ClinicalReportPage extends BasePage {
  readonly screen: ScreenKey = 'clinicalReport';

  private static readonly SHARE: ElementDescriptor = { textContains: 'Share Report' };
  private static readonly BACK: ElementDescriptor = { textContains: 'Dashboard' };

  protected anchors(): ElementDescriptor[] {
    return [
      { textContains: 'Cardiotoxicity Risk Report' },
      { textContains: 'Model Confidence' },
      { textContains: 'Clinical Disclaimer' },
      { textContains: 'CardioTox AI' },
    ];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      share: async () => {
        if (await this.exists(ClinicalReportPage.SHARE, 2000)) {
          await this.tap(ClinicalReportPage.SHARE);
        }
      },
      backToDashboard: async () => {
        if (await this.exists(ClinicalReportPage.BACK, 2000)) {
          await this.tap(ClinicalReportPage.BACK);
        }
      },
    };
  }
}
