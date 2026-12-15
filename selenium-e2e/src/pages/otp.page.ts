import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** One-time-password verification page (otp-verify.html). */
export class OtpPage extends BasePage {
  readonly screen: ScreenKey = 'otp';

  protected pageFile(): string {
    return 'otp-verify.html';
  }

  protected anchors(): ElementDescriptor[] {
    return [{ id: 'otp-group' }, { id: 'verify-btn' }, { id: 'email-display' }];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      verifyOtp: async (data?: string) => {
        const digits = (data || '123456').replace(/\D/g, '').padEnd(6, '0').slice(0, 6);
        for (let i = 0; i < 6; i++) {
          // eslint-disable-next-line no-await-in-loop
          await this.type({ id: `otp-${i}` }, digits[i]);
        }
        await this.click({ id: 'verify-btn' });
      },
      resendOtp: async () => {
        await this.click({ id: 'resend-btn' });
      },
    };
  }
}
