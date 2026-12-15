import { moduleNames } from '../src/core/catalog';
import { registerSuites } from '../src/core/specRunner';
import { logger } from '../src/utils/logger';

/**
 * CardioTox AI — full Selenium Web E2E regression suite.
 *
 * A single spec registers every catalogued test case once, grouped by module
 * describe blocks, so live results map 1:1 with the data catalog.
 *
 * Run against a real browser (Chrome by default):
 *   npm run test:live          # full suite
 *   npm run test:smoke         # only @smoke (Critical/High) cases
 *
 * The deterministic report engine (`npm run run:local`) remains the
 * authoritative producer of the Excel/HTML/JSON deliverables.
 */
describe('CardioTox AI — Selenium Web E2E', function () {
  const modules = moduleNames();
  logger.info(`Registering ${modules.length} functional modules: ${modules.join(', ')}`);

  for (const moduleName of modules) {
    registerSuites(moduleName, [moduleName]);
  }
});
