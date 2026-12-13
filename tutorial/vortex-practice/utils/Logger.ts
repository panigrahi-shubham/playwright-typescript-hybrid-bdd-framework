/** Part 6: a tiny logger. Each line carries a timestamp, a level and the test it came from. */
type Level = 'debug' | 'info' | 'warn' | 'error';
const ORDER: Level[] = ['debug', 'info', 'warn', 'error'];
const minimum = (process.env.LOG_LEVEL as Level) ?? 'info';

export class Logger {
  constructor(private readonly scope: string) {}

  private write(level: Level, message: string, data?: unknown): void {
    if (ORDER.indexOf(level) < ORDER.indexOf(minimum)) return;
    const line = `${new Date().toISOString()} ${level.toUpperCase().padEnd(5)} [${this.scope}] ${message}`;
    console.log(data === undefined ? line : `${line} ${JSON.stringify(data)}`);
  }
  debug(m: string, d?: unknown) { this.write('debug', m, d); }
  info(m: string, d?: unknown) { this.write('info', m, d); }
  warn(m: string, d?: unknown) { this.write('warn', m, d); }
  error(m: string, d?: unknown) { this.write('error', m, d); }
}
