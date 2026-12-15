import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** AI prediction screen — TFLite inference progress and risk handoff. */
export class AiPredictionPage extends BasePage {
  readonly screen: ScreenKey = 'aiPrediction';

  protected anchors(): ElementDescriptor[] {
    return [
      { textContains: 'Running AI Analysis' },
      { textContains: 'Analyzing' },
      { textContains: 'Prediction' },
      { className: 'android.widget.ProgressBar' },
    ];
  }
}
