import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';
import { ENV } from '../config/env';

/**
 * Shared bottom-navigation shell.
 *
 * Also used by the Authorization / Navigation / Regression modules which assert
 * route guards and cross-page journeys.
 */
export class NavigationPage extends BasePage {
  readonly screen: ScreenKey = 'navigation';

  protected pageFile(): string {
    return 'dashboard.html';
  }

  protected anchors(): ElementDescriptor[] {
    return [{ id: 'nav-home' }, { css: '.bottom-nav, .nav-item' }, { css: '.app-frame' }];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      navDashboard: async () => this.click({ id: 'nav-home' }),
      navPatients: async () => this.click({ id: 'nav-patients' }),
      navHistory: async () => this.click({ id: 'nav-history' }),
      navSettings: async () => this.click({ id: 'nav-settings' }),
      logout: async () => {
        await this.driver().get(`${this.url().replace('dashboard.html', 'settings.html')}`);
        await this.click({ id: 'logout-btn' });
      },
      guardDashboard: async () => {
        await this.driver().get(this.url());
      },
      splash: async () => {
        await this.driver().get(`${this.url().replace('dashboard.html', 'index.html')}`);
      },
      fullAuth: async () => {
        await this.find({ id: 'nav-home' });
      },
      fullAnalysis: async () => {
        await this.click({ id: 'nav-patients' });
      },
      resetFlow: async () => {
        await this.driver().get(`${this.url().replace('dashboard.html', 'forgot-password.html')}`);
      },
      smokeSweep: async () => {
        await this.find({ id: 'nav-home' });
      },
      viewport: async (data?: string) => {
        const match = /(\d+)\s*x\s*(\d+)/.exec(data || '');
        if (match) {
          await this.driver().manage().window().setRect({ width: +match[1], height: +match[2] });
        }
      },
      a11yAudit: async () => {
        await this.executeScript('return document.querySelectorAll("input, select, textarea, button, a").length;');
      },
      perfBudget: async () => {
        await this.find({ css: '.app-frame' });
      },
      offline: async () => {
        await this.driver().navigate().refresh();
      },
    };
  }

  /** Convenience accessor used by the live smoke sweep. */
  protected baseHost(): string {
    return ENV.baseUrl;
  }
}
