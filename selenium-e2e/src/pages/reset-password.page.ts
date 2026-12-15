import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** Reset-password page (reset-password.html). */
export class ResetPasswordPage extends BasePage {
  readonly screen: ScreenKey = 'resetPassword';

  protected pageFile(): string {
    return 'reset-password.html';
  }

  protected anchors(): ElementDescriptor[] {
    return [{ id: 'reset-form' }, { id: 'new-password' }, { id: 'reset-btn' }];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      submitReset: async (data?: string) => {
        const [password, confirm] = this.splitPair(data);
        await this.type({ id: 'new-password' }, password || 'Password123!');
        await this.type({ id: 'confirm-password' }, confirm || password || 'Password123!');
        await this.click({ id: 'reset-btn' });
      },
    };
  }
}
