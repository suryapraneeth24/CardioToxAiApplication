import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** OCR verification page (ocr-verify.html). */
export class OcrVerifyPage extends BasePage {
  readonly screen: ScreenKey = 'ocrVerify';

  protected pageFile(): string {
    return 'ocr-verify.html';
  }

  protected anchors(): ElementDescriptor[] {
    return [{ id: 'f-heartRate' }, { id: 'run-analysis-btn' }, { css: '.verify-card' }];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      verifyOcr: async () => {
        await this.type({ id: 'f-heartRate' }, '78');
        await this.type({ id: 'f-qtc' }, '460');
        await this.type({ id: 'f-bloodArsenic' }, '180');
      },
      runAnalysis: async () => {
        await this.click({ id: 'run-analysis-btn' });
      },
    };
  }
}
