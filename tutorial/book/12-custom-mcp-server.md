<!-- Generated from tutorial/src/12-custom-mcp-server.md by build-book.ts. Edit the source, not this file. -->

# Part 12 — Build your own MCP server for test automation

**Project: Vortex QA MCP server.** An AI assistant connected to it can run your Playwright tests, read the results, inspect pages, and draft bug reports, all through your framework.

## 12.1 Design first

| Tool | Input | Output | Changes anything? |
|---|---|---|---|
| `run_test` | spec path, optional title filter, project | pass/fail counts, failure messages | runs tests (which may create test data) |
| `run_smoke_suite` | none | same | same |
| `get_test_results` | none | last summary | no |
| `get_page_snapshot` | path on the site | accessibility tree (YAML) | no |
| `get_console_errors` | path | list of errors | no |
| `get_network_failures` | path | failed or 4xx/5xx requests | no |
| `get_screenshot` | path | PNG image | no |
| `get_trace` | none | trace.zip paths | no |
| `create_bug_report` | title, severity, steps, expected, actual, evidence | Markdown | no (it only formats) |
| `generate_test_report` | none | Markdown report | no |

Design rules for tools an AI will call:

1. **Narrow inputs.** `run_test` takes a spec path that must match `tests/…/*.spec.ts`, never free command-line arguments. A model that sends `--config=/etc/x` or `; rm -rf` gets an error, not a shell.
2. **Small, readable outputs.** The raw JSON report is thousands of lines; the tool returns counts and the first 1,500 characters of each failure.
3. **Clear descriptions.** The model only knows what the description and the input schema say. Describe when to use the tool and what it returns.
4. **Safe by default.** Page tools only open the site under test. Nothing deletes or files anything; the bug-report tool formats text and a human files it.
5. **Errors as results.** Throw a clear error message; the SDK turns it into a tool result with `isError: true`, which the model can read and recover from.

## 12.2 The SDK in five lines

```ts
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
const server = new McpServer({ name: 'vortex-qa', version: '1.0.0' });
server.registerTool('add', { description: 'Adds two numbers', inputSchema: { a: z.number(), b: z.number() } },
  async ({ a, b }) => ({ content: [{ type: 'text', text: String(a + b) }] }));
await server.connect(new StdioServerTransport());
```

`inputSchema` is a set of Zod fields; the SDK turns it into JSON Schema for `tools/list` and validates the arguments before your function runs.

## 12.3 Code: the server

**`vortex-practice/mcp-server/server.ts`**

```ts
// Part 12 project: "Vortex QA MCP server". Exposes the Playwright framework to an AI assistant over STDIO.
// Run: npm run mcp:server   (an MCP client such as Claude Desktop, VS Code or the agent in Part 14 starts it for you)
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { visit, closeBrowser } from './browser';
import { runPlaywright, lastSummary, listTraces, safeSpec } from './runner';
import { env } from '../config/environment';

const server = new McpServer({ name: 'vortex-qa', version: '1.0.0' });
const text = (value: unknown) => ({ content: [{ type: 'text' as const, text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }] });
// IMPORTANT: STDIO servers must never write to stdout except protocol messages. Log to stderr.
const log = (...args: unknown[]) => console.error('[vortex-qa]', ...args);

server.registerTool('run_test', {
  title: 'Run Playwright tests',
  description: 'Runs one spec file from tests/ (optionally filtered by test title) and returns pass/fail counts and failure messages.',
  inputSchema: {
    spec: z.string().describe('Spec path, e.g. tests/ui/login.spec.ts'),
    grep: z.string().max(100).optional().describe('Only tests whose title contains this text'),
    project: z.enum(['chromium', 'api', 'mobile']).default('chromium')
  },
  annotations: { readOnlyHint: true, openWorldHint: false }
}, async ({ spec, grep, project }) => {
  const args = [safeSpec(spec), `--project=${project}`, ...(grep ? ['-g', grep] : [])];
  log('run_test', args.join(' '));
  return text(await runPlaywright(args));
});

server.registerTool('run_smoke_suite', {
  title: 'Run the smoke suite',
  description: 'Runs every test tagged @smoke in the chromium and api projects.'
}, async () => text(await runPlaywright(['--grep', '@smoke', '--project=chromium', '--project=api'])));

server.registerTool('get_test_results', {
  title: 'Last test results',
  description: 'Returns the summary of the most recent run started through this server.'
}, async () => text((await lastSummary()) ?? 'No run yet. Call run_test or run_smoke_suite first.'));

server.registerTool('get_page_snapshot', {
  title: 'Accessibility snapshot of a page',
  description: `Opens a path on ${env.baseURL} and returns its accessibility tree (roles, names, values) as YAML.`,
  inputSchema: { path: z.string().default('/shop').describe('Path such as /shop or /product/8') }
}, async ({ path }) => {
  const v = await visit(path);
  return text(`URL: ${v.url}\nTitle: ${v.title}\n\n${v.snapshot}`);
});

server.registerTool('get_console_errors', {
  title: 'Console errors on a page',
  description: 'Opens a path and returns browser console errors and uncaught exceptions.',
  inputSchema: { path: z.string().default('/shop') }
}, async ({ path }) => text((await visit(path)).consoleErrors));

server.registerTool('get_network_failures', {
  title: 'Failed network requests on a page',
  description: 'Opens a path and lists requests that failed or returned HTTP 400+.',
  inputSchema: { path: z.string().default('/shop') }
}, async ({ path }) => text((await visit(path)).failedRequests));

server.registerTool('get_screenshot', {
  title: 'Screenshot of a page',
  description: 'Opens a path and returns a PNG screenshot of the viewport.',
  inputSchema: { path: z.string().default('/shop') }
}, async ({ path }) => {
  const v = await visit(path);
  return { content: [{ type: 'image' as const, data: v.screenshot.toString('base64'), mimeType: 'image/png' }] };
});

server.registerTool('get_trace', {
  title: 'Trace files',
  description: 'Lists trace.zip files from the last runs. Open one with: npx playwright show-trace <path>.'
}, async () => text(await listTraces()));

server.registerTool('create_bug_report', {
  title: 'Draft a bug report',
  description: 'Formats a defect report in Markdown from the facts you provide. Does not file it anywhere.',
  inputSchema: {
    title: z.string().min(5).max(120),
    severity: z.enum(['critical', 'major', 'minor', 'trivial']),
    steps: z.array(z.string()).min(1),
    expected: z.string(),
    actual: z.string(),
    evidence: z.array(z.string()).default([]).describe('Test names, trace paths, console errors')
  }
}, async (b) => text([
  `# ${b.title}`, '', `**Severity:** ${b.severity}  `, `**Environment:** ${env.baseURL}  `, `**Found:** ${new Date().toISOString()}`, '',
  '## Steps to reproduce', ...b.steps.map((s, i) => `${i + 1}. ${s}`), '',
  '## Expected', b.expected, '', '## Actual', b.actual, '',
  '## Evidence', ...(b.evidence.length ? b.evidence.map(e => `- ${e}`) : ['- none attached'])
].join('\n')));

server.registerTool('generate_test_report', {
  title: 'Test report',
  description: 'Turns the last run into a short Markdown report.'
}, async () => {
  const s = await lastSummary();
  if (!s) return text('No run yet.');
  return text([
    `# Test report — ${s.startedAt}`, '', `| Passed | Failed | Skipped | Flaky | Duration |`, `|---|---|---|---|---|`,
    `| ${s.passed} | ${s.failed} | ${s.skipped} | ${s.flaky} | ${(s.durationMs / 1000).toFixed(1)} s |`, '',
    ...(s.failures.length ? ['## Failures', ...s.failures.map(f => `### ${f.title}\n\`${f.file}\`\n\n\`\`\`\n${f.error}\n\`\`\``)] : ['All tests passed.'])
  ].join('\n'));
});

// A resource: read-only data the client can load into context.
server.registerResource('test-users', 'vortex://test-data/users', {
  title: 'Seeded test accounts', description: 'Usernames and roles (password comes from the environment).', mimeType: 'application/json'
}, async uri => ({ contents: [{ uri: uri.href, mimeType: 'application/json', text: await readFile(path.join(__dirname, '..', 'test-data', 'users.json'), 'utf8') }] }));

// A prompt: a reusable instruction template the user can pick in their AI client.
server.registerPrompt('triage-failure', {
  title: 'Triage the last failing test',
  description: 'Asks the assistant to investigate the last failure and draft a bug report.'
}, () => ({
  messages: [{ role: 'user', content: { type: 'text', text:
    'Call get_test_results. For each failure, decide if it is a product bug, a test bug or an environment problem. ' +
    'Use get_page_snapshot, get_console_errors and get_network_failures on the page involved. ' +
    'Only call create_bug_report for product bugs, and quote the evidence you collected.' } }]
}));

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  log(`ready, testing ${env.baseURL}`);
  const shutdown = async () => { await closeBrowser(); process.exit(0); };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  process.stdin.on('close', shutdown);
}
main().catch(error => { log(error); process.exit(1); });
```
**Line by line.**

- `const log = (...args) => console.error(...)`: STDIO servers log to **stderr** only.
- `run_test`: `z.enum(['chromium', 'api', 'mobile']).default('chromium')` limits projects; `grep` is capped at 100 characters. `safeSpec(spec)` rejects anything that is not a spec file under `tests/`.
- `annotations: { readOnlyHint: true, openWorldHint: false }`: hints to the client about the tool's nature. They are hints, not security; the real checks are in the code.
- `get_screenshot` returns `{ type: 'image', data: base64, mimeType }`: models that accept images can look at it.
- `create_bug_report` takes structured fields (with `min`, `max` and enums) and returns Markdown. The model has to supply steps, expected and actual results, and evidence: it cannot file a vague "something is broken".
- `registerResource('test-users', 'vortex://test-data/users', …)`: read-only data an app can attach to the conversation.
- `registerPrompt('triage-failure', …)`: a ready-made instruction that tells the assistant which tools to use, in which order, and to file bugs only for product bugs, with evidence.
- `main()`: connect the transport; close the browser on `SIGINT`, `SIGTERM` or when stdin closes (the client went away), so no Chromium processes are left behind.

## 12.4 Code: running Playwright and reading the results

**`vortex-practice/mcp-server/runner.ts`**

```ts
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
```
- `spawn('npx', ['playwright', 'test', …, '--reporter=json'])`: arguments are passed as an array, never through a shell string, so nothing in them can become a second command.
- The JSON reporter's output is walked recursively (suites contain suites), and only failures are kept, with ANSI colour codes stripped and messages shortened.
- The summary is saved to `test-results/mcp-last-run.json`, so `get_test_results` and `generate_test_report` work after a restart.
- `safeSpec`: `path.normalize` first (so `tests/../../x` becomes `../x`), then a strict regular expression.

## 12.5 Code: page inspection with session management

**`vortex-practice/mcp-server/browser.ts`**

```ts
import { chromium, type Browser } from '@playwright/test';
import { env } from '../config/environment';

/** One shared browser for all tool calls (session management). Closed when the server exits. */
let browser: Browser | undefined;
export async function getBrowser(): Promise<Browser> {
  browser ??= await chromium.launch({ executablePath: process.env.PW_CHROMIUM_PATH || undefined });
  return browser;
}
export async function closeBrowser(): Promise<void> {
  await browser?.close();
  browser = undefined;
}

/** Only pages on the site under test may be opened: a tool must not become a general web fetcher. */
export function resolveSiteUrl(path: string): string {
  const url = new URL(path, env.baseURL);
  if (url.origin !== new URL(env.baseURL).origin) throw new Error(`Refusing to open ${url.origin}: only ${env.baseURL} is allowed`);
  return url.toString();
}

export interface PageVisit {
  url: string; title: string; snapshot: string;
  consoleErrors: string[]; failedRequests: { method: string; url: string; status: number | string }[];
  screenshot: Buffer;
}

/** Opens a page in a fresh context and records what a tester would look at. */
export async function visit(path: string): Promise<PageVisit> {
  const context = await (await getBrowser()).newContext({ baseURL: env.baseURL });
  await context.addInitScript(() => localStorage.setItem('shoplab.cookies', 'accepted'));
  const page = await context.newPage();
  const consoleErrors: string[] = [];
  const failedRequests: PageVisit['failedRequests'] = [];
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', e => consoleErrors.push(`Uncaught: ${e.message}`));
  page.on('requestfailed', r => failedRequests.push({ method: r.method(), url: r.url(), status: r.failure()?.errorText ?? 'failed' }));
  page.on('response', r => { if (r.status() >= 400) failedRequests.push({ method: r.request().method(), url: r.url(), status: r.status() }); });
  try {
    await page.goto(resolveSiteUrl(path));
    await page.waitForLoadState('networkidle');
    return {
      url: page.url(), title: await page.title(),
      snapshot: await page.locator('body').ariaSnapshot(),
      consoleErrors, failedRequests,
      screenshot: await page.screenshot()
    };
  } finally {
    await context.close();
  }
}
```
- **One browser** for the server's lifetime (`browser ??= await chromium.launch()`), **a new context per call**: fast, and no state leaks between calls.
- `resolveSiteUrl`: `new URL(path, env.baseURL)` and an origin check. `get_page_snapshot({ path: 'https://evil.example' })` is refused. Without this, the tool would be a general web fetcher that a prompt injection could abuse.
- `page.locator('body').ariaSnapshot()`: the same kind of accessibility tree Playwright MCP returns.
- `finally { await context.close(); }`: always clean up, even when navigation fails.

## 12.6 Try it

```bash
npm run mcp:try        # a small client: lists tools, takes a snapshot, runs a spec, tries a bad path
```

**`vortex-practice/mcp-server/try-client.ts`**

```ts
// Part 12: an MCP client in 30 lines. Starts the server, lists its tools and calls a few.
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

async function main(): Promise<void> {
  const client = new Client({ name: 'vortex-try-client', version: '1.0.0' });
  await client.connect(new StdioClientTransport({ command: 'npx', args: ['tsx', 'mcp-server/server.ts'], env: { ...process.env } as Record<string, string> }));

  const { tools } = await client.listTools();
  console.log('Tools:', tools.map(t => t.name).join(', '));

  const snap = await client.callTool({ name: 'get_page_snapshot', arguments: { path: '/product/8' } });
  console.log(String((snap.content as { text: string }[])[0].text).split('\n').slice(0, 12).join('\n'));

  const run = await client.callTool({ name: 'run_test', arguments: { spec: 'tests/ui/first.spec.ts' } });
  console.log((run.content as { text: string }[])[0].text);

  const bad = await client.callTool({ name: 'run_test', arguments: { spec: '../../etc/passwd' } });
  console.log('Unsafe spec rejected:', bad.isError, (bad.content as { text: string }[])[0].text);

  await client.close();
}
main();
```
Expected output, shortened:

```text
Tools: run_test, run_smoke_suite, get_test_results, get_page_snapshot, get_console_errors, get_network_failures, get_screenshot, get_trace, create_bug_report, generate_test_report
URL: http://localhost:3000/product/8
Title: …
- banner: …
{ "passed": 4, "failed": 0, "skipped": 2, … }
Unsafe spec rejected: true "../../etc/passwd" is not a spec file under tests/
```

**Connect it to an AI client** (use the absolute path of your `vortex-practice` folder):

```bash
claude mcp add vortex-qa -- npx tsx /path/to/vortex-practice/mcp-server/server.ts
```

```jsonc
{ "mcpServers": { "vortex-qa": { "command": "npx", "args": ["tsx", "/path/to/vortex-practice/mcp-server/server.ts"],
                                 "env": { "TEST_ENV": "local" } } } }
```

Then ask: "Run the smoke suite. If anything fails, investigate the page and draft a bug report."

You can also inspect any MCP server with the official inspector: `npx @modelcontextprotocol/inspector npx tsx mcp-server/server.ts`.

## 12.7 Real QA example

On a team, the same server becomes the QA assistant's interface: a developer asks in their editor "did my change break checkout?", the assistant calls `run_test` on `checkout.spec.ts`, reads the failure, calls `get_console_errors` on `/checkout`, and answers with the error and a draft bug report. Nobody copies logs between windows, and the assistant can only do what the tools allow.

## 12.8 Practical task

1. Add a tool `list_specs` that returns every spec file and its test titles (`npx playwright test --list --reporter=json`).
2. Add `run_api_check`: input an endpoint path from an allowlist (`/api/products`, `/api/products/:id`), output status, timing and whether the body matches the schema from `utils/schemas.ts`.
3. Add a resource `vortex://reports/last` that returns the last report as Markdown.
4. Write a test for the server itself: use the client SDK (like `try-client.ts`) inside a Playwright test file to call `run_test` with a bad path and assert `isError`.
5. Add a timeout to `runPlaywright` (kill the child after 5 minutes) and return a clear error.

## 12.9 More explanation: one tool call from start to finish

What happens when you type "run the login tests" in an AI client connected to the server:

1. The client already called `tools/list` at start-up, so the model has seen `run_test` with its description and schema.
2. The model answers with a tool call: `run_test` `{ "spec": "tests/ui/login.spec.ts" }`. Many clients ask you to approve it.
3. The client sends `tools/call` over STDIO. The SDK validates the arguments against the Zod schema: a missing `spec` or `project: "firefox"` is rejected before your code runs.
4. Your handler calls `safeSpec`, builds the argument array and spawns `npx playwright test tests/ui/login.spec.ts --project=chromium --reporter=json`.
5. Playwright prints the JSON report to stdout **of the child process**. (It does not reach the MCP stdout: the server reads it from the child.)
6. `runPlaywright` parses it, keeps counts and failures, saves `mcp-last-run.json` and returns the summary.
7. The handler returns `{ content: [{ type: 'text', text: '{ "passed": 5, … }' }] }`; the SDK wraps it in the JSON-RPC response.
8. The client adds the result to the conversation, and the model writes its answer ("All 5 login tests passed").

**From Zod to JSON Schema.** The `inputSchema` you write:

```ts
{ spec: z.string().describe('Spec path, e.g. tests/ui/login.spec.ts'),
  grep: z.string().max(100).optional(),
  project: z.enum(['chromium', 'api', 'mobile']).default('chromium') }
```

is published as JSON Schema: `spec` is a required string with that description, `grep` an optional string with `maxLength: 100`, `project` an enum with a default. **The descriptions are prompts**: they are all the model knows about each field. Give examples in them.

**Output that helps the model decide.** Good tool output says what happened, what it means, and what to do next: "2 failed. Failure 1: tests/ui/cart.spec.ts › add, update quantity — Expected '2', received '1' at cart.spec.ts:17. Trace: test-results/…/trace.zip. Use get_page_snapshot on /cart to inspect." A wall of raw logs makes the model guess.

**Structured output.** Newer SDK versions let a tool declare an `outputSchema` and return `structuredContent` (typed JSON) next to the text, so programs, not only models, can consume the result reliably. Our agent in Part 14 gets the same effect with its `submit_verdict` tool.

**Logging and audit.** Log every call (tool name, arguments, duration, outcome) to stderr or a file. When an assistant does something unexpected, that log is how you find out what it asked for.

## Interview questions

<details><summary>How would you expose a test framework to an AI assistant safely?</summary>

As an MCP server with narrow, typed tools: run a named spec from an allowlist, read summaries, inspect pages on the site under test only. No raw shell or arbitrary arguments, outputs trimmed to what is useful, destructive actions left out or gated behind human approval, every call logged. Hints such as `readOnlyHint` help the client, but enforcement is in the server code.
</details>

<details><summary>How does a model know how to call your tool?</summary>

From the tool's name, description and input JSON Schema returned by `tools/list`. Good descriptions say when to use the tool and what it returns; field descriptions give examples. Validation (Zod) rejects bad input with a readable error the model can correct.
</details>

<details><summary>How do you return errors from an MCP tool?</summary>

Return a result with `isError: true` and a helpful message (the TypeScript SDK does this when the handler throws). The model sees it and can try again differently. Protocol-level errors are only for malformed requests (unknown tool, invalid JSON-RPC).
</details>

<details><summary>Why trim tool outputs?</summary>

Everything a tool returns goes into the model's context window: it costs tokens, adds latency, and can push out earlier important information. Summaries (counts, first lines of each error, file paths to details) give the model what it needs to decide the next step.
</details>

<details><summary>What is the difference between a tool's annotations and its security?</summary>

Annotations (`readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`) are hints a client may use to decide whether to ask the user. They are not enforced and come from the server, so a client cannot fully trust them. Security comes from what the tool's code actually allows: input validation, allowlists, origin checks, credentials with minimal rights.
</details>

<details><summary>How do you test an MCP server?</summary>

Unit-test the logic (`safeSpec`, the report parser) directly; integration-test through a real client over STDIO (list tools, call each with valid and invalid input, check `isError` and content); use the MCP Inspector for manual checks; and test the security boundaries explicitly: path traversal, other origins, oversized inputs.
</details>

## Assessment

- [ ] I can explain every tool in the server and why its inputs are restricted.
- [ ] I ran `npm run mcp:try` and connected the server to an AI client.
- [ ] I added `list_specs` and a test for the server.
- [ ] I can explain why the server logs to stderr and why page tools check the origin.
