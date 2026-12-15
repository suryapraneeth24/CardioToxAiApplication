import { moduleNames } from '../src/core/catalog';
import { registerSuites } from '../src/core/specRunner';
import { logger } from '../src/utils/logger';

/**
 * CardioTox AI — full Appium E2E regression suite.
 *
 * A single spec registers every catalogued test case once, grouped by module
 * describe blocks, so results map 1:1 with the data catalog and the custom
 * WebdriverIO reporter.
 *
 * Run against a device/emulator (Appium server + UiAutomator2 required):
 *   npm run test:live          # full suite
 *   npm run test:smoke         # only @smoke (Critical/High) cases
 */
describe('CardioTox AI — Android Appium E2E', function () {
  const modules = moduleNames();
  logger.info(`Registering ${modules.length} functional modules: ${modules.join(', ')}`);

  for (const moduleName of modules) {
    registerSuites(`${moduleName}`, [moduleName]);
  }
});
