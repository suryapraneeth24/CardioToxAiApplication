import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** Settings & profile page (settings.html). */
export class SettingsPage extends BasePage {
  readonly screen: ScreenKey = 'settings';

  protected pageFile(): string {
    return 'settings.html';
  }

  protected anchors(): ElementDescriptor[] {
    return [{ id: 'logout-btn' }, { id: 'save-profile-btn' }, { id: 'nav-settings' }];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      openSettings: async () => this.find({ id: 'save-profile-btn' }),
      saveProfile: async (data?: string) => {
        const [specialization, hospital, regid] = (data || '').split('/').map((p) => p.trim());
        if (specialization) await this.type({ id: 'doctor-specialization' }, specialization);
        if (hospital) await this.type({ id: 'doctor-hospital' }, hospital);
        if (regid) await this.type({ id: 'doctor-regid' }, regid);
        await this.click({ id: 'save-profile-btn' });
      },
      openGuidelines: async () => {
        await this.click({ id: 'view-guidelines-btn' });
        await this.click({ id: 'guidelines-close' });
      },
      logout: async () => {
        await this.click({ id: 'logout-btn' });
      },
    };
  }
}
