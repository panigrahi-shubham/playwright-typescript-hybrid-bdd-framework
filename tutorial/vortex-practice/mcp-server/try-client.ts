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
