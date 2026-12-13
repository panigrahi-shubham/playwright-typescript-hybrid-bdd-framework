// Part 13: model abstraction. The agent talks to "an LLM", not to one vendor's SDK.
import Anthropic from '@anthropic-ai/sdk';

export type Message = Anthropic.MessageParam;
export type ContentBlock = Anthropic.ContentBlock;
export interface ToolSpec { name: string; description: string; input_schema: Record<string, unknown> }
export interface Turn { content: ContentBlock[]; stopReason: string | null; usage?: { input: number; output: number } }

export interface LLM {
  readonly name: string;
  next(system: string, messages: Message[], tools: ToolSpec[]): Promise<Turn>;
}

/** Claude through the Anthropic SDK. Needs ANTHROPIC_API_KEY. Retries rate limits and 5xx with backoff (the SDK does this). */
export class ClaudeLLM implements LLM {
  readonly name: string;
  private readonly client = new Anthropic({ maxRetries: 3 });
  constructor(private readonly model = process.env.AGENT_MODEL ?? '') {
    if (!model) throw new Error('Set AGENT_MODEL to a Claude model ID (see the models overview in Anthropic\'s docs), or run with --fake.');
    this.name = model;
  }

  async next(system: string, messages: Message[], tools: ToolSpec[]): Promise<Turn> {
    const res = await this.client.messages.create({
      model: this.model,
      max_tokens: 4096,
      system,
      tools: tools.map(t => ({ name: t.name, description: t.description, input_schema: t.input_schema as Anthropic.Tool.InputSchema })),
      messages
    });
    return { content: res.content, stopReason: res.stop_reason, usage: { input: res.usage.input_tokens, output: res.usage.output_tokens } };
  }
}

/**
 * A scripted stand-in for a model: plays back fixed tool calls. Lets you run and test the agent
 * loop offline, for free, and deterministically (Part 15: agent reliability testing).
 */
export class ScriptedLLM implements LLM {
  readonly name = 'scripted';
  private step = 0;
  constructor(private readonly script: { tool: string; input: Record<string, unknown> }[]) {}

  async next(): Promise<Turn> {
    const call = this.script[this.step++];
    if (!call) return { content: [{ type: 'text', text: 'Script finished.', citations: null }] as ContentBlock[], stopReason: 'end_turn' };
    return {
      content: [{ type: 'tool_use', id: `call_${this.step}`, name: call.tool, input: call.input, caller: { type: 'direct' } }] as unknown as ContentBlock[],
      stopReason: 'tool_use'
    };
  }
}
