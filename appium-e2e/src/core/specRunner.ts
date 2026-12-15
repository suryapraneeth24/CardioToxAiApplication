import { buildCatalog } from './catalog';
import { executeCase } from './executor';
import { getPage } from '../pages';
import { Priority } from './types';
import { logger } from '../utils/logger';

/** Priorities that are tagged `@smoke` so `MOCHA_GREP=@smoke` selects them. */
const SMOKE_PRIORITIES: ReadonlySet<Priority> = new Set<Priority>(['Critical', 'High']);

/**
 * Registers a Mocha suite that executes every catalogued test case belonging to
 * the supplied modules against a live Appium/UiAutomator2 device session.
 *
 * Spec titles are formatted as "<TC_ID> | <title> [@smoke]" so the custom
 * reporter can map results back to catalog metadata and the smoke Grep filter
 * can select the critical/high-priority subset.
 */
export function registerSuites(suiteTitle: string, modules: string[]): void {
  describe(suiteTitle, function () {
    const cases = buildCatalog().filter((tc) => modules.includes(tc.module));
    logger.info(`[live] ${suiteTitle}: ${cases.length} test cases across ${modules.length} modules`);

    for (const tc of cases) {
      const tag = SMOKE_PRIORITIES.has(tc.priority) ? ' @smoke' : '';
      it(`${tc.id} | ${tc.title}${tag}`, async function () {
        const result = await executeCase(tc, {
          mode: 'live',
          resolvePage: (screen) => getPage(screen),
          screenshot: undefined,
        });
        if (result.status !== 'PASS') {
          throw new Error(`[${tc.id}] ${result.error || 'Assertion failed'}`);
        }
      });
    }
  });
}
