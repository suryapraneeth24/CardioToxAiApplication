import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** Clinician dashboard with KPI cards and quick actions (dashboard.html). */
export class DashboardPage extends BasePage {
  readonly screen: ScreenKey = 'dashboard';

  protected pageFile(): string {
    return 'dashboard.html';
  }

  protected anchors(): ElementDescriptor[] {
    return [{ id: 'user-name' }, { id: 'stat-patients' }, { id: 'nav-home' }, { css: '.app-frame' }];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      newPatient: async () => this.click({ css: '#qa-new-patient, .qa-new-patient' }),
      analyze: async () => this.click({ css: '#qa-analyze, .qa-analyze' }),
      openSettings: async () => this.click({ id: 'settings-btn' }),
      reload: async () => this.driver().navigate().refresh(),
      splash: async () => this.driver().get(this.url()),
      toastSuccess: async () => this.toast('Saved successfully.', 'success'),
      toastError: async () => this.toast('Something went wrong.', 'error'),
      toastInfo: async () => this.toast('Analysis queued.', 'info'),
    };
  }

  private async toast(message: string, type: string): Promise<void> {
    await this.executeScript(
      `if (window.showToast) { window.showToast(${JSON.stringify(message)}, ${JSON.stringify(type)}); }`,
    );
  }
}
