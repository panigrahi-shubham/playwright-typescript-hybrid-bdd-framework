// Part 14: connect to MCP servers and present all their tools to the model under one registry.
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import type { ToolSpec } from './llm';
import { env } from '../config/environment';

export interface ToolOutput { text: string; images: { data: string; mimeType: string }[]; isError: boolean }
interface Entry { client: Client; remoteName: string; spec: ToolSpec }

export class ToolRegistry {
  private readonly tools = new Map<string, Entry>();
  private readonly clients: Client[] = [];

  /** Starts an MCP server over STDIO and registers its tools as "<prefix>__<tool>". */
  async connect(prefix: string, command: string, args: string[], only?: RegExp): Promise<void> {
    const client = new Client({ name: 'vortex-agent', version: '1.0.0' });
    await client.connect(new StdioClientTransport({ command, args, env: { ...process.env } as Record<string, string>, stderr: 'ignore' }));
    this.clients.push(client);
    for (const t of (await client.listTools()).tools) {
      if (only && !only.test(t.name)) continue;
      const name = `${prefix}__${t.name}`;
      this.tools.set(name, { client, remoteName: t.name, spec: { name, description: t.description ?? '', input_schema: t.inputSchema as Record<string, unknown> } });
    }
  }

  specs(): ToolSpec[] { return [...this.tools.values()].map(e => e.spec); }
  has(name: string): boolean { return this.tools.has(name); }

  async call(name: string, input: Record<string, unknown>): Promise<ToolOutput> {
    const entry = this.tools.get(name);
    if (!entry) return { text: `Unknown tool ${name}`, images: [], isError: true };
    try {
      const res = await entry.client.callTool({ name: entry.remoteName, arguments: input });
      const blocks = (res.content ?? []) as { type: string; text?: string; data?: string; mimeType?: string }[];
      return {
        text: blocks.filter(b => b.type === 'text').map(b => b.text).join('\n').slice(0, 20_000),
        images: blocks.filter(b => b.type === 'image').map(b => ({ data: b.data!, mimeType: b.mimeType! })),
        isError: !!res.isError
      };
    } catch (e) {
      return { text: `Tool failed: ${(e as Error).message}`, images: [], isError: true };
    }
  }

  async close(): Promise<void> { await Promise.allSettled(this.clients.map(c => c.close())); }
}

/** The two servers the agent uses: Playwright MCP (drive a browser) and our Vortex QA server (run tests, reports). */
export async function connectDefaultServers(registry: ToolRegistry): Promise<void> {
  const pwArgs = ['@playwright/mcp', '--headless', '--isolated', '--allowed-origins', new URL(env.baseURL).origin];
  if (process.env.PW_CHROMIUM_PATH) pwArgs.push('--executable-path', process.env.PW_CHROMIUM_PATH, '--no-sandbox');
  await registry.connect('browser', 'npx', pwArgs,
    /^browser_(navigate|snapshot|click|type|fill_form|select_option|press_key|wait_for|take_screenshot|console_messages|network_requests|handle_dialog|tabs|navigate_back)$/);
  await registry.connect('qa', 'npx', ['tsx', 'mcp-server/server.ts']);
}
