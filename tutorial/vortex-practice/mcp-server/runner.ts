import { spawn } from 'node:child_process';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

export interface TestSummary {
  startedAt: string; durationMs: number; command: string;
  passed: number; failed: number; skipped: number; flaky: number;
  failures: { title: string; file: string; error: string; attachments: string[] }[];
}

const ROOT = path.resolve(__dirname, '..');
const RESULTS = path.join(ROOT, 'test-results', 'mcp-last-run.json');

/** Runs Playwright with the JSON reporter and turns the report into a short summary an LLM can read. */
export async function runPlaywright(args: string[]): Promise<TestSummary> {
  const config = process.env.PW_CONFIG ? ['-c', process.env.PW_CONFIG] : [];
  const full = ['playwright', 'test', ...config, ...args, '--reporter=json'];
  const started = Date.now();
  const stdout = await new Promise<string>((resolve, reject) => {
    const child = spawn(process.execPath, [require.resolve('@playwright/test/cli'), ...full.slice(1)], { cwd: ROOT, env: { ...process.env, FORCE_COLOR: '0' } });
    let out = '';
    child.stdout.on('data', d => { out += d; });
    child.stderr.on('data', () => {});
    child.on('error', reject);
    child.on('close', () => resolve(out));
  });
  const report = JSON.parse(stdout.slice(stdout.indexOf('{')));
  const failures: TestSummary['failures'] = [];
  const walk = (suite: any, file: string) => {
    for (const spec of suite.specs ?? []) for (const t of spec.tests ?? []) {
      const last = t.results?.[t.results.length - 1];
      if (t.status === 'unexpected' && last) failures.push({
        title: spec.title, file: spec.file ?? file,
        error: String(last.error?.message ?? '').replace(/\u001b\[[0-9;]*m/g, '').slice(0, 1500),
        attachments: (last.attachments ?? []).map((a: any) => a.path).filter(Boolean)
      });
    }
    for (const s of suite.suites ?? []) walk(s, suite.file ?? file);
  };
  for (const s of report.suites ?? []) walk(s, s.file);
  const st = report.stats ?? {};
  const summary: TestSummary = {
    startedAt: new Date(started).toISOString(), durationMs: Date.now() - started, command: `npx ${full.join(' ')}`,
    passed: st.expected ?? 0, failed: st.unexpected ?? 0, skipped: st.skipped ?? 0, flaky: st.flaky ?? 0, failures
  };
  await mkdir(path.dirname(RESULTS), { recursive: true });
  await writeFile(RESULTS, JSON.stringify(summary, null, 2));
  return summary;
}

export async function lastSummary(): Promise<TestSummary | null> {
  try { return JSON.parse(await readFile(RESULTS, 'utf8')); } catch { return null; }
}

export async function listTraces(): Promise<string[]> {
  const out: string[] = [];
  const dir = path.join(ROOT, 'test-results');
  try {
    for (const d of await readdir(dir, { withFileTypes: true })) {
      if (!d.isDirectory()) continue;
      for (const f of await readdir(path.join(dir, d.name))) if (f === 'trace.zip') out.push(path.join(dir, d.name, f));
    }
  } catch { /* no results yet */ }
  return out;
}

/** Only spec files inside tests/ may be run: the AI cannot pass arbitrary paths or flags. */
export function safeSpec(spec: string): string {
  const clean = path.posix.normalize(spec.replaceAll('\\', '/')).replace(/^(\.\/)+/, '');
  if (!/^tests\/[\w/-]+\.spec\.ts$/.test(clean)) throw new Error(`"${spec}" is not a spec file under tests/`);
  return clean;
}
