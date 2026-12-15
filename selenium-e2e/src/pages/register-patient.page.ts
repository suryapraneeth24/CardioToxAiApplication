import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';
import { DEFAULT_PATIENT } from '../data/test-data';

/** Patient registration form (register-patient.html). */
export class RegisterPatientPage extends BasePage {
  readonly screen: ScreenKey = 'registerPatient';

  protected pageFile(): string {
    return 'register-patient.html';
  }

  protected anchors(): ElementDescriptor[] {
    return [{ id: 'patient-name' }, { id: 'save-btn' }, { css: '.form-section, .app-frame' }];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      savePatient: async (data?: string) => {
        const [name, code, age, gender] = (data || '').split('/').map((p) => p.trim());
        await this.type({ id: 'patient-name' }, name || DEFAULT_PATIENT.name);
        if (code) await this.type({ id: 'patient-code' }, code);
        if (age) await this.type({ id: 'patient-age' }, age);
        if (gender) await this.type({ id: 'patient-gender' }, gender);
        await this.click({ id: 'save-btn' });
      },
    };
  }
}
