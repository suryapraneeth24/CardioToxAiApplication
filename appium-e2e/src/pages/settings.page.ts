import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** Settings & calibration screen — profile, security, cache, about, logout. */
export class SettingsPage extends BasePage {
  readonly screen: ScreenKey = 'settings';

  private static readonly LOGOUT: ElementDescriptor = { textContains: 'Logout' };
  private static readonly EDIT_PROFILE: ElementDescriptor = { textContains: 'Edit Profile' };

  protected anchors(): ElementDescriptor[] {
    return [
      { textContains: 'Settings' },
      { textContains: 'Edit Profile' },
      { textContains: 'Security' },
      { textContains: 'Application Version' },
    ];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      logout: async () => {
        await this.swipeUp();
        if (await this.exists(SettingsPage.LOGOUT, 2000)) {
          await this.tap(SettingsPage.LOGOUT);
          if (await this.exists({ text: 'Logout' }, 2000)) {
            await this.tap({ text: 'Logout' });
          }
        }
      },
      editProfile: async () => {
        if (await this.exists(SettingsPage.EDIT_PROFILE, 2000)) {
          await this.tap(SettingsPage.EDIT_PROFILE);
        }
      },
    };
  }
}
