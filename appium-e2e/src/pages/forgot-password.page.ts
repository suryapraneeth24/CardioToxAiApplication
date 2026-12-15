import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** Forgot password — email capture screen. */
export class ForgotPasswordPage extends BasePage {
  readonly screen: ScreenKey = 'forgotPassword';

  private static readonly EMAIL: ElementDescriptor = { textContains: 'Email' };
  private static readonly SEND: ElementDescriptor = { textContains: 'Send' };

  protected anchors(): ElementDescriptor[] {
    return [
      { textContains: 'Forgot Password' },
      { textContains: 'Reset' },
      { textContains: 'Send' },
      { className: 'android.widget.EditText' },
    ];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      forgotPassword: async (data?: string) => {
        const email = (data || 'sarah.jenkins@cardiotox.ai').trim();
        await this.type(ForgotPasswordPage.EMAIL, email);
        if (await this.exists(ForgotPasswordPage.SEND, 1500)) {
          await this.tap(ForgotPasswordPage.SEND);
        }
      },
    };
  }
}
