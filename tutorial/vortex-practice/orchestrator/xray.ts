// Part 17, steps 3 and 7: create manual tests in Xray Cloud and import execution results.
// Dry-run mode writes the exact request bodies to disk instead of sending them.
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { required } from './jira';
import type { TestCase, XrayKeys } from './types';

const XRAY = process.env.XRAY_BASE_URL ?? 'https://xray.cloud.getxray.app';

/** The Xray bulk-import body for one manual test. */
export function toXrayTest(tc: TestCase, projectKey: string, storyKey: string) {
  return {
    testtype: 'Manual',
    fields: {
      project: { key: projectKey },
      summary: `${tc.title}`,
      description: `Covers ${tc.covers.join(', ')} of ${storyKey}. Priority ${tc.priority}, ${tc.type}.\nPreconditions: ${tc.preconditions}`,
      labels: ['ai-generated', storyKey, tc.automate ? 'automate' : 'manual-only']
    },
    steps: tc.steps.map(s => ({ action: s.action, data: s.data, result: s.expected }))
  };
}

export interface TestPublisher {
  publishTests(testCases: TestCase[], storyKey: string, outDir: string): Promise<XrayKeys>;
  importJunit(junitXml: string, outDir: string): Promise<string>;
}

/** Writes payloads to the run folder and invents predictable keys, so the rest of the pipeline can run offline. */
export class XrayDryRun implements TestPublisher {
  constructor(private readonly projectKey: string) {}
  async publishTests(testCases: TestCase[], storyKey: string, outDir: string): Promise<XrayKeys> {
    const body = testCases.map(tc => toXrayTest(tc, this.projectKey, storyKey));
    await writeFile(path.join(outDir, 'xray-import-tests.json'), JSON.stringify(body, null, 2));
    return Object.fromEntries(testCases.map((tc, i) => [tc.id, `${this.projectKey}-DRY${i + 1}`]));
  }
  async importJunit(junitXml: string, outDir: string): Promise<string> {
    await writeFile(path.join(outDir, 'xray-import-execution.xml'), junitXml);
    return `${this.projectKey}-DRYEXEC`;
  }
}

/** Xray Cloud REST API v2. Needs XRAY_CLIENT_ID and XRAY_CLIENT_SECRET (Xray → Settings → API Keys). */
export class XrayCloud implements TestPublisher {
  private token?: string;
  constructor(private readonly projectKey: string) {}

  private async auth(): Promise<string> {
    if (this.token) return this.token;
    const res = await fetch(`${XRAY}/api/v2/authenticate`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ client_id: required('XRAY_CLIENT_ID'), client_secret: required('XRAY_CLIENT_SECRET') })
    });
    if (!res.ok) throw new Error(`Xray authenticate: HTTP ${res.status}`);
    this.token = (await res.json()) as string;   // the API returns the token as a JSON string
    return this.token;
  }

  async publishTests(testCases: TestCase[], storyKey: string, outDir: string): Promise<XrayKeys> {
    const body = testCases.map(tc => toXrayTest(tc, this.projectKey, storyKey));
    await writeFile(path.join(outDir, 'xray-import-tests.json'), JSON.stringify(body, null, 2));
    const headers = { authorization: `Bearer ${await this.auth()}`, 'content-type': 'application/json' };
    const start = await fetch(`${XRAY}/api/v2/import/test/bulk`, { method: 'POST', headers, body: JSON.stringify(body) });
    if (!start.ok) throw new Error(`Xray bulk import: HTTP ${start.status} ${await start.text()}`);
    const { jobId } = await start.json() as { jobId: string };

    // The import runs as a background job: poll its status.
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 2000));
      const st = await (await fetch(`${XRAY}/api/v2/import/test/bulk/${jobId}/status`, { headers })).json() as
        { status: string; result?: { issues?: { key: string }[]; errors?: unknown[] } };
      if (st.status === 'successful' && st.result?.issues) {
        return Object.fromEntries(testCases.map((tc, i) => [tc.id, st.result!.issues![i].key]));
      }
      if (st.status === 'failed' || st.status === 'unsuccessful') throw new Error(`Xray import failed: ${JSON.stringify(st.result)}`);
    }
    throw new Error('Xray import did not finish within 60 seconds');
  }

  async importJunit(junitXml: string, outDir: string): Promise<string> {
    await writeFile(path.join(outDir, 'xray-import-execution.xml'), junitXml);
    const res = await fetch(`${XRAY}/api/v2/import/execution/junit?projectKey=${this.projectKey}`, {
      method: 'POST', headers: { authorization: `Bearer ${await this.auth()}`, 'content-type': 'text/xml' }, body: junitXml
    });
    if (!res.ok) throw new Error(`Xray execution import: HTTP ${res.status} ${await res.text()}`);
    return ((await res.json()) as { key: string }).key;   // the new Test Execution issue
  }
}
