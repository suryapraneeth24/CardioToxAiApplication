import { logger } from './logger';

export interface RetryOptions {
  attempts: number;
  delayMs: number;
  label: string;
  backoff?: boolean;
}

/**
 * Retries an async operation until it succeeds or the attempt budget is
 * exhausted. Used for flaky device interactions (element waits, navigation).
 */
export async function retry<T>(operation: () => Promise<T>, options: RetryOptions): Promise<T> {
  const { attempts, delayMs, label, backoff = true } = options;
  let lastError: unknown;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await operation();
    } catch (err) {
      lastError = err;
      const isLast = attempt === attempts;
      logger.warn(
        `[retry] ${label} attempt ${attempt}/${attempts} failed: ${err instanceof Error ? err.message : String(err)}`,
      );
      if (isLast) break;
      const wait = backoff ? delayMs * attempt : delayMs;
      // eslint-disable-next-line no-await-in-loop
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

/** Pauses execution for the given number of milliseconds. */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
