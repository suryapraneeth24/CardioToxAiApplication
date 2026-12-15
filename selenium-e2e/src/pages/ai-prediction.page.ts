import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** AI analysis progress page (ai-prediction.html). */
export class AiPredictionPage extends BasePage {
  readonly screen: ScreenKey = 'aiPrediction';

  protected pageFile(): string {
    return 'ai-prediction.html';
  }

  protected anchors(): ElementDescriptor[] {
    return [{ id: 'status-text' }, { css: '.loading-container' }, { css: '.ai-badge' }];
  }
}
