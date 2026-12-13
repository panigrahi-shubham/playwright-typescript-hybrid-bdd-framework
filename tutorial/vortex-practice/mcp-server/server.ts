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
