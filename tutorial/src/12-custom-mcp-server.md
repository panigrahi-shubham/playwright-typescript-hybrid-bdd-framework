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

@@include(mcp-server/server.ts)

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

@@include(mcp-server/runner.ts)

- `spawn('npx', ['playwright', 'test', …, '--reporter=json'])`: arguments are passed as an array, never through a shell string, so nothing in them can become a second command.
- The JSON reporter's output is walked recursively (suites contain suites), and only failures are kept, with ANSI colour codes stripped and messages shortened.
- The summary is saved to `test-results/mcp-last-run.json`, so `get_test_results` and `generate_test_report` work after a restart.
- `safeSpec`: `path.normalize` first (so `tests/../../x` becomes `../x`), then a strict regular expression.

## 12.5 Code: page inspection with session management

@@include(mcp-server/browser.ts)

- **One browser** for the server's lifetime (`browser ??= await chromium.launch()`), **a new context per call**: fast, and no state leaks between calls.
- `resolveSiteUrl`: `new URL(path, env.baseURL)` and an origin check. `get_page_snapshot({ path: 'https://evil.example' })` is refused. Without this, the tool would be a general web fetcher that a prompt injection could abuse.
- `page.locator('body').ariaSnapshot()`: the same kind of accessibility tree Playwright MCP returns.
- `finally { await context.close(); }`: always clean up, even when navigation fails.

## 12.6 Try it

```bash
npm run mcp:try        # a small client: lists tools, takes a snapshot, runs a spec, tries a bad path
```

@@include(mcp-server/try-client.ts)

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
