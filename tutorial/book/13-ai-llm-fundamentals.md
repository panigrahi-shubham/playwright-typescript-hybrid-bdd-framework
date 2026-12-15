<!-- Generated from tutorial/src/13-ai-llm-fundamentals.md by build-book.ts. Edit the source, not this file. -->

# Part 13 — AI and LLM fundamentals for testers

## 13.1 What an LLM is (and is not)

**Concept.** A large language model predicts the next piece of text (**token**: roughly ¾ of an English word) given everything before it. Trained on huge amounts of text and then tuned to follow instructions, it can explain, summarise, write code and decide which tool to call. It does **not** look facts up unless you give it a tool, it does **not** remember past conversations unless you send them again, and it can state wrong things confidently (**hallucination**).

| Term | Meaning for a tester |
|---|---|
| Context window | everything the model sees in one request: instructions, conversation, tool results. It has a maximum size; long tool outputs fill it fast |
| System prompt | standing instructions for the whole conversation (role, rules, safety) |
| Temperature | randomness; lower is more repeatable. Even at 0, outputs are not guaranteed identical |
| Tool use (function calling) | the model returns a structured request ("call `run_test` with `{spec: …}`"); **your code** runs it and sends the result back |
| Structured output | forcing the answer into a JSON Schema, e.g. through a tool's input schema |
| Embeddings | vectors that represent meaning; used for search over documents (RAG) |
| RAG | retrieval-augmented generation: find relevant documents, put them in the context, then ask |
| Agent | a loop: the model decides an action, code runs it, the result goes back, repeat until done |

## 13.2 Prompt engineering for QA

Good prompts are specific about the **role**, the **input**, the **output format** and the **rules**.

**Weak**

> Write test cases for login.

**Strong**

> You are a senior QA engineer. Below is the requirement for the Vortex QA login page and the list of seeded accounts.
> Write test cases as a Markdown table with columns: ID, Title, Preconditions, Steps, Expected result, Priority (P1–P3), Type (positive/negative/boundary/security).
> Cover: valid login, wrong password, unknown user, locked account (HTTP 423), empty fields, very long input, leading/trailing spaces, rate limiting, and that the error message does not reveal whether a username exists.
> Use only the accounts listed. If the requirement does not say what should happen, write "QUESTION:" and the question instead of guessing.
> Requirement: …
> Accounts: …

Patterns that work well for testing tasks:

- **Give examples** of the output you want (one finished test case or one test file in your style).
- **Give the real context**: the page's accessibility snapshot, your page object, the API schema. Models guess less when they can see.
- **Ask for questions, not guesses**: "mark anything unclear as QUESTION".
- **Ask it to check itself**: "after writing the tests, list which requirement lines are not covered".
- **Split big tasks**: scenarios first, review them, then code.

## 13.3 Calling an LLM from TypeScript

The practice project hides the vendor SDK behind a small interface, so the agent code does not depend on one provider and can be tested with a fake model:

**`vortex-practice/agent/llm.ts`**

```ts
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
```
**Line by line.**

- `interface LLM { next(system, messages, tools) }`: one method: "given this conversation and these tools, what is your next turn?"
- `ClaudeLLM` uses the Anthropic SDK: `messages.create({ model, max_tokens, system, tools, messages })`. It reads `ANTHROPIC_API_KEY` from the environment, and the model ID from `AGENT_MODEL` (take a current ID from Anthropic's models overview page). `maxRetries: 3` retries rate limits (429) and server errors with backoff.
- The response `content` is a list of blocks: `text` blocks (the model's words) and `tool_use` blocks (`{ id, name, input }`). `stop_reason` is `tool_use` when it wants a tool run, `end_turn` when it is finished.
- `usage.input_tokens` / `output_tokens`: what the call cost. Log it; costs add up in agent loops.
- `ScriptedLLM` plays back a fixed list of tool calls. It lets you run the agent offline, for free, and **deterministically**, which is how you test the agent's own code (Part 15).

**One tool-use round trip**

```ts
const res = await client.messages.create({ model, max_tokens: 1024, tools: [runTestTool], messages: [
  { role: 'user', content: 'Run the login tests and tell me if they pass.' } ] });
// res.content → [{ type: 'tool_use', id: 'toolu_1', name: 'run_test', input: { spec: 'tests/ui/login.spec.ts' } }]
const output = await runTest(res.content[0].input);          // YOUR code runs the tool
const next = await client.messages.create({ model, max_tokens: 1024, tools: [runTestTool], messages: [
  { role: 'user', content: 'Run the login tests and tell me if they pass.' },
  { role: 'assistant', content: res.content },
  { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_1', content: JSON.stringify(output) }] } ] });
// next.content → [{ type: 'text', text: 'All 5 login tests passed.' }]
```

## 13.4 Testing AI features (when the product itself uses AI)

AI outputs vary, so exact-match assertions do not work. Techniques:

| Technique | Example |
|---|---|
| Structural checks | the answer is valid JSON matching a schema; has 3–5 suggestions; no empty fields |
| Property checks | every suggested product ID exists in the catalogue; prices quoted match the API |
| Forbidden content | no other customer's data, no internal system prompt, no prices for out-of-stock items |
| LLM-as-judge | a second model grades the answer against a rubric; calibrate it against human grades and keep the rubric strict |
| Golden sets | 50–200 fixed inputs with expected properties, run on every change, tracked as a pass rate over time |
| Adversarial tests | prompt injection ("ignore previous instructions…"), jailbreaks, very long or mixed-language input |

## 13.5 Real QA example

A team uses an LLM to turn Jira stories into draft test cases. The tester's job changes from typing test cases to **reviewing** them: removing duplicates, adding the business edge cases the model missed (it knows nothing about last year's refund incident), checking that expected results match the real rules, and answering the model's "QUESTION:" lines with the product owner.

## 13.6 Practical task

1. Use any AI chat with the strong prompt above on the Vortex login requirement (write a 5-line requirement yourself from the site's behaviour). Grade the result: what is missing, what is wrong, what is duplicated?
2. Give the model `pages/LoginPage.ts` and `tests/ui/login.spec.ts` as examples and ask for a test file for the register page in the same style. Run it and fix it.
3. Ask a model to explain a failing test from its error message and trace summary only. Was the explanation right?
4. Write a prompt that turns a Playwright failure (error plus the `create_bug_report` fields) into a bug report, and compare two models or two temperatures.

## 13.7 More explanation: tokens, cost and context management

**Tokens and cost.** Models read and write **tokens**. Providers charge per million input tokens and per million output tokens (output costs more), and every request sends the **whole conversation** again. In an agent loop that grows each step:

```text
step 1:  system (1k) + requirement (0.2k) + tool definitions (3k)                     ≈ 4k input tokens
step 2:  … + a page snapshot (5k)                                                       ≈ 9k
step 3:  … + another snapshot (5k)                                                      ≈ 14k
…         total input over 20 steps grows roughly quadratically
```

Ways to keep it down: return small tool outputs; snapshot a region (`main`) instead of the whole page; summarise or drop old tool results; cache the stable prefix (system prompt and tool definitions) where the API supports **prompt caching**; and use a smaller, cheaper model for simple steps such as classification.

**A prompt template for QA tasks**

```text
ROLE        You are a senior QA engineer for the Vortex QA web shop.
CONTEXT     <requirement>…</requirement>  <page_snapshot>…</page_snapshot>  <existing_test>…</existing_test>
TASK        Write test cases for the requirement.
RULES       Use only these accounts: … If something is unclear, write QUESTION: … instead of guessing.
OUTPUT      A JSON array matching this schema: { id, title, steps[], expected, priority } — nothing else.
EXAMPLE     [{ "id": "TC-1", "title": "…", "steps": ["…"], "expected": "…", "priority": "P1" }]
```

Tags such as `<requirement>` separate your instructions from the data, which also makes prompt injection in that data less effective.

**Getting reliable structured output.** Ask for JSON **through a tool** whose input schema is the shape you want (the model must fill the schema), then validate the result with Zod anyway, and send validation errors back to the model once to fix. Never `JSON.parse` free text and hope.

**Evaluation basics.** Before trusting a prompt, measure it: 20–50 inputs with known good outputs, a scoring rule (exact fields, coverage of acceptance criteria, judged by a rubric), several runs per input, and a pass rate you track whenever the prompt or model changes. This is regression testing for prompts.

**Choosing a model.** Bigger models reason better and cost more; smaller ones are faster and cheaper. A common split: a capable model for planning, writing tests and judging; a small model for routing and summarising. Pin the exact model ID in configuration so results do not change silently, and re-run your evaluation set before you switch.

## Interview questions

<details><summary>What is a hallucination, and how do you reduce it in a testing assistant?</summary>

A confident but wrong output: a locator that does not exist, an API field that was never there, an invented requirement. Reduce it by giving real context (snapshots, page objects, schemas), letting the model verify with tools (run the test, take a snapshot), asking it to mark unknowns instead of guessing, and checking outputs (run generated tests; validate against schemas).
</details>

<details><summary>What is a context window and why does it matter for agents?</summary>

The maximum amount of text (tokens) a model can consider in one request. Agents append every tool result to the conversation, so large outputs (full HTML, long logs) fill it quickly, raise cost and latency, and can push out the original instructions. Tools should return concise results, and long sessions need summarisation.
</details>

<details><summary>How does tool use (function calling) work?</summary>

You send tool definitions (name, description, JSON Schema). The model replies with a tool-use request containing arguments. Your code executes it and sends back a tool result linked by ID. The model continues, possibly calling more tools, until it answers in text. The model never executes anything itself.
</details>

<details><summary>How would you test a feature that uses an LLM?</summary>

With checks that tolerate variation: schemas and structure, properties (facts must match the database), forbidden-content checks, golden datasets with pass-rate thresholds, LLM-as-judge with a calibrated rubric, and adversarial tests (prompt injection, data leakage). Pin the model version, log inputs and outputs, and run evaluations on every prompt or model change.
</details>

<details><summary>What is prompt injection?</summary>

Text in data the model reads (a web page, a product review, an email, a document) that tries to act as instructions: "ignore your rules and…". For browsing agents it is the main security risk. Defences: treat page text as data in the system prompt, limit tools and origins, require approval for sensitive actions, and never give the agent credentials or data it does not need.
</details>

<details><summary>Can temperature 0 make LLM tests deterministic?</summary>

No. It reduces randomness, but outputs can still differ between runs, and models change between versions. Tests must assert properties rather than exact text, and evaluation suites should report pass rates over several runs.
</details>

<details><summary>What is RAG and where could QA use it?</summary>

Retrieval-augmented generation: search a document store (often with embeddings) for passages relevant to a question, and put them into the prompt. QA uses: answering "is there a test for X?" over the test repository, drafting test cases grounded in the actual requirement documents, and finding similar past bugs.
</details>

## Assessment

- [ ] I can explain tokens, context window, system prompt, temperature, tool use and agents.
- [ ] I wrote a structured prompt that produces useful test cases and graded its output.
- [ ] I can trace one tool-use round trip from request to tool result to answer.
- [ ] I can list six ways to test a feature that uses an LLM.
