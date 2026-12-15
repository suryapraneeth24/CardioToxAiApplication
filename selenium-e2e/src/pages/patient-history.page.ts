import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';

/** Patient history timeline page (patient-history.html). */
export class PatientHistoryPage extends BasePage {
  readonly screen: ScreenKey = 'patientHistory';

  protected pageFile(): string {
    return 'patient-history.html';
  }

  /** The timeline view expects a patientId; without it the selector renders instead. */
  protected requiredQuery(): string {
    return 'patientId=PT-0001';
  }

  protected anchors(): ElementDescriptor[] {
    return [{ id: 'history-content' }, { id: 'history-title' }, { id: 'nav-history' }];
  }
}
