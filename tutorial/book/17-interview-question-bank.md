<!-- Generated from tutorial/src/17-interview-question-bank.md by build-book.ts. Edit the source, not this file. -->

# Interview question bank

Each part ends with its own questions. This chapter adds **rapid-fire questions**, **scenario questions** and **live-coding tasks** across all parts. Practise answering out loud in about a minute each, then open the answer.

## Rapid fire

<details><summary>Default test timeout and expect timeout?</summary>30 seconds per test, 5 seconds per web-first assertion.</details>

<details><summary>Command to see the last HTML report?</summary><code>npx playwright show-report</code></details>

<details><summary>How do you run only failed tests from the last run?</summary><code>npx playwright test --last-failed</code></details>

<details><summary>How do you list tests without running them?</summary><code>npx playwright test --list</code></details>

<details><summary>What does <code>test.slow()</code> do?</summary>Triples the timeout for that test.</details>

<details><summary>What does <code>test.fail()</code> mean?</summary>The test is expected to fail; it is reported as failing if it unexpectedly passes. Useful for documenting known bugs.</details>

<details><summary>How do you add a tag without putting it in the title?</summary><code>test('title', { tag: ['@smoke'] }, async ({ page }) =&gt; {…})</code></details>

<details><summary>How do you add a custom annotation (e.g. an issue link)?</summary><code>test('…', { annotation: { type: 'issue', description: 'https://…' } }, …)</code> or <code>test.info().annotations.push(…)</code>.</details>

<details><summary>What does <code>page.pause()</code> do?</summary>Stops the test and opens the inspector (headed mode) so you can explore.</details>

<details><summary>What is <code>expect.configure</code>?</summary>Creates an <code>expect</code> with different defaults, e.g. <code>const slowExpect = expect.configure({ timeout: 15_000 })</code>, or soft by default.</details>

<details><summary>How do you extend <code>expect</code> with your own matcher?</summary><code>expect.extend({ async toHaveCartCount(page, n) { … return { pass, message } } })</code>.</details>

<details><summary>How do you press Ctrl on Windows and Cmd on Mac in one test?</summary>Use <code>ControlOrMeta</code>: <code>press('ControlOrMeta+A')</code>.</details>

<details><summary>How do you get text from all matching elements?</summary><code>await locator.allInnerTexts()</code> or <code>allTextContents()</code>; for checks prefer <code>toHaveText([...])</code>.</details>

<details><summary>Difference between <code>innerText</code> and <code>textContent</code>?</summary><code>innerText</code> is the rendered, visible text (respects CSS); <code>textContent</code> is all text nodes, including hidden ones.</details>

<details><summary>How do you upload a file with no file on disk?</summary><code>setInputFiles({ name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('x') })</code></details>

<details><summary>How do you test what is sent in a request body?</summary><code>const req = await page.waitForRequest(r =&gt; r.url().endsWith('/api/cart'))</code> then <code>req.postDataJSON()</code>.</details>

<details><summary>How do you throttle the network?</summary>Chromium only, through CDP: <code>const cdp = await context.newCDPSession(page); await cdp.send('Network.emulateNetworkConditions', {...})</code>; or delay responses in <code>page.route</code>.</details>

<details><summary>How do you control time in the page?</summary>The clock API: <code>page.clock.install()</code>, <code>setFixedTime</code>, <code>fastForward('05:00')</code>, <code>runFor</code>.</details>

<details><summary>Can you test Shadow DOM elements?</summary>Yes. Playwright's locators pierce open shadow roots automatically (except XPath).</details>

<details><summary>What is <code>toMatchAriaSnapshot</code>?</summary>Compares a region's accessibility tree with a YAML template: structure checks that ignore styling.</details>

<details><summary>What does <code>npx playwright install --with-deps</code> add?</summary>The operating-system libraries the browsers need (Linux CI).</details>

<details><summary>What does the <code>blob</code> reporter do?</summary>Writes a mergeable report per shard; combine with <code>npx playwright merge-reports</code>.</details>

<details><summary>What does MCP stand for, and which message format does it use?</summary>Model Context Protocol; JSON-RPC 2.0.</details>

<details><summary>Three MCP server primitives?</summary>Tools, resources, prompts.</details>

<details><summary>What does an agent need besides a model?</summary>Tools, a loop, a stopping condition, guardrails, and logs.</details>

## Scenario questions

<details><summary>Your login test passes locally but fails on CI about one time in five. What do you do?</summary>

Open the CI trace for a failed attempt. Typical findings: the test reads a value before the page settled, a shared account is used by two parallel tests (one logs out the other), CI is slower so a fixed wait is too short, or a cookie banner or toast covers the button on a smaller CI viewport. Reproduce with `--repeat-each=50 --workers=4`, fix the cause (web-first assertion, unique user, dismiss the banner with an init script), and prove it with repeated runs. Do not just raise retries.
</details>

<details><summary>Developers changed the checkout page and 30 tests broke. How do you avoid that next time?</summary>

The locators were probably spread across tests or tied to structure (CSS classes, nth-child). Move them into a `CheckoutPage` object, prefer roles, labels and agreed `data-testid`s, and agree with developers that test IDs are a contract changed with notice. Then the next change is one fix in one file. Also ask to see UI changes in pull requests early, and run the smoke suite on their branches.
</details>

<details><summary>The full regression takes 90 minutes. How do you make it faster?</summary>

Measure first (the report shows the slowest tests). Then: create data through the API instead of the UI; sign in once with storage state; run with more workers and shard across CI machines; remove duplicate coverage (move pure logic checks to API tests); mock slow third parties; run cross-browser only for tagged critical flows; and split the pipeline (smoke on pull requests, full suite nightly).
</details>

<details><summary>How would you test the "declined card" path on a real payment provider?</summary>

Use the provider's sandbox and its documented test card numbers (Vortex uses `4000 0000 0000 0002`). Check the UI error, that no order and no charge were created (API or database), that the cart is intact, and that a retry with a good card works. For error variants the sandbox cannot produce, mock the provider's response with `page.route` in a UI-only test.
</details>

<details><summary>A test needs a product that is out of stock. There is no such product in the data. What do you do?</summary>

Create it: through the seller API create a product with `stock: 0` (or set stock to 0) in the test's setup, use it, and delete it in teardown. If there is no API, use a database setup step or a test-data endpoint on the test environment. Do not rely on someone else's data that may change.
</details>

<details><summary>How do you test that one seller cannot edit another seller's product?</summary>

Create the product as seller A through the API; sign in as seller B; call PATCH and DELETE on A's product; expect 403 (Vortex returns code `not_owner`) and confirm through A's account that nothing changed. Also check the UI: B's dashboard must not show or link to A's product. That is `seller-crud.api.spec.ts`.
</details>

<details><summary>Product says: "Automate everything." How do you respond?</summary>

Agree on what gives the best return: stable, high-risk, frequently run paths (login, checkout, pricing rules, permissions) at the lowest layer possible (unit and API first, UI for user journeys). Some things stay manual or exploratory: new features still changing, usability, one-off checks. Show a plan with coverage by risk and the time it saves.
</details>

<details><summary>An AI assistant generated 20 tests for you. How do you decide which to keep?</summary>

Run them; discard those that fail for wrong reasons or test nothing meaningful. For the rest, check that each asserts a real requirement, uses the framework's page objects and fixtures, creates its own data, has no hard-coded waits, and is not a duplicate. Rewrite to the team's style. Keep the ones that add coverage; the AI's output is a draft, and you own the result.
</details>

<details><summary>How would you test the AI product-recommendation widget on a shop?</summary>

Structure: the widget shows 3–6 items, each with a name, price and link. Properties: every recommended product exists, is in stock and is not the product being viewed; prices match the catalogue API. Safety: no recommendations from another user's history; no inappropriate items. Behaviour: different inputs lead to plausible changes; repeat runs stay within bounds. Track a golden set over time.
</details>

<details><summary>Your MCP server's <code>run_test</code> tool accepts a spec path. How could it be abused and how do you prevent it?</summary>

Path traversal (`../../secret`), extra command-line flags (`--config=…`, `--reporter=…` that writes elsewhere), shell injection if a shell string is used, or very long runs. Prevent it with a strict pattern for allowed specs (after `path.normalize`), arguments passed as an array to `spawn` (no shell), an allowlist of projects, input length limits and a timeout.
</details>

## Live-coding tasks

Try each in 15–20 minutes without looking at the practice project, then compare.

1. **Locator task.** On `/cart` with two products, write a function that returns the quantity input of a product by name, and a test that increases one product's quantity and checks the other product's quantity did not change.
2. **Wait task.** On `/lab`, click "Load data (1–3 s)" and assert the result without any fixed wait. Then assert the spinner disappeared.
3. **Network task.** Make the shop show a single mocked product named "Interview Item" and assert the results count says 1.
4. **API task.** Write a test that signs in through the API, adds product 8 to the cart twice, and asserts the cart total equals 2 × the product's price from `/api/products/8`.
5. **Fixture task.** Write a fixture `signedInPage` that registers a new user through the API and gives the test a page already signed in as that user.
6. **Data-driven task.** Turn three negative login cases into one loop that generates three tests with unique titles.
7. **Debug task.** You are given a failing trace: the click on "Place order" timed out because "another element intercepts pointer events". Explain the cause and two fixes.
8. **TypeScript task.** Write a generic `retry<T>(fn: () => Promise<T>, times: number): Promise<T>` and explain why `expect.poll` or `toPass` is usually better inside tests.
9. **MCP task.** Register a tool `get_product_price` with a Zod schema (`id: positive integer`) that calls the site API and returns the price as text; return an error result for unknown IDs.
10. **Agent task.** Sketch the loop for an agent that keeps calling the model until it calls `submit_verdict` or 20 steps pass. Where do you put the evidence check?

## Questions to ask the interviewer

- What does your test pyramid look like today, and where do you want it to be?
- How long does the pipeline take on a pull request, and who fixes a red build?
- How do you handle flaky tests: is there a quarantine process?
- Do testers and developers share ownership of test code and test IDs?
- Are you using AI in testing today, and how do you check its output?
