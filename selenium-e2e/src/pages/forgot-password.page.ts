import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** Forgot-password page (forgot-password.html) — this page exposes no ids. */
export class ForgotPasswordPage extends BasePage {
  readonly screen: ScreenKey = 'forgotPassword';

  protected pageFile(): string {
    return 'forgot-password.html';
  }

  protected anchors(): ElementDescriptor[] {
    return [
      { textContains: 'Password Recovery' },
      { css: '.app-bar' },
      { linkText: 'Back to Sign In' },
    ];
  }
}
