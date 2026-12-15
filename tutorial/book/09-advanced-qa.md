<!-- Generated from tutorial/src/09-advanced-qa.md by build-book.ts. Edit the source, not this file. -->

# Part 9 — Advanced QA automation

## 9.1 Parallel execution and sharding

**Concept.** Playwright runs test files in parallel **worker processes** (by default, half your CPU cores). With `fullyParallel: true`, tests inside one file run in parallel too.

```bash
npx playwright test --workers=4
npx playwright test --shard=1/3       # this machine runs the first third; CI runs 3 machines
npx playwright merge-reports ./all-blob-reports --reporter html   # combine shard reports (blob reporter)
```

```ts
test.describe.configure({ mode: 'serial' });    // run in order, stop after the first failure (use rarely)
test.describe.configure({ mode: 'parallel' });  // parallel even without fullyParallel
```

Parallel tests must not share data. That is why every cart and checkout test in this book uses a brand-new shopper.

## 9.2 Retries and flaky tests

`retries: 2` re-runs a failing test. A test that fails and then passes is marked **flaky** in the report. Retries keep a pipeline green while you investigate; they are not a fix. Useful settings:

```ts
trace: 'on-first-retry'           // record a trace only when a retry happens (cheap)
test.describe.configure({ retries: 0 });   // a file that must never be retried
test.info().retry                 // the current retry number, e.g. to clean up differently
```

Track flaky tests over time (the HTML report, or a dashboard fed by the JSON reporter) and give each one a ticket and an owner.

## 9.3 Cross-browser testing

The config has `firefox` and `webkit` projects that only run tests tagged `@cross-browser` (the `grep` setting). Running every test on three browsers triples the time and rarely finds more bugs; a tagged subset of key flows is the usual compromise.

```bash
npx playwright install firefox webkit
npx playwright test --project=firefox --project=webkit
```

## 9.4 Visual regression

```ts
await expect(page).toHaveScreenshot('shop.png', { fullPage: true, maxDiffPixelRatio: 0.01 });
await expect(locator).toHaveScreenshot({ mask: [page.getByTestId('product-rating')] });   // hide changing parts
```

The first run fails and writes a **baseline** image; later runs compare against it. Update baselines after an intended change with `--update-snapshots`. Baselines differ between operating systems and browsers (font rendering), so create them on the same platform as CI, usually in the official Playwright Docker image. Mask or stub anything that changes: dates, random recommendations, animations (`animations: 'disabled'` is the default for screenshots).

## 9.5 Accessibility

`@axe-core/playwright` runs the axe rules engine on the page and returns violations (missing labels, low contrast, wrong ARIA).

## 9.6 Performance checks

A functional test can read the browser's Navigation Timing API and enforce a **budget**. This is not load testing (use k6, JMeter or Gatling for that), but it catches a page that suddenly takes 8 seconds. For deeper audits, Lighthouse can run through Playwright with the `playwright-lighthouse` package on Chromium.

## 9.7 Code

**`vortex-practice/tests/advanced/quality.spec.ts`**

```ts
// Part 9: accessibility, visual regression and a simple performance budget.
import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../../fixtures/testFixtures';

// Practice: run the same scan on /product/8. It reports "label-content-name-mismatch": find the element and explain why.
test('the login page has no WCAG 2.1 AA violations', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByTestId('login-form')).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).include('main').analyze();
  expect(results.violations.map(v => v.id)).toEqual([]);
});

test('the product page loads within the budget', async ({ page }) => {
  await page.goto('/product/8');
  await expect(page.getByTestId('product-title')).toBeVisible();
  const nav = await page.evaluate(() => {
    const t = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    return { domContentLoaded: t.domContentLoadedEventEnd - t.startTime, load: t.loadEventEnd - t.startTime };
  });
  expect(nav.domContentLoaded).toBeLessThan(3_000);
});

test('visual: the product detail block looks the same @visual', async ({ page }) => {
  test.skip(!process.env.VISUAL, 'Run with VISUAL=1; create baselines first with --update-snapshots');
  await page.goto('/product/8');
  await expect(page.getByTestId('product-detail')).toHaveScreenshot('product-8-detail.png', { maxDiffPixelRatio: 0.01 });
});
```
**Line by line.**

- `new AxeBuilder({ page }).withTags([...]).include('main').analyze()`: scan only the main content against WCAG 2.1 A and AA rules. `exclude(selector)` and `disableRules([...])` exist for known, ticketed issues.
- `expect(results.violations.map(v => v.id)).toEqual([])`: comparing the list of rule IDs gives a short, readable failure. Attach the full `results.violations` to the report with `testInfo.attach` when you need details.
- **A real finding**: the scan was first written for `/product/8` and failed with `label-content-name-mismatch`: a control's accessible name does not contain its visible text, so a voice-control user saying the visible text cannot activate it. That is a genuine bug in the site. The tutorial test scans `/login`, and the product page is left as your exercise.
- `performance.getEntriesByType('navigation')[0]`: timings for the page load, measured by the browser. The budget (3 s for DOMContentLoaded) is generous for a local site; agree real numbers with the team.
- `test.skip(!process.env.VISUAL, …)`: visual tests run only when asked (`VISUAL=1`), because baselines are platform-specific.

## 9.8 Debugging and traces

| Tool | When |
|---|---|
| `npx playwright test --debug` | step through a test with the inspector |
| `await page.pause()` | stop at a line and explore in the inspector |
| `npx playwright test --ui` | watch mode, time travel through every action, pick locators |
| **Trace viewer** `npx playwright show-trace trace.zip` | after a failure, especially on CI: DOM snapshot before and after every action, console, network, source line |
| `DEBUG=pw:api npx playwright test` | log every Playwright call |
| `PWDEBUG=console` | adds `playwright.$()` helpers to the browser's DevTools console |

Our config keeps a trace, a screenshot and a video only for failing tests (`retain-on-failure`). Open the HTML report and click a failed test to find them.

## 9.9 Reporting

Built-in reporters: `list`, `line`, `dot`, `html`, `json`, `junit` (for Jenkins, Azure DevOps and test-management tools), `blob` (for merging shards), `github` (annotations on pull requests). You can combine them:

```ts
reporter: [['list'], ['html', { open: 'never' }], ['junit', { outputFile: 'results/junit.xml' }]]
```

Third-party reporters such as Allure (`allure-playwright`) add history and trends. You can also write your own reporter class with `onTestEnd` (the MCP server in Part 12 reads the JSON reporter's output).

## 9.10 Real QA example: a release-day checklist in tests

Before a release, a team typically runs: the smoke suite on all three browsers, the full regression on Chromium with 4 shards, the API suite, an accessibility scan of the top 10 pages, visual checks on the home, product and checkout pages, and the performance budget on the product page. Tags and projects make each of those one command.

## 9.11 Practical task

1. Run the suite with `--workers=1` and `--workers=6`. Note the times. Does anything fail only in parallel?
2. Tag three more tests `@cross-browser` and run them on Firefox and WebKit.
3. Run the axe scan on `/product/8`, find the element with `label-content-name-mismatch` in the report (`violations[0].nodes`), and write a bug report (title, steps, expected, actual, WCAG reference).
4. Create visual baselines for the product detail block (`VISUAL=1 npx playwright test quality --update-snapshots`), change the page's theme in the test, and look at the diff image in the report.
5. Add the `junit` reporter and open the XML.
6. Make a test fail on purpose, then find the failing step in the trace viewer and describe what the page showed.

## 9.12 More explanation: the trace viewer, the test pyramid and tags

**A walk through the trace viewer** (`npx playwright show-trace path/to/trace.zip`, or click "Trace" in the HTML report):

| Area | What it shows | Use it to answer |
|---|---|---|
| Actions list (left) | every Playwright call with its duration | which step failed, which step was slow |
| Timeline (top) | screenshots over time | what the page looked like during the test |
| DOM snapshot (centre) | the page **before**, **during** and **after** the selected action; you can inspect it with DevTools | was the element there? was it covered? |
| Locator picker | try locators against the snapshot | would a different locator have worked? |
| Call / Log tabs | arguments, and the auto-wait log ("waiting for element to be visible…") | why did the action wait or time out? |
| Errors | the failure message and stack | |
| Console | browser console messages | JavaScript errors in the app |
| Network | every request with status, headers and body | did the API fail? what did it return? |
| Source | the test line for the selected action | |
| Attachments | screenshots, files from `testInfo.attach` | |

**Classify every failure** before fixing it: (1) **product bug**: the application is wrong; file it. (2) **test bug**: wrong locator, wrong expectation, race condition; fix the test. (3) **environment**: site down, data reset, expired credentials; fix the environment or make the test independent of it. (4) **flaky**: passes on retry; investigate with the trace, never just ignore.

**The test pyramid**

```text
            ▲ few      UI end-to-end tests (slow, most realistic): key user journeys
           ▲▲▲         API / integration tests: business rules, permissions, contracts
         ▲▲▲▲▲▲ many   unit tests (developers): functions and components
```

Most bugs should be caught as low as possible. A UI test for every validation rule is slow and fragile; test the rules through the API and keep one UI test that proves errors are displayed.

**A tag strategy**

| Tag | Meaning | When it runs |
|---|---|---|
| `@smoke` | the 10–20 most important checks | every pull request and deployment |
| `@regression` (or untagged) | everything else | nightly / before release |
| `@cross-browser` | flows to run on Firefox and WebKit | nightly |
| `@slow` | long tests | excluded from pull requests with `--grep-invert @slow` |
| `@visual`, `@a11y` | special suites | on demand or nightly |
| `@known-bug` | linked to a ticket, marked `test.fail()` | always, so you notice when it is fixed |

## Interview questions

<details><summary>How does Playwright run tests in parallel?</summary>

In separate worker processes, each with its own browser. Files are distributed across workers; with `fullyParallel` tests within a file are too. Each test still gets its own context. Across machines, `--shard=i/n` splits the suite, and the blob reporter plus `merge-reports` combines results.
</details>

<details><summary>What is the difference between workers and shards?</summary>

Workers are processes on one machine. Shards split the test list across machines (CI jobs). You use both: e.g. 4 shards × 2 workers.
</details>

<details><summary>Are retries good practice?</summary>

On CI, a small number (1–2) is reasonable to avoid blocking a release on a known infrastructure blip, and Playwright marks such tests as flaky. But they hide problems if nobody looks at the flaky list. Every flaky test needs investigation, and retries should be off locally so you see failures.
</details>

<details><summary>How do you do visual regression testing in Playwright, and what are the pitfalls?</summary>

`expect(page or locator).toHaveScreenshot()` compares against a stored baseline, with thresholds such as `maxDiffPixelRatio`. Pitfalls: platform-specific rendering (generate baselines in the same Docker image as CI), dynamic content (mask it or mock it), animations, fonts loading late, and too many baselines to maintain. Keep visual tests to stable, important components.
</details>

<details><summary>How do you test accessibility with Playwright?</summary>

Run axe-core via `@axe-core/playwright` on key pages and states (dialogs open, errors shown) and fail on violations of the agreed WCAG level. Also use role-based locators, which fail when elements lack accessible names, and `toMatchAriaSnapshot` for structure. Automated tools find roughly a third of issues; keyboard and screen-reader checks by hand are still needed.
</details>

<details><summary>What is in a Playwright trace?</summary>

A timeline of every action with DOM snapshots before and after, screenshots, console logs, network requests and responses, the test source line, and errors. It is a zip file you open in the trace viewer locally or at trace.playwright.dev. It is the main tool for debugging CI failures.
</details>

<details><summary>Which trace setting would you use on CI?</summary>

`on-first-retry` (record only when a test is retried) or `retain-on-failure` (record every test, keep only failing ones). `on` for everything is expensive in time and storage. We use `retain-on-failure` so even the first failure has a trace.
</details>

<details><summary>Can Playwright do performance testing?</summary>

It can measure page-level performance in a functional test: navigation timing, Web Vitals through `PerformanceObserver`, Lighthouse audits on Chromium, and network throttling through CDP. It is not a load-testing tool; simulating thousands of users needs k6, JMeter, Gatling or Artillery.
</details>

<details><summary>How do you debug a test that fails only on CI?</summary>

Download the trace and report artifacts, compare the trace with a local passing run, check the CI environment (screen size, time zone, slower CPU, different data, missing secrets), reproduce with the same Docker image and `--workers` as CI, and add logging or `test.step`s around the failing part. Avoid "fixing" by adding sleeps.
</details>

## Assessment

- [ ] I can explain workers, shards, retries and flaky tests.
- [ ] I ran tests on Firefox and WebKit.
- [ ] I ran an accessibility scan and wrote a bug report from it.
- [ ] I created and compared a visual baseline.
- [ ] I can debug a failure from a trace file alone.
- [ ] I configured at least three reporters.
