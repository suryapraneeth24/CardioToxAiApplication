import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** Doctor account registration page (register.html). */
export class RegisterPage extends BasePage {
  readonly screen: ScreenKey = 'register';

  private static readonly NAME: ElementDescriptor = { id: 'name' };
  private static readonly EMAIL: ElementDescriptor = { id: 'email' };
  private static readonly PASSWORD: ElementDescriptor = { id: 'password' };
  private static readonly CONFIRM: ElementDescriptor = { id: 'confirm-password' };
  private static readonly SUBMIT: ElementDescriptor = { id: 'register-btn' };

  protected pageFile(): string {
    return 'register.html';
  }

  protected anchors(): ElementDescriptor[] {
    return [{ id: 'register-form' }, { id: 'register-btn' }, { id: 'name' }];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      register: async (data?: string) => {
        const [name, email, password, confirm] = (data || '').split('/').map((p) => p.trim());
        if (name) await this.type(RegisterPage.NAME, name);
        if (email) await this.type(RegisterPage.EMAIL, email);
        if (password) await this.type(RegisterPage.PASSWORD, password);
        await this.type(RegisterPage.CONFIRM, confirm || password || '');
        await this.click(RegisterPage.SUBMIT);
      },
      togglePassword: async () => {
        await this.click({ id: 'toggle-pw' });
      },
    };
  }
}
