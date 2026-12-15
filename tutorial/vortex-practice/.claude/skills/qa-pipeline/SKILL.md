---
name: qa-pipeline
description: Orchestrates the full QA flow for a Jira story - story analysis, manual test cases, Xray upload, traceability matrix, Playwright automation, execution and summary report. Use when asked to "test story VQA-123", "run the QA pipeline" or to take a story from requirement to results.
---
# QA pipeline (orchestrator playbook)

You are the orchestrator. Hand each step to the named sub-agent, pass it the previous step's file, and check its output before moving on. All files go to `qa-runs/<STORY>/<timestamp>/`.

| Step | Sub-agent | Input | Output file | Check before continuing |
|---|---|---|---|---|
| 1 Story analysis | story-analyst | the Jira story (Jira MCP, or `orchestrator/stories/<KEY>.json`) | `1-analysis.json` | every criterion numbered; questions listed, not guessed |
| 2 Manual test cases | test-case-designer | `1-analysis.json`, `test-data/users.json` | `2-test-cases.json` | every testable AC covered; no duplicates |
| 3 Xray upload | xray-publisher | `2-test-cases.json` | `3-xray-keys.json` | one key per test case; linked to the story |
| 4 RTM | rtm-builder | steps 1–3 | `rtm.csv`, `rtm.html` | gaps shown as NOT COVERED |
| 5 Automation | automation-engineer | test cases with keys | `tests/generated/<KEY>-*.spec.ts` | `npx tsc --noEmit` passes |
| 6 Execution | test-runner | the spec | `results.json`, `junit.xml` | every failure classified |
| 7 Reporting | qa-reporter | everything | `summary.md`, bug drafts | verdict matches the results |

**Ask the user before** steps that write to Jira or Xray (step 3, and importing results in step 7) unless they said to go ahead.

**Deterministic route.** The same flow exists as code. Prefer it in CI or when the user wants a repeatable run:

```bash
npm run qa:pipeline -- <KEY> --replay   # offline sample (VQA-101)
npm run qa:pipeline -- <KEY>            # Claude for steps 1, 2, 5; local story; Xray dry run
npm run qa:pipeline -- <KEY> --live     # real Jira and Xray
```

Stop and report if a step's check fails. Never skip step 6: a generated test that was not run proves nothing.
