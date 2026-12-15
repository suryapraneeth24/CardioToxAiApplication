import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** Per-patient analysis history. */
export class PatientHistoryPage extends BasePage {
  readonly screen: ScreenKey = 'patientHistory';

  protected anchors(): ElementDescriptor[] {
    return [
      { textContains: 'History' },
      { textContains: 'No active symptoms reported' },
      { textContains: 'Delete Record' },
      { textContains: 'Records' },
    ];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      deleteFirst: async () => {
        if (await this.exists({ textContains: 'Delete' }, 2000)) {
          await this.tap({ textContains: 'Delete' });
        }
      },
    };
  }
}
