import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** OCR extraction progress screen shown while ML Kit processes uploads. */
export class OcrProcessingPage extends BasePage {
  readonly screen: ScreenKey = 'ocrProcessing';

  protected anchors(): ElementDescriptor[] {
    return [
      { textContains: 'OCR' },
      { textContains: 'Processing' },
      { textContains: 'Extracting' },
      { className: 'android.widget.ProgressBar' },
    ];
  }
}
