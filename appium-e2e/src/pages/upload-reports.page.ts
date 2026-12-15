import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** Report upload screen (ECG, arsenic, biomarkers, echo). */
export class UploadReportsPage extends BasePage {
  readonly screen: ScreenKey = 'uploadReports';

  private static readonly UPLOAD: ElementDescriptor = { textContains: 'Upload' };
  private static readonly CONTINUE: ElementDescriptor = { textContains: 'Continue' };

  protected anchors(): ElementDescriptor[] {
    return [
      { textContains: 'Upload' },
      { textContains: 'ECG' },
      { textContains: 'Continue' },
      { textContains: 'Reports' },
    ];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      upload: async () => {
        if (await this.exists(UploadReportsPage.UPLOAD, 2000)) {
          await this.tap(UploadReportsPage.UPLOAD);
        }
        if (await this.exists({ textContains: 'Choose from Gallery' }, 2000)) {
          await this.tap({ textContains: 'Choose from Gallery' });
        }
      },
      continueToOcr: async () => {
        if (await this.exists(UploadReportsPage.CONTINUE, 2000)) {
          await this.tap(UploadReportsPage.CONTINUE);
        }
      },
    };
  }
}
