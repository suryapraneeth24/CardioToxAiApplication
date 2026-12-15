import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** OTP verification screen used by registration and password reset. */
export class OtpPage extends BasePage {
  readonly screen: ScreenKey = 'otp';

  private static readonly OTP_FIELD: ElementDescriptor = { className: 'android.widget.EditText' };
  private static readonly VERIFY: ElementDescriptor = { textContains: 'Verify' };

  protected anchors(): ElementDescriptor[] {
    return [
      { textContains: 'Verify' },
      { textContains: 'OTP' },
      { textContains: 'verification code' },
      { className: 'android.widget.EditText' },
    ];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      otp: async (data?: string) => {
        const code = data && /^\d+$/.test(data.trim()) ? data.trim() : '123456';
        await this.type(OtpPage.OTP_FIELD, code);
        if (await this.exists(OtpPage.VERIFY, 1500)) {
          await this.tap(OtpPage.VERIFY);
        }
      },
    };
  }
}
