<!-- Generated from tutorial/src/16-projects-and-roadmap.md by build-book.ts. Edit the source, not this file. -->

# Part 16 — Portfolio projects and the 24-week plan

## 16.1 Five portfolio projects

Build each in your own GitHub repository (or a folder of this one), with a README that says what it tests, how to run it, and what you learned. Interviewers open READMEs first.

### Project 1 — E-commerce UI automation framework (Weeks 5–10)

**Scope.** Vortex QA storefront: login, search, filters, product page, cart, checkout, orders, seller dashboard.
**Must have.** Page objects for every page used; custom fixtures with per-test users; data-driven tests from JSON; environments (local, live); tags (`@smoke`, `@regression`, `@cross-browser`); HTML report with traces on failure; 40+ tests, all independent, passing with 4 workers.
**Stretch.** Visual tests for three components; accessibility scans of five pages; a mobile project.
**Start from.** `vortex-practice/` Parts 2–6.

### Project 2 — API automation framework (Weeks 11–13)

**Scope.** Vortex `/api`: auth, products, cart, checkout, orders, seller products, uploads.
**Must have.** A typed API client; schema validation for every response type; positive, negative, auth (401), permission (403) and ownership tests; CRUD lifecycle with cleanup; hybrid UI+API tests that use the API for setup.
**Stretch.** A contract file (OpenAPI) generated from your schemas; a performance smoke (response times under a budget).
**Start from.** Part 7.

### Project 3 — CI/CD test pipeline (Weeks 14–15)

**Scope.** Projects 1 and 2 in GitHub Actions.
**Must have.** Lint and type-check, API tests and smoke on every pull request; nightly full regression with sharding; reports and traces as artifacts; a status badge in the README; secrets in the secret store.
**Stretch.** Run the local Vortex site inside the pipeline; merged shard reports; a chat notification on nightly failure; Docker image for local runs.
**Start from.** Part 10 and `ci/playwright.yml`.

### Project 4 — Playwright MCP server (Weeks 17–19)

**Scope.** Your framework, exposed to AI assistants.
**Must have.** The ten tools from Part 12 with strict inputs; a resource and a prompt; tests for the server (valid calls, invalid input, path traversal, other origins); setup instructions for two AI clients; a short screen recording of an assistant using it.
**Stretch.** `list_specs`, `run_api_check`, an HTTP transport with a token.
**Start from.** `mcp-server/`.

### Project 5 — AI testing agent (Weeks 20–23)

**Scope.** Requirement → scenarios → browser execution → verification → report.
**Must have.** The single agent from Part 14 with guardrails (evidence, budgets, approval, allowed origins); offline tests with a scripted model; an evaluation set of 10 requirements with accuracy numbers in the README.
**Stretch.** The planner/executor/verifier split from Part 15; generated specs that pass in CI; failure-triage mode that uses your MCP server.
**Start from.** `agent/`.

## 16.2 The 24-week timeline

About 1–2 hours on weekdays and 3–4 hours on one weekend day.

| Weeks | Topic | Book part | Deliverable |
|---|---|---|---|
| 1–2 | JavaScript and TypeScript | Part 1 | `basics/` exercises, the test runner with TC-05/TC-06 |
| 3 | Playwright basics, config, codegen, UI mode | Part 2 | first spec file, 3 tests |
| 4 | Locators and interactions | Part 3 | all UI Lab interactions automated |
| 5 | Assertions, waits, flakiness | Part 4 | waits spec with no `waitForTimeout` |
| 6 | Contexts, storage, network mocking, devices | Part 5 | mocks, two-user test, mobile test |
| 7–8 | Framework design: POM, fixtures, data, environments | Part 6 | `CheckoutPage`, `Header`, setup project |
| 9–10 | **Project 1** | | 40+ tests, README |
| 11–12 | API testing | Part 7 | API suite with schemas and auth tests |
| 13 | **Project 2** finish; database testing | Part 8 | API framework README; DB tests running |
| 14 | Advanced QA: parallel, cross-browser, visual, a11y, traces | Part 9 | a11y bug report, visual baselines |
| 15 | CI/CD, Git, Docker | Part 10 | **Project 3** green pipeline |
| 16 | Buffer and revision | Parts 1–10 | answer every interview question out loud |
| 17 | MCP fundamentals, Playwright MCP | Part 11 | AI-written test reviewed and fixed |
| 18–19 | Custom MCP server | Part 12 | **Project 4** |
| 20 | AI and LLM fundamentals, prompting | Part 13 | prompt library for test design |
| 21–22 | AI testing agent | Part 14 | agent with two new guardrails |
| 23 | Multi-agent design and agent evaluation | Part 15 | **Project 5** with evaluation numbers |
| 24 | Portfolio, resume, mock interviews | Part 16, question bank | five READMEs, two mock interviews |

## 16.3 Progress checklist

Tick the assessment boxes at the end of each part. Before calling a part done:

- [ ] Part 1 — language basics, async, TypeScript types and classes
- [ ] Part 2 — first tests, config, CLI, codegen, UI mode
- [ ] Part 3 — locator strategy and every interaction type
- [ ] Part 4 — web-first assertions, waits, flaky-test fixes
- [ ] Part 5 — contexts, storage state, mocking, devices, console checks
- [ ] Part 6 — POM, fixtures, global setup, environments, test data
- [ ] Part 7 — API tests, schemas, auth, ownership, hybrid tests
- [ ] Part 8 — SQL, transactions, API vs DB checks, cleanup
- [ ] Part 9 — parallel runs, retries, cross-browser, visual, accessibility, traces, reporters
- [ ] Part 10 — Git workflow, GitHub Actions, Docker, Jenkins
- [ ] Part 11 — MCP concepts, Playwright MCP in an AI client
- [ ] Part 12 — own MCP server with safe tools
- [ ] Part 13 — LLM concepts, prompting for QA, testing AI features
- [ ] Part 14 — agent loop with guardrails and reports
- [ ] Part 15 — multi-agent design and agent evaluation

## 16.4 Presenting your work

**Resume lines** (adapt the numbers to what you built):

- Built a Playwright + TypeScript framework (POM, custom fixtures, API-based test data) with 60 UI and API tests for an e-commerce marketplace; runs in 4 minutes with 4 workers and 2 CI shards.
- Added schema validation and authorization tests to the API suite that found an object-ownership gap / an accessibility defect (name what you really found).
- Wrote an MCP server that lets AI assistants run the suite, inspect pages and draft bug reports, with input validation and origin restrictions.
- Built an AI testing agent with evidence-based verdicts and an evaluation set (accuracy X% over 3 runs).

**Telling the story in an interview**: problem (what the site needed), your design choices and why, one hard problem and how you solved it (for example: a flaky logout caused by a menu that was already open; a console-error test that caught a real CSP warning), and the result in numbers.
