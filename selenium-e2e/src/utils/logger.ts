import * as fs from 'fs';
import * as path from 'path';
import { ENV } from '../config/env';

export type LogLevel = 'INFO' | 'WARN' | 'ERROR' | 'DEBUG' | 'PASS' | 'FAIL';

const COLORS: Record<LogLevel, string> = {
  INFO: '\x1b[36m',
  WARN: '\x1b[33m',
  ERROR: '\x1b[31m',
  DEBUG: '\x1b[90m',
  PASS: '\x1b[32m',
  FAIL: '\x1b[31m',
};
const RESET = '\x1b[0m';

/** Simple timestamped logger that mirrors output to console and a run log file. */
export class Logger {
  private readonly logFile: string;

  constructor(private readonly context = 'selenium-e2e') {
    if (!fs.existsSync(ENV.logsDir)) fs.mkdirSync(ENV.logsDir, { recursive: true });
    this.logFile = path.join(ENV.logsDir, `run-${ENV.buildNumber}.log`);
  }

  private write(level: LogLevel, message: string): void {
    const ts = new Date().toISOString();
    const line = `[${ts}] [${level}] [${this.context}] ${message}`;
    const colour = process.env.NO_COLOR ? '' : COLORS[level];
    // eslint-disable-next-line no-console
    console.log(`${colour}${line}${colour ? RESET : ''}`);
    try {
      fs.appendFileSync(this.logFile, line + '\n');
    } catch {
      /* logging must never break the run */
    }
  }

  info(msg: string): void { this.write('INFO', msg); }
  warn(msg: string): void { this.write('WARN', msg); }
  error(msg: string): void { this.write('ERROR', msg); }
  debug(msg: string): void { this.write('DEBUG', msg); }
  pass(msg: string): void { this.write('PASS', msg); }
  fail(msg: string): void { this.write('FAIL', msg); }
}

export const logger = new Logger();
