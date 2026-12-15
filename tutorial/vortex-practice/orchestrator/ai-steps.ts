// Part 17, steps 1, 2 and 5: the AI agents. Each agent has instructions, an input and an output schema.
// Modes: "claude" calls the Anthropic API; "replay" plays back saved responses (offline, free, repeatable).
import Anthropic from '@anthropic-ai/sdk';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { AnalysisSchema, TestCasesSchema, AutomationSchema, type Story, type Analysis, type TestCase, type XrayKeys } from './types';
import { agentInstructions } from './agents';

export type AiMode = 'claude' | 'replay';
const ROOT = path.resolve(__dirname, '..');

interface AgentCall<S extends z.ZodTypeAny> {
  agent: string;                 // name of the agent definition file in .claude/agents/
  recording: string;             // file name under orchestrator/recordings/<story>/
  outputTool: string;            // the tool the model must call with its answer
  schema: S;
  input: string;                 // the user message
}

export class AiAgents {
  private client?: Anthropic;
  constructor(private readonly mode: AiMode, private readonly storyKey: string, private readonly record = false) {
    if (mode === 'claude') this.client = new Anthropic({ maxRetries: 3 });
  }

  /** Runs one agent and returns its validated output. Invalid output is sent back once for correction. */
  private async run<S extends z.ZodTypeAny>(call: AgentCall<S>): Promise<z.infer<S>> {
    const file = path.join(__dirname, 'recordings', this.storyKey, call.recording);
    if (this.mode === 'replay') return call.schema.parse(JSON.parse(await readFile(file, 'utf8')));

    const model = process.env.AGENT_MODEL;
    if (!model) throw new Error('Set AGENT_MODEL to a Claude model ID, or run with --replay');
    const system = await agentInstructions(call.agent);
    const tool: Anthropic.Tool = {
      name: call.outputTool,
      description: `Return your result. The input must match this JSON Schema.`,
      input_schema: z.toJSONSchema(call.schema) as Anthropic.Tool.InputSchema
    };
    const messages: Anthropic.MessageParam[] = [{ role: 'user', content: call.input }];
    for (let attempt = 1; attempt <= 2; attempt++) {
      const res = await this.client!.messages.create({
        model, max_tokens: 8000, system, tools: [tool], tool_choice: { type: 'tool', name: tool.name }, messages
      });
      const use = res.content.find(b => b.type === 'tool_use');
      const parsed = call.schema.safeParse(use?.type === 'tool_use' ? use.input : undefined);
      if (parsed.success) {
        if (this.record) { await mkdir(path.dirname(file), { recursive: true }); await writeFile(file, JSON.stringify(parsed.data, null, 2)); }
        return parsed.data;
      }
      messages.push({ role: 'assistant', content: res.content });
      messages.push({ role: 'user', content: [{ type: 'tool_result', tool_use_id: use?.type === 'tool_use' ? use.id : 'none', is_error: true,
        content: `Your output does not match the schema: ${parsed.error.message}. Call ${tool.name} again with corrected input.` }] });
    }
    throw new Error(`${call.agent}: no valid output after 2 attempts`);
  }

  /** Step 1: JIRA story analysis. */
  analyseStory(story: Story): Promise<Analysis> {
    return this.run({
      agent: 'story-analyst', recording: 'analysis.json', outputTool: 'submit_analysis', schema: AnalysisSchema,
      input: `<story key="${story.key}">\n<summary>${story.summary}</summary>\n<description>\n${story.description}\n</description>\n</story>`
    });
  }

  /** Step 2: manual test case generation. */
  async designTestCases(analysis: Analysis): Promise<TestCase[]> {
    const users = await readFile(path.join(ROOT, 'test-data', 'users.json'), 'utf8');
    const out = await this.run({
      agent: 'test-case-designer', recording: 'test-cases.json', outputTool: 'submit_test_cases', schema: TestCasesSchema,
      input: `<analysis>\n${JSON.stringify(analysis, null, 2)}\n</analysis>\n<test_accounts>\n${users}\n</test_accounts>`
    });
    return out.testCases;
  }

  /** Step 5: Playwright automation generation, grounded in the real framework files. */
  async writeAutomation(storyKey: string, testCases: TestCase[], keys: XrayKeys) {
    const context = await Promise.all(['fixtures/testFixtures.ts', 'pages/BasePage.ts', 'pages/HomePage.ts', 'pages/ProductPage.ts',
      'utils/VortexApi.ts', 'tests/ui/search.spec.ts'].map(async f => `<file path="${f}">\n${await readFile(path.join(ROOT, f), 'utf8')}\n</file>`));
    const cases = testCases.filter(tc => tc.automate).map(tc => ({ ...tc, xrayKey: keys[tc.id] }));
    return this.run({
      agent: 'automation-engineer', recording: 'automation.json', outputTool: 'submit_spec', schema: AutomationSchema,
      input: `<story>${storyKey}</story>\n<test_cases>\n${JSON.stringify(cases, null, 2)}\n</test_cases>\n<framework>\n${context.join('\n')}\n</framework>`
    });
  }
}
