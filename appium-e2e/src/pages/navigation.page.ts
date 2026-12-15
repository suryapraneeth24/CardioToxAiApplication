import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/**
 * Bottom navigation bar shared by Dashboard, Patient List, History and Settings.
 * Also used by the Authorization / Navigation modules which assert route guards.
 */
export class NavigationPage extends BasePage {
  readonly screen: ScreenKey = 'navigation';

  private static readonly HOME: ElementDescriptor = { textContains: 'Home' };
  private static readonly PATIENTS: ElementDescriptor = { textContains: 'Patients' };
  private static readonly HISTORY: ElementDescriptor = { textContains: 'History' };
  private static readonly SETTINGS: ElementDescriptor = { textContains: 'Settings' };

  protected anchors(): ElementDescriptor[] {
    return [
      { textContains: 'Home' },
      { textContains: 'Patients' },
      { textContains: 'Settings' },
      { textContains: 'CardioTox' },
    ];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      splash: async () => {
        // Splash auto-redirects; nothing to do beyond waiting for the shell.
      },
      navDashboard: async () => this.tap(NavigationPage.HOME),
      navPatients: async () => this.tap(NavigationPage.PATIENTS),
      navHistory: async () => this.tap(NavigationPage.HISTORY),
      navSettings: async () => this.tap(NavigationPage.SETTINGS),
      fullAuth: async () => {
        // Regression-only: exercises the tab shell after authentication.
        await this.tap(NavigationPage.HOME);
      },
      fullAnalysis: async () => {
        await this.tap(NavigationPage.PATIENTS);
      },
      resetFlow: async () => {
        // Handled by ForgotPassword/ResetPassword pages in live flows.
      },
    };
  }
}
