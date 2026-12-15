<!-- Generated from tutorial/src/04-assertions-waits.md by build-book.ts. Edit the source, not this file. -->

# Part 4 — Assertions, waits and synchronisation

## 4.1 Two kinds of `expect`

**Concept.** Playwright's `expect` has two families, and mixing them up is the cause of most flaky tests.

| | Web-first (async) assertions | Generic (sync) assertions |
|---|---|---|
| Example | `await expect(locator).toHaveText('LED Desk Lamp')` | `expect(prices).toEqual([1, 2, 3])` |
| Works on | a `Locator`, a `Page`, an `APIResponse` | any value you already have |
| Retries? | **Yes**, until it passes or `expect.timeout` (5 s here) ends | No, checked once |
| Needs `await`? | Yes | No |

Rule: **if the value comes from the page, assert on the locator, not on a value you read.**

```ts
// Flaky: reads the text once, maybe before the search finished
expect(await page.getByTestId('results-count').innerText()).toBe('1 result');
// Stable: retries until the text matches
await expect(page.getByTestId('results-count')).toHaveText('1 result');
```

## 4.2 The assertions you will use most

**Locator assertions**

```ts
await expect(loc).toBeVisible();          toBeHidden();
await expect(loc).toBeEnabled();          toBeDisabled();   toBeEditable();
await expect(loc).toBeChecked();          not.toBeChecked();
await expect(loc).toBeFocused();          toBeEmpty();      toBeAttached();
await expect(loc).toHaveText('exact');    toHaveText(/regex/);  toHaveText(['a', 'b'])  // list, in order
await expect(loc).toContainText('part');
await expect(loc).toHaveValue('3');       toHaveValues(['a', 'b'])   // multi-select
await expect(loc).toHaveAttribute('aria-valuenow', '100');
await expect(loc).toHaveClass(/active/);  toHaveCSS('display', 'none');
await expect(loc).toHaveCount(12);
await expect(loc).toHaveAccessibleName('Add to cart');
await expect(loc).toMatchAriaSnapshot(`- button "Add to cart"`);
await expect(loc).toHaveScreenshot();     // visual comparison, Part 9
```

**Page assertions**: `toHaveURL(/\/cart/)`, `toHaveTitle(/vortex/i)`, `toHaveScreenshot()`.

**API response**: `await expect(response).toBeOK()` (status 200–299).

**Generic**: `toBe` (same value or same object), `toEqual` (deep equality), `toMatchObject` (only the listed properties), `toContain`, `toHaveLength`, `toBeGreaterThan`, `toBeCloseTo(116.97, 2)`, `toBeTruthy`, `toThrow`, and the matchers `expect.any(Number)`, `expect.stringContaining('…')`, `expect.arrayContaining([...])`, `expect.objectContaining({...})`.

**Custom message**: `await expect(badge, 'cart badge after adding the lamp').toHaveText('1')`. The message appears in the report and makes failures readable.

**Negation**: `.not` works on all of them, and web-first `.not` also waits: `await expect(spinner).not.toBeVisible()` waits for the spinner to go away.

## 4.3 Soft assertions, `toPass` and `expect.poll`

- `expect.soft(...)` records a failure but lets the test continue, so one run shows **every** wrong field on a page. The test is still marked failed at the end.
- `await expect(async () => { ... }).toPass({ timeout })` retries a **whole block** until nothing in it throws. Use it when one action and one check must be repeated together (scroll, then count).
- `await expect.poll(() => fetchSomething(), { timeout }).toBe(value)` retries a function that returns a value, such as an API call: "wait until the order status is shipped".

## 4.4 Waits

**Concept.** Playwright already waits in three places: actions wait for the element to be actionable, web-first assertions retry, and `goto` waits for the page `load` event. You add explicit waits only for things those do not cover.

| Wait | Use it for |
|---|---|
| `await expect(locator).toBeVisible()` | the result of an action appears (the most common "wait") |
| `page.waitForResponse(predicate)` | a specific API call finished; you also want its data |
| `page.waitForRequest(predicate)` | a call was sent (e.g. analytics), check its body |
| `page.waitForURL(/\/checkout\/review/)` | a navigation you did not start with `goto` |
| `page.waitForLoadState('networkidle')` | rarely: no requests for 500 ms. Discouraged; fragile on pages that poll |
| `locator.waitFor({ state: 'detached' })` | wait without asserting (for example in a helper) |
| `page.waitForEvent('download' / 'popup' / 'dialog')` | browser events |
| `page.waitForFunction(() => window.appReady)` | a condition inside the page |
| `page.waitForTimeout(ms)` | **never in a real test.** It is a fixed sleep: too short on a slow CI machine, too long everywhere else |

**Timeouts** (and where to change them)

| Timeout | Default | Change |
|---|---|---|
| Whole test | 30 s | `timeout` in config, `test.setTimeout(60_000)`, `test.slow()` (×3) |
| Each `expect` | 5 s | `expect: { timeout }` in config, or `{ timeout }` on one assertion |
| Each action (`click`, `fill`) | none (limited by the test timeout) | `use: { actionTimeout }` |
| Navigation (`goto`) | none (limited by the test timeout) | `use: { navigationTimeout }` |
| Global run | none | `globalTimeout` (useful on CI) |

## 4.5 Code

**`vortex-practice/tests/lab/waits.spec.ts`**

```ts
// Part 4: assertions, auto-waiting and synchronisation. No waitForTimeout anywhere.
import { test, expect } from '../../fixtures/testFixtures';

test('auto-waiting for slow content, a delayed button and a temporary message', async ({ page }) => {
  await page.goto('/lab');
  const c = page.getByTestId('lab-waits');
  await c.getByRole('button', { name: 'Load data (1–3 s)' }).click();
  await expect(c.getByTestId('wait-result')).toHaveText('Data loaded ✓', { timeout: 5_000 });

  const delayed = c.getByTestId('delayed-button');
  await expect(delayed).toBeEnabled({ timeout: 7_000 });
  await delayed.click();
  await expect(c.getByTestId('delayed-result')).toHaveText('Clicked after waiting ✓');

  await c.getByRole('button', { name: 'Show temporary message' }).click();
  await expect(c.getByTestId('temp-message')).toBeVisible();
  await expect(c.getByTestId('temp-message')).toBeHidden({ timeout: 5_000 });

  await c.getByRole('button', { name: 'Start upload' }).click();
  await expect(c.getByRole('progressbar', { name: 'Upload progress' })).toHaveAttribute('aria-valuenow', '100', { timeout: 10_000 });
});

test('waitForResponse: wait for the exact API call a click triggers', async ({ page }) => {
  await page.goto('/shop');
  const responsePromise = page.waitForResponse(r => r.url().includes('/api/products') && r.url().includes('q=lamp'));
  await page.getByTestId('search').fill('lamp');
  await page.getByTestId('search').press('Enter');
  const response = await responsePromise;
  expect(response.status()).toBe(200);
  const body = await response.json();
  await expect(page.getByTestId('product-card')).toHaveCount(body.items.length);
});

test('soft assertions report every mismatch, not only the first', async ({ page }) => {
  await page.goto('/product/8');
  await expect.soft(page.getByTestId('product-title')).toHaveText('LED Desk Lamp');
  await expect.soft(page.getByTestId('product-sku')).toContainText('SL-HOM-008');
  await expect.soft(page.getByTestId('returns-summary')).toContainText('30 days');
});

test('toPass retries a whole block until it passes', async ({ page }) => {
  await page.goto('/lab');
  const list = page.getByTestId('infinite-list');
  const items = list.getByTestId('infinite-item');
  await list.scrollIntoViewIfNeeded();
  await expect(async () => {
    await items.last().scrollIntoViewIfNeeded();
    await expect(items).toHaveCount(100, { timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
});
```
**Line by line.**

- `toHaveText('Data loaded ✓', { timeout: 5_000 })`: the lab button loads data in 1–3 s at random, so we give that one assertion more time instead of sleeping.
- `toBeEnabled({ timeout: 7_000 })` before `click()`: the click would also wait, but the assertion makes the intent clear and gives a better error message.
- `toBeVisible()` then `toBeHidden()`: checks a toast that appears and then disappears. Both retry.
- `toHaveAttribute('aria-valuenow', '100', { timeout: 10_000 })`: waits for a progress bar to reach 100 by reading its accessibility attribute, not by guessing the time.
- `const responsePromise = page.waitForResponse(...)` **before** pressing Enter, then `await responsePromise` after. If you start waiting after the action, a fast response may already be gone and the wait times out.
- `toHaveCount(body.items.length)`: the UI shows exactly what the API returned. That is a UI-vs-API consistency check in one line.
- `expect.soft(...)` ×3: if the SKU and the returns text are both wrong, the report lists both.
- `toPass({ timeout: 15_000 })`: the infinite list loads 20 items per scroll. Each try scrolls to the last item and checks for 100 with a short inner timeout; `toPass` repeats until it works.

## 4.6 Real QA example: why tests are flaky

A test passes 9 times out of 10. Typical causes, and the fix:

| Cause | Fix |
|---|---|
| Reading a value with `innerText()` too early | assert on the locator with `toHaveText` |
| `waitForTimeout(2000)` | wait for the real condition (element, response, URL) |
| Missing `await` | lint rule `no-floating-promises` |
| Waiting for a response after starting the action | start `waitForResponse` before the action |
| Tests share data (same user, same cart) | a unique user per test (our `shopperApi` fixture) |
| Animations | `toBeVisible` waits for stable; or disable animations in the test environment |
| Order of results not fixed | sort before comparing, or assert with `toContain` |
| Third-party scripts or slow environments | mock them with `page.route` (Part 5) |

Use `npx playwright test --repeat-each=20 -g "name"` to prove a fix, and the trace (Part 9) to see what the page looked like at each step.

## 4.7 Practical task

1. Extend the `lab-waits` test without `waitForTimeout`: check that the spinner (`wait-spinner`) is visible while data loads and gone afterwards, and that `progress-text` ends at 100%.
2. Sign in as `slow_user` (3-second delay) and assert the user menu appears. Then make that assertion use a 2-second timeout (`{ timeout: 2_000 }` on the assertion, or `const quickExpect = expect.configure({ timeout: 2_000 })`) and watch it fail. Read the error message: it shows what the locator found while it waited.
3. Use `expect.poll` with `request.get('/api/products/8')` to wait until a value you change through the seller API shows up.
4. Make a product page test that checks title, price, SKU, brand and stock with `expect.soft`. Break two expected values on purpose and confirm the report lists both.
5. Take one of your tests, run it with `--repeat-each=30` and `--workers=4`, and fix anything flaky.

## 4.8 More explanation: how retrying works

**Actionability checks per action**

| Action | Attached | Visible | Stable | Enabled | Receives events | Editable |
|---|---|---|---|---|---|---|
| `click`, `dblclick`, `hover`, `tap`, `dragTo` | ✓ | ✓ | ✓ | ✓ (not hover) | ✓ | |
| `check`, `uncheck`, `setChecked` | ✓ | ✓ | ✓ | ✓ | ✓ | |
| `fill`, `clear` | ✓ | ✓ | | ✓ | | ✓ |
| `selectOption` | ✓ | ✓ | | ✓ | | |
| `press`, `pressSequentially` | ✓ | | | | | |
| `setInputFiles` | ✓ | | | | | |
| `scrollIntoViewIfNeeded`, `screenshot` | ✓ | ✓ | ✓ | | | |

`force: true` skips the checks except "attached". It hides real problems (a button covered by an overlay is a bug for users too), so use it only for a known, documented reason.

**How a web-first assertion retries.** `await expect(locator).toHaveText('1 result')` runs the check, and if it fails, runs it again after short, growing intervals (about 100, 250, 500 and then 1000 ms) until it passes or `expect.timeout` (5 s) is reached. On failure it reports the last value it saw, for example `Expected: "1 result"  Received: "Searching…"`. That message usually tells you the page was not ready yet or the expected text is wrong.

**How the timeouts relate**

```text
test timeout (30 s) ─────────────────────────────────────────────────────────────
  ├─ fixture setup (counts against the test timeout)
  ├─ await page.goto()           ← navigationTimeout, if set
  ├─ await locator.click()       ← actionTimeout, if set; otherwise until the test timeout
  ├─ await expect(x).toBeVisible()  ← expect.timeout (5 s)
  └─ fixture teardown (has its own timeout window)
```

Raising the test timeout does not make a 5-second assertion wait longer, and the other way round. Give a single slow step its own timeout, as the waits example does.

**Assertions inside loops.** Check a list in one assertion when you can: `await expect(cards.getByTestId('product-name')).toHaveText([/lamp/i, /lamp/i])` retries the whole list. A loop of `expect(await x.innerText())…` reads each value once and can catch the page mid-update.

**Custom matchers.** When a team repeats the same check, add it to `expect`:

```ts
// then: await expect(page).toShowCartCount(2)
expect.extend({
  async toShowCartCount(page: Page, count: number) {
    const badge = page.getByTestId('cart-badge');
    try { await expect(badge).toHaveText(String(count)); return { pass: true, message: () => '' }; }
    catch {
      const actual = await badge.textContent();
      return { pass: false, message: () => `cart badge is "${actual}", expected ${count}` };
    }
  }
});
```

## Interview questions

<details><summary>What is a web-first assertion?</summary>

An assertion on a `Locator` or `Page` that retries until it passes or times out, such as `await expect(locator).toHaveText('…')`. It removes the need for manual waits before checks. Generic assertions like `expect(value).toBe(x)` check once.
</details>

<details><summary>Why should you avoid <code>waitForTimeout</code>?</summary>

It always waits the full time. On a fast run that is wasted time; on a slow CI machine it may not be enough, so the test fails at random. Wait for the actual condition instead: an element state, a URL, a response or an event.
</details>

<details><summary>What is the difference between <code>toHaveText</code> and <code>toContainText</code>?</summary>

`toHaveText` matches the whole text (whitespace is normalised; a regex can match part of it). `toContainText` passes if the expected string is a substring. Given a list of elements and an array, `toHaveText` expects exactly those texts in that order, while `toContainText` expects each element to contain the corresponding string.
</details>

<details><summary>What is a soft assertion and when would you use it?</summary>

`expect.soft` records the failure and continues the test, which still fails at the end. It is useful when checking many independent fields on one page (a product page, an order summary), so one run reports every mismatch. Do not use it where later steps depend on the check passing.
</details>

<details><summary>When do you use <code>toPass</code> versus <code>expect.poll</code>?</summary>

`expect.poll(fn)` retries a function that returns a value and asserts on that value: "poll the API until status is shipped". `expect(async () => {...}).toPass()` retries a block that contains actions and assertions, and passes when the block does not throw: "scroll and count until 100".
</details>

<details><summary>How do you wait for an API call triggered by a click?</summary>

Start waiting first, then act, then await: `const res = page.waitForResponse(r => r.url().includes('/api/checkout') && r.request().method() === 'POST'); await placeOrder.click(); const body = await (await res).json();`. Starting the wait after the click is a race condition.
</details>

<details><summary>What timeouts exist in Playwright?</summary>

Test timeout (30 s by default), expect timeout (5 s), action and navigation timeouts (unset by default, so limited by the test timeout), and `globalTimeout` for the whole run. Each can be set in the config, per project, per file, or per call.
</details>

<details><summary>Is <code>networkidle</code> a good way to wait for a page?</summary>

Usually not. It waits until there are no network requests for 500 ms, which never happens on pages that poll or stream, and happens too early on pages that render after a timer. Waiting for a visible element or a specific response says exactly what you need. Playwright's own docs discourage `networkidle` for testing.
</details>

<details><summary>A test is flaky. How do you investigate?</summary>

Reproduce it (`--repeat-each`, more workers, CI-like slowness with `--workers=1` or CPU throttling). Open the trace for a failed run and compare the DOM and network at the failing step with a passing run. Typical root causes: reading values early, shared data between tests, a race between action and wait, animations, test order dependence. Fix the cause; do not just add retries or sleeps. Track flaky tests in the report and quarantine them only with a ticket.
</details>

<details><summary>Does <code>expect(locator).not.toBeVisible()</code> wait?</summary>

Yes. Web-first negations retry until the condition holds, so it waits until the element is hidden or detached, up to the timeout. It passes at once if the element was never there; to prove something appeared and then disappeared, assert `toBeVisible()` first.
</details>

## Assessment

- [ ] I can say which assertions retry and which do not.
- [ ] My tests contain no `waitForTimeout` and no `innerText()` followed by `toBe`.
- [ ] I can use `waitForResponse` correctly (wait first, act, then await).
- [ ] I used `expect.soft`, `toPass` and `expect.poll` once each.
- [ ] I can list five causes of flaky tests and the fix for each.
