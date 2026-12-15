// Part 17: the pipeline reads each agent's instructions from the same Markdown files an AI coding tool uses.
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const AGENTS = path.resolve(__dirname, '..', '.claude', 'agents');

/** Returns the body of .claude/agents/<name>.md without its YAML header. */
export async function agentInstructions(name: string): Promise<string> {
  const text = await readFile(path.join(AGENTS, `${name}.md`), 'utf8');
  return text.replace(/^---\n[\s\S]*?\n---\n/, '').trim();
}
