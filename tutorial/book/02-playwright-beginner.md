<!-- Generated from tutorial/src/02-playwright-beginner.md by build-book.ts. Edit the source, not this file. -->

# Part 2 — Playwright for beginners

## 2.1 What Playwright is

**Concept.** Playwright is a library from Microsoft that drives real browsers (Chromium, Firefox and WebKit, the engine behind Safari) through their own debugging protocols. **Playwright Test** (`@playwright/test`) is the test runner built around it: it finds tests, runs them in parallel, gives each test a clean browser, retries, takes screenshots and traces, and writes reports.

**Why testers like it**

- **Auto-waiting.** Before a click, Playwright waits until the element is attached, visible, stable, enabled and not covered. Most "sleep" calls you would write in Selenium are not needed.
- **Web-first assertions.** `await expect(locator).toHaveText('…')` retries until the text matches or the timeout ends.
- **Isolation.** Each test gets a new **browser context**: a fresh profile with no cookies or storage. It starts in milliseconds.
- **One API for UI and API testing** (`page` and `request`), network mocking, multiple tabs, iframes, downloads and mobile emulation.
- **Tooling.** Codegen, the inspector, UI mode, and traces you can replay step by step.

**Playwright vs Selenium vs Cypress (interview favourite)**

| | Playwright | Selenium WebDriver | Cypress |
|---|---|---|---|
| How it talks to the browser | Browser debugging protocols, one connection | W3C WebDriver over HTTP, a request per command | Runs inside the browser, next to your app |
| Waiting | Built-in auto-wait and retrying assertions | Manual explicit waits | Built-in retries |
| Browsers | Chromium, Firefox, WebKit | All major, including real Safari and old ones | Chromium-family, Firefox; WebKit experimental |
| Tabs, popups, iframes | Full support | Supported, needs window switching | Limited (one tab) |
| Languages | TS/JS, Python, Java, .NET | Almost any | JS/TS only |
| Parallel runs | Built in (workers, shards) | Through Grid or a test framework | Paid dashboard or plugins |

## 2.2 Install and project structure

**Syntax.**

```bash
npm init playwright@latest          # new project: asks a few questions, creates everything
npx playwright install chromium     # download browsers (or: firefox webkit)
npx playwright install --with-deps  # also install Linux system libraries (CI)
```

The generated project has `playwright.config.ts`, a `tests/` folder and an example spec. Our practice project is already set up; this is its config:

**`vortex-practice/playwright.config.ts`**

```ts
import { defineConfig, devices } from '@playwright/test';
import { env } from './config/environment';

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  globalSetup: './fixtures/global-setup.ts',
  use: {
    baseURL: env.baseURL,
    testIdAttribute: 'data-testid',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },
  projects: [
    { name: 'api', testDir: './tests/api' },
    { name: 'db', testDir: './tests/db' },
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, testIgnore: [/api\//, /db\//, /-mobile\.spec/] },
    // Part 9: run with --project=firefox / --project=webkit after `npx playwright install firefox webkit`
    { name: 'firefox', use: { ...devices['Desktop Firefox'] }, testIgnore: [/api\//, /db\//, /-mobile\.spec/], grep: /@cross-browser/ },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, testIgnore: [/api\//, /db\//, /-mobile\.spec/], grep: /@cross-browser/ },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: /-mobile\.spec\.ts/ }
  ]
});
```
**Line by line.**

- `testDir: './tests'`: where to look for `*.spec.ts` files.
- `timeout: 30_000`: one test may take 30 s. `expect: { timeout: 5_000 }`: each retrying assertion waits up to 5 s.
- `fullyParallel: true`: tests in the same file may run in parallel too, not only separate files.
- `forbidOnly: !!process.env.CI`: on CI, a forgotten `test.only` fails the run instead of silently skipping everything else.
- `retries: process.env.CI ? 2 : 0`: retry failing tests on CI only. A test that passes on retry is reported as **flaky**.
- `reporter`: `list` prints to the terminal, `html` writes `playwright-report/`.
- `globalSetup`: a function that runs once before all tests (Part 6 uses it to sign in once).
- `use`: settings every test gets. `baseURL` lets you write `page.goto('/shop')`. `testIdAttribute` tells `getByTestId` which attribute to read. `trace`, `screenshot` and `video` keep evidence only when a test fails.
- `projects`: the same tests with different settings: browsers, a mobile device, or a different folder. `--project=api` runs one project.

## 2.3 Your first tests

**Syntax.**

```ts
import { test, expect } from '@playwright/test';

test('title of the test', async ({ page }) => {   // { page } is a fixture: a new tab for this test
  await page.goto('/shop');
  await expect(page).toHaveTitle(/vortex/i);
});
```

**Code.**

**`vortex-practice/tests/ui/first.spec.ts`**

```ts
// Part 2: your first tests. Only @playwright/test, no page objects yet.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('shoplab.cookies', 'accepted'));
});

test('the shop opens and shows products @smoke', async ({ page }) => {
  await page.goto('/shop');
  await expect(page).toHaveTitle(/vortex/i);
  await expect(page.getByTestId('product-card').first()).toBeVisible();
});

test.describe('header', () => {
  test('has a cart link with a count of 0 for a new visitor', async ({ page }) => {
    await page.goto('/shop');
    await expect(page.getByTestId('cart-badge')).toHaveText('0');
  });

  test('sign-in link opens the login page', async ({ page }) => {
    await page.goto('/shop');
    await page.getByTestId('nav-login').click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('heading', { name: /sign in/i })).toBeVisible();
  });
});

test('a product page shows its title and price', async ({ page }) => {
  await page.goto('/product/8');
  await expect(page.getByTestId('product-title')).toHaveText('LED Desk Lamp');
  await expect(page.getByTestId('product-detail').getByTestId('product-price')).toContainText('$');
});

test.skip('skipped: shows how test.skip looks in the report', async () => {});
test.fixme('fixme: wishlist sharing is not built yet', async () => {});
```
**Line by line.**

- `test.beforeEach(...)`: runs before every test in the file. Here it sets `shoplab.cookies` in `localStorage` before any page script runs (`addInitScript`), so the cookie banner never appears and never covers a button.
- `async ({ page }) => { ... }`: Playwright passes **fixtures** into the test by name. `page` is a fresh tab in a fresh context.
- `page.goto('/shop')`: joined with `baseURL`. It waits for the `load` event by default.
- `expect(page).toHaveTitle(/vortex/i)`: a regular expression with `i` (ignore case), because the real title is "Shop · VORTEX". Our first version used `/Vortex/` and failed. Use exact text when the exact text matters, and a pattern when only part of it does.
- `page.getByTestId('product-card').first()`: there are many cards, so pick the first. Without `.first()`, `toBeVisible()` fails in **strict mode**: a locator used for an action or a single-element assertion must match exactly one element.
- `test.describe('header', ...)`: groups tests. The group name appears in the report and you can put hooks inside it.
- `test.skip(...)` and `test.fixme(...)`: the test is not run. `fixme` means "known broken, fix later". Both show up in the report, so they are not forgotten.
- `@smoke` in the title is a **tag**: `npx playwright test --grep @smoke` runs only tagged tests. Newer versions also accept `test('…', { tag: '@smoke' }, async …)`.

**Run it.**

```bash
npx playwright test tests/ui/first.spec.ts            # headless, all projects that match
npx playwright test tests/ui/first.spec.ts --headed   # watch the browser
npx playwright test first --project=chromium          # a file name filter works too
npx playwright show-report
```

## 2.4 Hooks

| Hook | Runs | Typical use |
|---|---|---|
| `test.beforeAll` | once per worker, before the tests in the file or group | expensive shared setup (create a seller product once) |
| `test.beforeEach` | before every test | open the page under test, sign in |
| `test.afterEach` | after every test, even after failures | attach logs, clean up data created by the test |
| `test.afterAll` | once per worker, at the end | delete shared data, close connections |

In Playwright, **fixtures** (Part 6) usually replace hooks: a fixture does setup, gives the test a value, and does teardown, all in one place. Use hooks for small things that belong to one file.

**Watch out:** `beforeAll` runs once **per worker process**, not once per run. With 4 workers it can run 4 times. Use global setup for "once per run".

## 2.5 Codegen, the inspector and UI mode

```bash
npx playwright codegen http://localhost:3000/shop   # click around; code appears in a window
npx playwright test --debug                         # step through with the inspector
npx playwright test --ui                            # watch mode, time travel, locator picker
```

Codegen is excellent for **finding locators** and for a first draft. It is not a framework: it records every click with no page objects, no assertions about business rules and no test data. Rewrite what it gives you.

In the inspector, press "Pick locator" and hover over an element: it shows the locator Playwright would use (usually a role, a label or a test ID). Copy it into your page object.

## 2.6 Real QA example

On a real project, the first week of automation is usually a **smoke suite**: 5–15 tests that prove the main paths work (the shop loads, search works, sign-in works, a product can be added to the cart, checkout succeeds). They run on every deploy in a few minutes. Our `@smoke` tag marks that suite: `npm run test:smoke`.

## 2.7 Practical task

1. Write `tests/ui/my-first.spec.ts` with three tests:
   - `/shop` shows at least 12 product cards (`toHaveCount` cannot do "at least": use `expect(await cards.count()).toBeGreaterThanOrEqual(12)`).
   - `/product/8` shows the price `$38.99` (inside `product-detail`).
   - Clicking the cart icon opens `/cart` and shows the empty-cart message (`cart-empty`).
2. Add `beforeEach` that opens `/shop`.
3. Tag the first one `@smoke` and run only it.
4. Run the file with `--headed`, then with `--ui`, and step through one test in time-travel.
5. Use codegen on `/login` to find the locators for the username and password fields, and compare them with `pages/LoginPage.ts`.

## Interview questions

<details><summary>What is the difference between Playwright and Playwright Test?</summary>

Playwright (the `playwright` package) is the automation library: launch browsers, open pages, click. Playwright Test (`@playwright/test`) is the test runner built on it: test discovery, fixtures, parallel workers, retries, `expect` with auto-retrying assertions, projects, reporters and traces. You can use the library alone for scripts (scraping, the MCP server in Part 12), but for tests you use the runner.
</details>

<details><summary>What is a browser context and why does Playwright create one per test?</summary>

A context is an isolated browser profile inside one running browser: its own cookies, `localStorage`, cache and permissions. Creating one takes milliseconds, unlike starting a browser. A new context per test means no test can leak sign-in state or cart data into another, so tests can run in any order and in parallel.
</details>

<details><summary>What does auto-waiting check before a click?</summary>

That the element is attached to the DOM, visible, stable (not animating), enabled, and receives events (nothing covers it). For `fill`, also that it is editable. Playwright retries these checks until the action timeout. If something covers the button, such as a cookie banner, the error message names the element that "intercepts pointer events".
</details>

<details><summary>What is strict mode in Playwright locators?</summary>

An action, or an assertion that expects one element (such as `toHaveText` with a single string), fails if the locator matches more than one element. This stops you from clicking the wrong one of several "Add to cart" buttons. Fix it by making the locator more specific (`filter`, chaining inside a parent) or by choosing explicitly with `first()`, `last()` or `nth()`, only when any match is acceptable.
</details>

<details><summary>Where do you set <code>baseURL</code>, and why use it?</summary>

In `playwright.config.ts` under `use`, or per project. Tests then use relative paths (`page.goto('/shop')`, `request.get('/api/products')`), and the same tests run against local, staging and production by changing one environment variable. Our `config/environment.ts` picks it from `TEST_ENV`.
</details>

<details><summary>What are projects in the Playwright config?</summary>

Named groups of settings that run the same (or filtered) tests differently: one per browser, a mobile device, an API-only project, a setup project that others depend on. You run one with `--project=name`. Each has its own `use`, `testDir`, `testMatch`/`testIgnore` and `grep`.
</details>

<details><summary>How do you run a single test, a single file, or tests with a tag?</summary>

A file: `npx playwright test tests/ui/login.spec.ts`. A line: `…login.spec.ts:9`. A title match: `-g "declined"`. A tag: `--grep @smoke`, and `--grep-invert @slow` to exclude. In code, `test.only` runs only that test (never commit it; `forbidOnly` blocks it on CI).
</details>

<details><summary>Is codegen enough to build a test suite?</summary>

No. It is a recorder: it gives good locators and a rough flow, but no structure (page objects, fixtures), no test data strategy, few meaningful assertions, and lots of duplication. Use it to explore and find locators, then write proper tests.
</details>

<details><summary>What is the difference between <code>beforeAll</code> and global setup?</summary>

`beforeAll` runs once per worker for a file or `describe` group, so with several workers it runs several times. Global setup (or a "setup" project with `dependencies`) runs once per whole test run, before any worker starts. Use global setup for signing in once and saving the storage state, or for seeding a database.
</details>

<details><summary>Why are there three browsers and what is WebKit?</summary>

Chromium covers Chrome and Edge, Firefox is Gecko, and WebKit is the engine behind Safari. Playwright ships patched builds of each so behaviour is the same on every OS. Testing WebKit on Linux CI is the cheapest way to catch Safari-only bugs, though it is not identical to Safari on a Mac or iPhone.
</details>

## Assessment

- [ ] I can explain auto-waiting, contexts and strict mode in my own words.
- [ ] I can read every line of `playwright.config.ts` and say what it changes.
- [ ] I wrote and ran three tests in a new spec file, headed and in UI mode.
- [ ] I can run one file, one test, and one tag from the command line.
- [ ] I used codegen and the inspector to find a locator.
- [ ] I can compare Playwright with Selenium and Cypress in two minutes.
