import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** Doctor registration screen. */
export class RegisterPage extends BasePage {
  readonly screen: ScreenKey = 'register';

  private static readonly NAME: ElementDescriptor = { textContains: 'Full Name' };
  private static readonly EMAIL: ElementDescriptor = { textContains: 'Email Address' };
  private static readonly PASSWORD: ElementDescriptor = { textContains: 'Password' };
  private static readonly CONFIRM: ElementDescriptor = { textContains: 'Confirm Password' };
  private static readonly SUBMIT: ElementDescriptor = { textContains: 'Create Account' };

  protected anchors(): ElementDescriptor[] {
    return [
      { textContains: 'Create Account' },
      { textContains: 'Full Name' },
      { textContains: 'Confirm Password' },
      { textContains: 'Already have an account' },
    ];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      register: async (data?: string) => {
        const [name, rest] = this.splitPair(data);
        const credentials = rest.split(' / ').map((p) => p.trim());
        const email = credentials[0] || rest;
        const password = credentials[1] || credentials[0] || '';
        await this.type(RegisterPage.NAME, name);
        await this.type(RegisterPage.EMAIL, email);
        await this.type(RegisterPage.PASSWORD, password);
        if (await this.exists(RegisterPage.CONFIRM, 1500)) {
          await this.type(RegisterPage.CONFIRM, password);
        }
        await this.tap(RegisterPage.SUBMIT);
      },
    };
  }
}
