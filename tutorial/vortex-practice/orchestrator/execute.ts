// Part 17, step 6: run the generated spec and collect results per test case.
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { ExecutionResult } from './types';

const ROOT = path.resolve(__dirname, '..');

export async function runSpec(specPath: string, outDir: string): Promise<ExecutionResult> {
  const started = Date.now();
  await new Promise<void>((resolve, reject) => {
    const child = spawn(process.execPath, [require.resolve('@playwright/test/cli'), 'test', '-c', 'orchestrator/playwright.pipeline.config.ts', specPath, '--project=chromium'],
      { cwd: ROOT, env: { ...process.env, PIPELINE_OUT: path.resolve(outDir), FORCE_COLOR: '0' }, stdio: ['ignore', 'ignore', 'inherit'] });
    child.on('error', reject);
    child.on('close', () => resolve());      // a non-zero exit only means some tests failed
  });

  const report = JSON.parse(await readFile(path.join(outDir, 'results.json'), 'utf8'));
  const byTestCase: ExecutionResult['byTestCase'] = {};
  const walk = (suite: any) => {
    for (const spec of suite.specs ?? []) for (const t of spec.tests ?? []) {
      const id = /^\[(TC-\d+)\]/.exec(spec.title)?.[1];
      if (!id) continue;
      const last = t.results?.[t.results.length - 1];
      const status = t.status === 'skipped' ? 'skipped' : t.status === 'expected' || t.status === 'flaky' ? 'passed' : 'failed';
      const prev = byTestCase[id];
      if (!prev || status === 'failed') byTestCase[id] = {
        title: spec.title, status,
        error: last?.error?.message?.replace(/\u001b\[[0-9;]*m/g, '').split('\n').slice(0, 6).join('\n')
      };
    }
    for (const s of suite.suites ?? []) walk(s);
  };
  for (const s of report.suites ?? []) walk(s);
  const stats = report.stats ?? {};
  return {
    passed: stats.expected ?? 0, failed: stats.unexpected ?? 0, skipped: stats.skipped ?? 0,
    durationMs: Date.now() - started, byTestCase, junitPath: path.join(outDir, 'junit.xml')
  };
}
