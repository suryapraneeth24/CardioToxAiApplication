import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** Patient list with search, filter and CRUD entry points. */
export class PatientListPage extends BasePage {
  readonly screen: ScreenKey = 'patientList';

  private static readonly SEARCH: ElementDescriptor = { textContains: 'Search patients' };
  private static readonly REGISTER_FIRST: ElementDescriptor = { textContains: 'Register Your First Patient' };

  protected anchors(): ElementDescriptor[] {
    return [
      { textContains: 'Search patients' },
      { textContains: 'Patients' },
      { textContains: 'Register Your First Patient' },
      { textContains: 'No Patients Registered' },
    ];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      search: async (data?: string) => {
        await this.type(PatientListPage.SEARCH, data || 'Alex');
      },
      clearSearch: async () => {
        await this.type(PatientListPage.SEARCH, '');
      },
      openFirstPatient: async () => {
        if (await this.exists(PatientListPage.REGISTER_FIRST, 2000)) {
          await this.tap(PatientListPage.REGISTER_FIRST);
        }
      },
    };
  }
}
