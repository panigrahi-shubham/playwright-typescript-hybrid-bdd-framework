<!-- Generated from tutorial/src/15-multi-agent.md by build-book.ts. Edit the source, not this file. -->

# Part 15 — Multi-agent architecture for QA

## 15.1 Why more than one agent

**Concept.** One agent with every tool and one long conversation gets confused on big jobs: its context fills with snapshots, it forgets the plan, and it grades its own homework. Splitting the work gives each agent **one job, a small tool set and a short context**, and lets one agent check another.

| Agent | Job | Tools | Output |
|---|---|---|---|
| **Planner** | turn a requirement into scenarios with expected results and test data | none (or read-only docs) | JSON list of scenarios |
| **Executor** | carry out one scenario in the browser | Playwright MCP | steps taken, observations, snapshots |
| **Verifier** | decide PASS/FAIL from the expected result and the evidence only | none, or a fresh snapshot | verdict with reasons |
| **Test writer** | turn a passed scenario into a Playwright spec in the project's style | read page objects, `run_test` | a spec file that passes on its own |
| **Triage** | for a failed test, decide product bug vs test bug vs environment | `get_test_results`, `get_console_errors`, `get_network_failures`, traces | classification and a draft bug report |
| **Reporter** | write the run summary for humans | none | Markdown report |

The **orchestrator** is normal code (not a model) that calls the agents in order, passes data between them as JSON, enforces budgets, and decides what runs in parallel.

## 15.2 Patterns

- **Pipeline**: planner → executor → verifier → reporter. Simple, predictable; the default choice.
- **Fan-out / fan-in**: the planner produces 5 scenarios; 5 executors run in parallel (each in its own isolated browser); the verifier and reporter collect the results.
- **Maker–checker**: one agent produces, another reviews (test writer and a reviewer agent that checks style rules and runs the test). Iterate a fixed number of times.
- **Router**: a cheap, fast model classifies the request (UI? API? bug report?) and sends it to a specialist.

Keep the number of agents small. Every hand-off can lose information, and every agent costs tokens and time.

## 15.3 A design for Vortex QA

```ts
// A sketch to build on top of agent/llm.ts and agent/tools.ts (this file is not in the practice project).
interface Scenario { id: string; title: string; steps: string[]; expected: string; account?: string }
interface Execution { scenarioId: string; actions: string[]; observations: string[]; blocked?: string }
interface Verdict { scenarioId: string; status: 'PASS' | 'FAIL' | 'BLOCKED'; reason: string; evidence: string[] }

async function orchestrate(requirement: string): Promise<Verdict[]> {
  const scenarios = await planner.run(requirement);                         // structured output, max 5
  const executions = await Promise.all(scenarios.map(s =>                   // fan-out, each with its own browser
    withBudget({ steps: 25, tokens: 60_000 }, () => executor.run(s))));
  const verdicts = await Promise.all(executions.map((e, i) =>
    verifier.run({ scenario: scenarios[i], execution: e })));               // sees evidence, not the executor's opinion
  for (const v of verdicts.filter(v => v.status === 'PASS'))
    await testWriter.run(scenarios.find(s => s.id === v.scenarioId)!);      // maker
  return verdicts;
}
```

Design decisions worth noticing:

- The **verifier never sees the executor's conclusion**, only the expected result and the raw observations. It cannot be talked into a PASS.
- Each executor gets a **separate browser context and a separate test user** (the same idea as the `shopperApi` fixture), so parallel agents do not share carts.
- **Budgets per agent**, plus an overall budget in the orchestrator.
- Data between agents is **typed JSON** validated with Zod, not free text.
- The orchestrator **logs** every hand-off; a run can be replayed from the log.

## 15.4 Testing the agents themselves

Agents are software, so they need tests:

| Level | How |
|---|---|
| Unit | the orchestrator and guardrails with a scripted model (`ScriptedLLM`): budgets stop runs, bad JSON is rejected, a PASS without evidence is refused |
| Contract | each agent's output validates against its schema for a set of inputs |
| Evaluation | a fixed set of requirements on the local site with known answers, including seeded bugs (sign in as `problem_user`) and features that work; measure verdict accuracy, false PASS rate, steps and cost over several runs |
| Safety | prompt-injection pages, requests to leave the allowed origin, destructive actions without approval: all must be refused |
| Regression | rerun the evaluation set when a prompt, tool or model version changes; compare to the last baseline |

Vortex is well suited to evaluation sets: the local site resets to a known state on restart, `problem_user` switches on known defects, and the UI Lab has deliberately tricky widgets (shadow DOM, iframes, delayed elements, dynamic IDs) that show where an agent struggles.

## 15.5 Real QA example

A QA platform team runs a **failure triage pipeline** on every red nightly build: for each failed test, a triage agent collects the error, the trace summary, console errors and failed requests through the MCP server, classifies the failure, and drafts a bug report; a reviewer agent checks that the draft quotes real evidence; a human approves before anything is filed. Testers start the day with classified failures instead of a wall of red.

## 15.6 Practical task

1. Split `agent/agent.ts` into a planner (no tools, returns scenarios through a `submit_plan` tool) and an executor (browser tools, one scenario per run). Keep the verdict guardrail.
2. Add a verifier that receives only `expected` and the executor's observations, and compare its verdicts with the single-agent version on three requirements.
3. Run executors for three scenarios in parallel with `Promise.all`, each with its own Playwright MCP process (`--isolated`). What breaks? (Shared test accounts are the usual answer.)
4. Write unit tests for your orchestrator with `ScriptedLLM`: a budget overrun ends the run with BLOCKED; a planner returning invalid JSON is retried once and then fails clearly.
5. Build an evaluation set of 10 requirements (5 that work, 5 that should fail as `problem_user`) and record accuracy over 3 runs.

## 15.7 More explanation: code orchestrator or model orchestrator?

There are two ways to coordinate agents, and the next chapter uses both.

| | Code orchestrator | Model orchestrator |
|---|---|---|
| Who decides the next step | your TypeScript (`orchestrate()` above) | an "orchestrator agent" (a model) that calls sub-agents as tools |
| Predictability | high: same order every run | lower: the model may skip, repeat or reorder |
| Flexibility | you code every path | adapts to unexpected situations |
| Best for | CI pipelines, scheduled jobs, compliance (every step logged in order) | interactive work in an AI coding tool, exploratory tasks |
| Where it lives | `orchestrator/*.ts`, run by `npm` or CI | agent definition files (`.claude/agents/*.md`), skills and MCP config |

**Agent definition files.** AI coding tools (Claude Code, GitHub Copilot in VS Code and others) let you describe a specialised agent in a Markdown file: a short header with its name, a description of **when** to use it, and which tools it may use, followed by its instructions. The main assistant (the orchestrator) reads the descriptions and hands work to the right agent, which runs with its own fresh context. **Skills** are reusable instruction folders (a `SKILL.md` plus scripts or templates) that any agent loads when a task matches. Together with MCP servers for Jira, Xray and Playwright, that is exactly the architecture in the next chapter.

**Hand-off contracts.** Whichever orchestrator you choose, define what each agent receives and returns as a schema (a JSON file per step works well). Files on disk also make each step **resumable**: if Xray upload fails, you rerun from step 3 instead of regenerating test cases.

## Interview questions

<details><summary>When is a multi-agent design better than a single agent?</summary>

When the task has distinct phases that need different tools or perspectives (plan, act, judge), when contexts get too long for one agent, when work can run in parallel, or when you need independent checking. For small tasks, one agent with good tools and guardrails is simpler and cheaper.
</details>

<details><summary>How do agents share information?</summary>

Through the orchestrator, as structured data (JSON validated against schemas), not by reading each other's whole conversations. Shared state is stored outside the models (files, a database, the test results), and each agent gets only what it needs.
</details>

<details><summary>Why separate the executor from the verifier?</summary>

An agent that both acts and judges tends to confirm its own success. A verifier that sees only the expected result and the raw evidence gives an independent judgement, like a second tester reviewing a test run, and makes false passes much rarer.
</details>

<details><summary>What are the main risks of multi-agent systems?</summary>

Higher cost and latency, information lost at hand-offs, errors that compound from one agent to the next, harder debugging, shared resources clashing when agents run in parallel, and a larger attack surface for prompt injection. Mitigate with typed hand-offs, budgets, logs, isolation and evaluation sets.
</details>

<details><summary>How do you test an AI agent system?</summary>

Unit-test the deterministic code with scripted models; contract-test each agent's output schema; evaluate behaviour on a fixed task set with known answers over several runs; red-team the safety rules; and re-run the evaluation on every prompt, tool or model change, tracking accuracy, false-pass rate and cost.
</details>

## Assessment

- [ ] I can describe five agent roles and the tools each needs.
- [ ] I can explain pipeline, fan-out, maker–checker and router patterns.
- [ ] I split the single agent into a planner and an executor.
- [ ] I wrote orchestrator tests with a scripted model.
- [ ] I can explain how I would evaluate an agent on Vortex QA.
