import { By, WebDriver, WebElement, until, Select } from 'selenium-webdriver';
import { ENV, webUrl } from '../config/env';
import { IPage, ScreenKey } from '../core/types';
import { getDriver } from '../drivers/session';
import { logger } from '../utils/logger';

/**
 * A logical element descriptor for the CardioTox AI web application.
 *
 * The static HTML pages expose stable `id` attributes plus a shared design
 * system, so Page Objects locate elements by id, CSS class, stable XPath or
 * link text.
 */
export interface ElementDescriptor {
  id?: string;
  css?: string;
  xpath?: string;
  /** Exact link text (anchor elements). */
  linkText?: string;
  /** Partial visible-text match. */
  textContains?: string;
  name?: string;
  className?: string;
  tagName?: string;
}

export function toBy(d: ElementDescriptor): By {
  if (d.id) return By.id(d.id);
  if (d.css) return By.css(d.css);
  if (d.xpath) return By.xpath(d.xpath);
  if (d.linkText) return By.linkText(d.linkText);
  if (d.textContains) return By.xpath(`//*[contains(normalize-space(.), "${d.textContains}")]`);
  if (d.name) return By.name(d.name);
  if (d.className) return By.className(d.className);
  if (d.tagName) return By.tagName(d.tagName);
  throw new Error('ElementDescriptor must declare at least one locator strategy.');
}

type ActionHandler = (data?: string) => Promise<void>;

/** Pages that require an authenticated doctor session (route-guarded). */
const PROTECTED_PAGES = new Set<string>([
  'dashboard.html',
  'patients.html',
  'patient-history.html',
  'register-patient.html',
  'upload-reports.html',
  'ocr-verify.html',
  'ai-prediction.html',
  'clinical-report.html',
  'settings.html',
]);

/**
 * Base class for every web Page Object.
 *
 * A Page Object declares:
 *  - `screen`   : the logical page key it represents
 *  - `pageFile` : the static HTML file it lives at
 *  - `anchors`  : one or more elements that prove the page is displayed
 *  - `actions`  : optional named interactions driven by the data catalog
 */
export abstract class BasePage implements IPage {
  abstract readonly screen: ScreenKey;

  /** The static HTML file backing this page (relative to the web root). */
  protected abstract pageFile(): string;

  /** Elements whose presence proves the page finished rendering. */
  protected abstract anchors(): ElementDescriptor[];

  /** Named interactions available on the page (optional). */
  protected actions(): Record<string, ActionHandler> {
    return {};
  }

  /** Query string required by this page's client-side guard (e.g. `patientId=PT-0001`). */
  protected requiredQuery(): string {
    return '';
  }

  protected driver(): WebDriver {
    return getDriver();
  }

  /** Absolute `file:///` URL of this page (including any required query string). */
  url(): string {
    const base = webUrl(this.pageFile());
    const query = this.requiredQuery();
    return query ? `${base}?${query}` : base;
  }

  /** Navigates the browser to this page. */
  async navigate(): Promise<void> {
    await this.driver().get(this.url());
  }

  /** Seeds an authenticated session for route-guarded pages (live runs). */
  private async seedSession(): Promise<void> {
    if (!PROTECTED_PAGES.has(this.pageFile())) return;
    const script = [
      'try {',
      "  if (!localStorage.getItem('ctai_session')) {",
      "    localStorage.setItem('ctai_session', JSON.stringify({ id: 'doc-1', name: 'Dr. Sarah Jenkins', email: 'doctor@hospital.com' }));",
      '  }',
      "  sessionStorage.setItem('ctai_patient_id', 'PT-0001');",
      "  sessionStorage.setItem('ctai_record_id', 'REC-0001');",
      "  if (!sessionStorage.getItem('ctai_verified')) {",
      "    sessionStorage.setItem('ctai_verified', JSON.stringify({ ECG: true, ARSENIC: true, BIOMARKER: true, ECHO: true }));",
      '  }',
      "  if (!sessionStorage.getItem('ctai_file_paths')) {",
      "    sessionStorage.setItem('ctai_file_paths', JSON.stringify({}));",
      '  }',
      '} catch (e) {}',
      'return true;',
    ].join('\n');
    try {
      await this.driver().executeScript(script);
    } catch {
      /* storage may be unavailable — the page guard will handle it */
    }
  }

  /** Ensures the browser is on this page before the anchors are asserted. */
  private async ensureAt(): Promise<void> {
    let current = '';
    try {
      current = await this.driver().getCurrentUrl();
    } catch {
      current = '';
    }
    if (current.includes(this.pageFile())) return;

    // Establish a file:// origin (needed for localStorage) and seed the session.
    if (!current.startsWith('file://')) {
      try {
        await this.driver().get(ENV.baseUrl);
      } catch {
        /* ignore */
      }
    }
    await this.seedSession();
    await this.navigate();
  }

  /**
   * Navigates to the page (when required) then waits for one of the anchor
   * elements to appear. Tries each anchor with an equal slice of the configured
   * timeout and throws with the attempted locators when none are present.
   */
  async assertLoaded(): Promise<void> {
    await this.ensureAt();
    const anchors = this.anchors();
    const budget = Math.max(2000, Math.floor(ENV.explicitWaitMs / Math.max(anchors.length, 1)));
    const tried: string[] = [];

    for (const anchor of anchors) {
      const by = toBy(anchor);
      tried.push(by.toString());
      try {
        // eslint-disable-next-line no-await-in-loop
        await this.driver().wait(until.elementLocated(by), budget);
        logger.debug(`[${this.screen}] anchor matched: ${by.toString()}`);
        return;
      } catch {
        /* fall through to the next anchor */
      }
    }

    throw new Error(`Page "${this.screen}" is not displayed. Tried anchors: ${tried.join(' | ')}`);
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

  /** Waits for and returns the first matching element. */
  protected async find(descriptor: ElementDescriptor, timeout = ENV.explicitWaitMs): Promise<WebElement> {
    return this.driver().wait(until.elementLocated(toBy(descriptor)), timeout);
  }

  /** True when the first matching element currently exists. */
  protected async exists(descriptor: ElementDescriptor, timeout = 3000): Promise<boolean> {
    try {
      await this.driver().wait(until.elementLocated(toBy(descriptor)), timeout);
      return true;
    } catch {
      return false;
    }
  }

  /** Clicks the first element matching a descriptor. */
  protected async click(descriptor: ElementDescriptor): Promise<void> {
    const element = await this.find(descriptor);
    try {
      await element.click();
    } catch {
      // A transient overlay (e.g. a toast) can intercept the native click;
      // fall back to a scripted click on the element itself.
      await this.driver().executeScript(
        'arguments[0].scrollIntoView({ block: "center" }); arguments[0].click();',
        element,
      );
    }
  }

  /** Types a value into the field matching a descriptor, clearing it first. */
  protected async type(descriptor: ElementDescriptor, value: string): Promise<void> {
    const element = await this.find(descriptor);
    const tag = (await element.getTagName()).toLowerCase();
    if (tag === 'select') {
      const select = new Select(element);
      try {
        await select.selectByVisibleText(value);
      } catch {
        await select.selectByValue(value);
      }
      return;
    }
    await element.clear();
    await element.sendKeys(value);
  }

  /** Reads the visible text of the first matching element. */
  protected async readText(descriptor: ElementDescriptor): Promise<string> {
    const element = await this.find(descriptor);
    return element.getText();
  }

  /** Reads an attribute of the first matching element. */
  protected async attributeOf(descriptor: ElementDescriptor, name: string): Promise<string | null> {
    const element = await this.find(descriptor);
    return element.getAttribute(name);
  }

  /** Returns the current page URL. */
  protected async currentUrl(): Promise<string> {
    return this.driver().getCurrentUrl();
  }

  /** Executes a script in the browser context and returns its value. */
  protected async executeScript<T>(script: string | ((...args: unknown[]) => T), ...args: unknown[]): Promise<T> {
    return this.driver().executeScript(script as string, ...args) as Promise<T>;
  }

  /** Splits a `valueA / valueB` catalog field into two usable values. */
  protected splitPair(data?: string): [string, string] {
    if (!data) return ['', ''];
    const parts = data.split('/').map((p) => p.trim());
    return [parts[0] || '', parts[1] || ''];
  }
}
