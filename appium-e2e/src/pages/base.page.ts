import { browser, $ } from '@wdio/globals';
import { ENV } from '../config/env';
import { IPage, ScreenKey } from '../core/types';
import { logger } from '../utils/logger';

/**
 * A logical element descriptor.
 *
 * CardioTox AI is a Jetpack Compose application, so it has no Android resource
 * ids. Page Objects therefore locate elements through accessibility ids
 * (content-description), visible text or UiAutomator class selectors.
 */
export interface ElementDescriptor {
  /** Maps to the Android content-description (WDIO `~accessibilityId`). */
  accessibilityId?: string;
  /** Exact visible text match. */
  text?: string;
  /** Partial visible text match (preferred for Compose). */
  textContains?: string;
  /** Partial content-description match. */
  descriptionContains?: string;
  /** Android class name, e.g. android.widget.EditText. */
  className?: string;
}

export function toSelector(d: ElementDescriptor): string {
  if (d.accessibilityId) return `~${d.accessibilityId}`;
  if (d.text) return `android=new UiSelector().text("${d.text}")`;
  if (d.textContains) return `android=new UiSelector().textContains("${d.textContains}")`;
  if (d.descriptionContains) return `android=new UiSelector().descriptionContains("${d.descriptionContains}")`;
  if (d.className) return `android=new UiSelector().className("${d.className}")`;
  throw new Error('ElementDescriptor must declare at least one locator strategy.');
}

type ActionHandler = (data?: string) => Promise<void>;

/**
 * Base class for every Page Object.
 *
 * A Page Object declares:
 *  - `screen`  : the logical screen key it represents
 *  - `anchors` : one or more elements that prove the screen is displayed
 *  - `actions` : optional named interactions driven by the data catalog
 */
export abstract class BasePage implements IPage {
  abstract readonly screen: ScreenKey;

  /** Elements whose presence proves the screen finished rendering. */
  protected abstract anchors(): ElementDescriptor[];

  /** Named interactions available on the screen (optional). */
  protected actions(): Record<string, ActionHandler> {
    return {};
  }

  /**
   * Waits for one of the anchor elements to appear. Tries each anchor with an
   * equal slice of the configured timeout and throws with the attempted
   * selectors when none are present.
   */
  async assertLoaded(): Promise<void> {
    const anchors = this.anchors();
    const budget = Math.max(2000, Math.floor(ENV.timeoutMs / Math.max(anchors.length, 1)));
    const tried: string[] = [];

    for (const anchor of anchors) {
      const selector = toSelector(anchor);
      tried.push(selector);
      try {
        // eslint-disable-next-line no-await-in-loop
        const element = await $(selector);
        // eslint-disable-next-line no-await-in-loop
        await element.waitForExist({ timeout: budget });
        logger.debug(`[${this.screen}] anchor matched: ${selector}`);
        return;
      } catch {
        /* fall through to the next anchor */
      }
    }

    throw new Error(`Screen "${this.screen}" is not displayed. Tried anchors: ${tried.join(' | ')}`);
  }

  /** Executes an optional, catalog-declared action. Unknown actions are no-ops. */
  async perform(action: string, data?: string): Promise<void> {
    const handler = this.actions()[action];
    if (!handler) {
      logger.debug(`[${this.screen}] no live action "${action}" defined; UI contract verified only.`);
      return;
    }
    logger.info(`[${this.screen}] performing action "${action}"`);
    await handler(data);
  }

  /** True when the first matching element currently exists. */
  protected async exists(descriptor: ElementDescriptor, timeout = 3000): Promise<boolean> {
    try {
      const element = await $(toSelector(descriptor));
      await element.waitForExist({ timeout });
      return true;
    } catch {
      return false;
    }
  }

  /** Taps the first element matching a descriptor. */
  protected async tap(descriptor: ElementDescriptor): Promise<void> {
    const element = await $(toSelector(descriptor));
    await element.waitForExist({ timeout: ENV.timeoutMs });
    await element.click();
  }

  /** Types a value into the field matching a descriptor, clearing it first. */
  protected async type(descriptor: ElementDescriptor, value: string): Promise<void> {
    const element = await $(toSelector(descriptor));
    await element.waitForExist({ timeout: ENV.timeoutMs });
    await element.setValue(value);
  }

  /** Reads the visible text of the first matching element. */
  protected async readText(descriptor: ElementDescriptor): Promise<string> {
    const element = await $(toSelector(descriptor));
    await element.waitForExist({ timeout: ENV.timeoutMs });
    return element.getText();
  }

  /** Presses the Android system back button. */
  protected async pressBack(): Promise<void> {
    await browser.back();
  }

  /** Scrolls down one viewport. */
  protected async swipeUp(): Promise<void> {
    await browser.execute('mobile: swipeGesture', {
      left: 100,
      top: 1600,
      width: 800,
      height: 800,
      direction: 'up',
      percent: 0.8,
    });
  }

  /** Splits a `valueA / valueB` catalog field into two usable values. */
  protected splitPair(data?: string): [string, string] {
    if (!data) return ['', ''];
    const parts = data.split('/').map((p) => p.trim());
    return [parts[0] || '', parts[1] || ''];
  }
}
