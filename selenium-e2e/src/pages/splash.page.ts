import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** Splash / launcher page (index.html) shown while the session is restored. */
export class SplashPage extends BasePage {
  readonly screen: ScreenKey = 'splash';

  protected pageFile(): string {
    return 'index.html';
  }

  protected anchors(): ElementDescriptor[] {
    return [
      { id: 'splash' },
      { textContains: 'CardioTox' },
      { css: '.splash-logo, .splash-logo-img' },
    ];
  }
}
