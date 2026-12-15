import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** Doctor sign-in page (login.html). */
export class LoginPage extends BasePage {
  readonly screen: ScreenKey = 'login';

  private static readonly EMAIL: ElementDescriptor = { id: 'email' };
  private static readonly PASSWORD: ElementDescriptor = { id: 'password' };
  private static readonly SUBMIT: ElementDescriptor = { id: 'login-btn' };
  private static readonly TOGGLE: ElementDescriptor = { id: 'toggle-pw' };
  private static readonly REMEMBER: ElementDescriptor = { id: 'remember-me' };

  protected pageFile(): string {
    return 'login.html';
  }

  protected anchors(): ElementDescriptor[] {
    return [{ id: 'login-form' }, { id: 'email' }, { id: 'login-btn' }, { css: '.login-form-card' }];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      login: async (data?: string) => {
        const [email, password] = this.splitPair(data);
        if (email) await this.type(LoginPage.EMAIL, email);
        if (password) await this.type(LoginPage.PASSWORD, password);
        await this.click(LoginPage.SUBMIT);
      },
      togglePassword: async () => {
        await this.click(LoginPage.TOGGLE);
      },
      rememberMe: async () => {
        await this.click(LoginPage.REMEMBER);
      },
    };
  }
}
