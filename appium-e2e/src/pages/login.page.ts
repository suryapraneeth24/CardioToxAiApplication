import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** Doctor authentication screen. */
export class LoginPage extends BasePage {
  readonly screen: ScreenKey = 'login';

  private static readonly EMAIL: ElementDescriptor = { textContains: 'Email Address' };
  private static readonly PASSWORD: ElementDescriptor = { textContains: 'Password' };
  private static readonly SUBMIT: ElementDescriptor = { textContains: 'Sign In' };

  protected anchors(): ElementDescriptor[] {
    return [
      { textContains: 'Sign In' },
      { textContains: 'Email Address' },
      { textContains: 'Create Account' },
      { textContains: 'Forgot Password' },
    ];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      login: async (data?: string) => {
        const [email, password] = this.splitPair(data);
        await this.type(LoginPage.EMAIL, email);
        await this.type(LoginPage.PASSWORD, password);
        await this.tap(LoginPage.SUBMIT);
      },
    };
  }
}
