import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** Reset password — new credential capture screen. */
export class ResetPasswordPage extends BasePage {
  readonly screen: ScreenKey = 'resetPassword';

  private static readonly NEW_PASSWORD: ElementDescriptor = { textContains: 'New Password' };
  private static readonly SUBMIT: ElementDescriptor = { textContains: 'Reset' };

  protected anchors(): ElementDescriptor[] {
    return [
      { textContains: 'Reset Password' },
      { textContains: 'New Password' },
      { textContains: 'Update Password' },
      { className: 'android.widget.EditText' },
    ];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      resetPassword: async (data?: string) => {
        const password = (data || 'SecurePassword123!').trim();
        await this.type(ResetPasswordPage.NEW_PASSWORD, password);
        if (await this.exists(ResetPasswordPage.SUBMIT, 1500)) {
          await this.tap(ResetPasswordPage.SUBMIT);
        }
      },
    };
  }
}
