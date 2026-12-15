import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** OCR results verification — clinician confirms extracted biomarker values. */
export class OcrVerificationPage extends BasePage {
  readonly screen: ScreenKey = 'ocrVerification';

  private static readonly CONFIRM: ElementDescriptor = { textContains: 'Confirm' };

  protected anchors(): ElementDescriptor[] {
    return [
      { textContains: 'Confirm' },
      { textContains: 'Verify' },
      { textContains: 'Required Fields Missing' },
      { textContains: 'Fill In Values' },
    ];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      confirmValues: async () => {
        if (await this.exists(OcrVerificationPage.CONFIRM, 2000)) {
          await this.tap(OcrVerificationPage.CONFIRM);
        }
      },
    };
  }
}
