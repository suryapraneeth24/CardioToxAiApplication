import * as path from 'path';
import { By } from 'selenium-webdriver';
import { BasePage, ElementDescriptor } from './base.page';
import { ScreenKey } from '../core/types';
import { ENV } from '../config/env';

/** Multi-document upload page (upload-reports.html). */
export class UploadReportsPage extends BasePage {
  readonly screen: ScreenKey = 'uploadReports';

  protected pageFile(): string {
    return 'upload-reports.html';
  }

  /** upload-reports.js redirects to patients.html unless a patientId is present. */
  protected requiredQuery(): string {
    return 'patientId=PT-0001';
  }

  protected anchors(): ElementDescriptor[] {
    return [{ id: 'zone-ECG' }, { id: 'proceed-btn' }, { css: '.upload-grid' }];
  }

  protected actions(): Record<string, (data?: string) => Promise<void>> {
    return {
      upload: async () => {
        // Attach a fixture to the ECG file input when one is available.
        const fixture = path.join(ENV.rootDir, 'resources', 'fixtures', 'mock_ecg.png');
        const inputs = await this.driver().findElements(By.css('#file-ECG'));
        if (inputs.length && (await this.fileExists(fixture))) {
          await inputs[0].sendKeys(fixture);
        }
      },
    };
  }

  private async fileExists(file: string): Promise<boolean> {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const fs = require('fs') as typeof import('fs');
    return fs.existsSync(file);
  }
}
