import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** Splash / launcher screen shown while the session is restored. */
export class SplashPage extends BasePage {
  readonly screen: ScreenKey = 'splash';

  protected anchors(): ElementDescriptor[] {
    return [
      { textContains: 'CardioTox' },
      { accessibilityId: 'CardioTox AI' },
      { textContains: 'Loading' },
      { className: 'android.widget.ProgressBar' },
    ];
  }
}
