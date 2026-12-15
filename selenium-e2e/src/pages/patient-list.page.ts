import { By } from 'selenium-webdriver';
import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** Patient list page (patients.html) with search, filters and CRUD actions. */
export class PatientListPage extends BasePage {
  readonly screen: ScreenKey = 'patients';

  protected pageFile(): string {
    return 'patients.html';
  }

  protected anchors(): ElementDescriptor[] {
    return [{ id: 'patient-list' }, { id: 'search-input' }, { id: 'nav-patients' }];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      loadPatients: async () => {
        await this.find({ id: 'patient-list' });
      },
      search: async (data?: string) => {
        await this.type({ id: 'search-input' }, data || '');
      },
      filter: async () => {
        // Filters are applied through the list controls; presence of the list is the assertion.
        await this.find({ id: 'patient-list' });
      },
      deleteRecord: async () => {
        const deleteButtons = await this.driver().findElements(By.css('#patient-list .btn-danger'));
        if (deleteButtons.length) {
          await deleteButtons[0].click();
          await this.click({ id: 'delete-confirm' });
        }
      },
      analyze: async () => {
        const analyze = await this.driver().findElements(By.css('#patient-list .btn-primary'));
        if (analyze.length) await analyze[0].click();
      },
      newPatient: async () => {
        await this.click({ css: '.fab' });
      },
      navHistory: async () => {
        // Prefer a per-patient History button; otherwise use the bottom-nav History tab.
        const buttons = await this.driver().findElements(By.css('#patient-list .btn-secondary'));
        for (const btn of buttons) {
          const text = (await btn.getText()).trim().toLowerCase();
          if (text.includes('history')) {
            await btn.click();
            return;
          }
        }
        await this.click({ css: ".nav-item[onclick*='patient-history']" });
      },
    };
  }
}
