import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** Clinician dashboard with KPI cards and quick actions. */
export class DashboardPage extends BasePage {
  readonly screen: ScreenKey = 'dashboard';

  private static readonly NEW_PATIENT: ElementDescriptor = { textContains: 'New Patient' };
  private static readonly ANALYZE: ElementDescriptor = { textContains: 'Analyze' };

  protected anchors(): ElementDescriptor[] {
    return [
      { textContains: 'New Patient' },
      { textContains: 'Analyze' },
      { textContains: 'Dashboard' },
      { textContains: 'Total Patients' },
    ];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      dashboard: async () => {
        // KPI cards are read-only; presence of the screen is the assertion.
      },
      newPatient: async () => this.tap(DashboardPage.NEW_PATIENT),
      analyze: async () => this.tap(DashboardPage.ANALYZE),
    };
  }
}
