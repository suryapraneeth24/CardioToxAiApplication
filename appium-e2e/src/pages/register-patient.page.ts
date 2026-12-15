import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** Patient intake form (demographics, exposure, symptoms, notes). */
export class RegisterPatientPage extends BasePage {
  readonly screen: ScreenKey = 'registerPatient';

  private static readonly NAME: ElementDescriptor = { textContains: 'Patient Name' };
  private static readonly AGE: ElementDescriptor = { textContains: 'Age' };
  private static readonly OCCUPATION: ElementDescriptor = { textContains: 'Occupation' };
  private static readonly NOTES: ElementDescriptor = { textContains: 'Clinical observation notes' };
  private static readonly SUBMIT: ElementDescriptor = { textContains: 'Save' };

  protected anchors(): ElementDescriptor[] {
    return [
      { textContains: 'Patient Name' },
      { textContains: 'Age' },
      { textContains: 'Occupation' },
      { textContains: 'Clinical observation notes' },
    ];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      newPatient: async (data?: string) => {
        const [name, rest] = this.splitPair(data);
        const fields = rest.split(' / ').map((p) => p.trim());
        await this.type(RegisterPatientPage.NAME, name || 'Alex Mercer');
        await this.type(RegisterPatientPage.AGE, fields[0] || '52');
        await this.type(RegisterPatientPage.OCCUPATION, fields[2] || 'Smelter Worker');
        await this.swipeUp();
        if (await this.exists(RegisterPatientPage.SUBMIT, 2000)) {
          await this.tap(RegisterPatientPage.SUBMIT);
        }
      },
      save: async () => {
        await this.swipeUp();
        if (await this.exists(RegisterPatientPage.SUBMIT, 2000)) {
          await this.tap(RegisterPatientPage.SUBMIT);
        }
      },
    };
  }
}
