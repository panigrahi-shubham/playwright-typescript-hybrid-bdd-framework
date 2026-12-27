<!-- Generated from tutorial/src/06-framework-design.md by build-book.ts. Edit the source, not this file. -->

# Part 6 — Framework design

A test suite of 20 tests can live in a few files. A suite of 500 needs structure, or every UI change breaks fifty tests and nobody knows which data each test uses. This part turns the practice project into a framework.

## 6.1 The folder structure

```text
vortex-practice/
├── tests/          only tests: what is checked, in business language
├── pages/          page objects: how to find and use things on each page
├── fixtures/       how tests get what they need (pages, signed-in users, API clients) and clean up
├── utils/          API client, test data builders, logger, schemas
├── test-data/      static data (users, login cases) as JSON
├── config/         environments and settings
└── playwright.config.ts
```

The rule behind it: **a test says what, a page object says how, a fixture says with what.** If a test contains a CSS selector, a URL other than a deep link, or a `new LoginPage(page)`, something belongs one level down.

## 6.2 Page Object Model (POM)

**Concept.** A page object is a class that represents one page (or one component, such as the header). It holds the page's locators and offers methods for what a user does there (`login`, `searchFor`, `increase`). Tests call methods instead of repeating locators.

**Good page objects**

- Expose **locators and actions**, not assertions about business rules. A small "expect" helper that waits for the page's own state (`expectSignedInAs`) is fine; what the test checks stays in the test.
- Return useful things: `open()` returns `this` so you can chain; a method that navigates can return the next page object.
- Share common parts through a **base class** or **component objects** (header, cart badge, toasts).
- Never hide waits that the test needs to know about, and never swallow errors.

**`vortex-practice/pages/BasePage.ts`**

```ts
import { expect, type Locator, type Page } from '@playwright/test';

/** Part 6: what every page of the site has in common (header, user menu, toasts). */
export abstract class BasePage {
  /** The route this page object opens, e.g. '/shop'. */
  protected abstract readonly path: string;

  readonly cartBadge: Locator;
  readonly userMenu: Locator;
  readonly toasts: Locator;

  constructor(protected readonly page: Page) {
    this.cartBadge = page.getByTestId('cart-badge');
    this.userMenu = page.getByTestId('user-menu');
    this.toasts = page.getByTestId('toasts');
  }

  async open(query = ''): Promise<this> {
    await this.page.goto(this.path + query);
    return this;
  }

  async expectCartCount(count: number): Promise<void> {
    await expect(this.cartBadge).toHaveText(String(count));
  }

  async logout(): Promise<void> {
    const logout = this.page.getByTestId('logout');
    // The menu may already be open (e.g. after checking who is signed in): only open it if needed.
    if (!(await logout.isVisible())) await this.userMenu.click();
    await logout.click();
    await expect(this.page.getByTestId('nav-login')).toBeVisible();
  }
}
```
**Line by line.**

- `export abstract class BasePage`: every page has a header with the cart badge and the user menu, so those live here once.
- `protected abstract readonly path: string`: each subclass must say which URL it opens; `open()` is then written once.
- `constructor(protected readonly page: Page)`: the page is available to subclasses, but tests do not reach through the page object to the raw page.
- `async open(query = ''): Promise<this>`: `this` as a return type means `homePage.open()` returns a `HomePage`, not a `BasePage`.
- `logout()`: opens the menu **only if** the logout button is not already visible. The first version clicked the menu every time and failed when a previous step had left the menu open; clicking it closed the menu again. Page-object methods should work from any reasonable starting state.

`LoginPage`, `HomePage` and `CartPage` are shown in Part 3; `ProductPage` and `SellerPage` are in `pages/` and follow the same pattern.

## 6.3 Fixtures

**Concept.** A fixture is something a test needs, set up before the test and torn down after it. `page`, `context`, `browser`, `request` and `baseURL` are built-in fixtures. You add your own with `test.extend`. Fixtures are:

- **On demand**: only created if a test asks for them by name.
- **Composable**: a fixture can use other fixtures (`shopperPage` uses `shopperApi`).
- **Guaranteed teardown**: the code after `await use(value)` runs even if the test fails.
- **Scoped**: `test` scope (default, new for every test) or `worker` scope (shared by all tests in one worker process: `[async ({}, use) => {...}, { scope: 'worker' }]`).
- **Automatic** if you want: `{ auto: true }` runs for every test, e.g. to collect console errors.

**`vortex-practice/fixtures/testFixtures.ts`**

```ts
import { test as base, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { HomePage } from '../pages/HomePage';
import { ProductPage } from '../pages/ProductPage';
import { CartPage } from '../pages/CartPage';
import { SellerPage } from '../pages/SellerPage';
import { VortexApi } from '../utils/VortexApi';
import { Logger } from '../utils/Logger';
import { TestData } from '../utils/TestData';
import { env } from '../config/environment';

type Fixtures = {
  log: Logger;
  loginPage: LoginPage;
  homePage: HomePage;
  productPage: ProductPage;
  cartPage: CartPage;
  sellerPage: SellerPage;
  /** API client signed in as a brand-new shopper (registered for this test only). */
  shopperApi: VortexApi;
  /** Browser page signed in as that same new shopper. */
  shopperPage: import('@playwright/test').Page;
  /** API client signed in as seller_user. */
  sellerApi: VortexApi;
};

export const test = base.extend<Fixtures>({
  // Hide the cookie banner for every page: it would cover buttons.
  page: async ({ page }, use) => {
    await page.addInitScript(() => localStorage.setItem('shoplab.cookies', 'accepted'));
    await use(page);
  },
  log: async ({}, use, testInfo) => { await use(new Logger(testInfo.title)); },
  loginPage: async ({ page }, use) => { await use(new LoginPage(page)); },
  homePage: async ({ page }, use) => { await use(new HomePage(page)); },
  productPage: async ({ page }, use) => { await use(new ProductPage(page)); },
  cartPage: async ({ page }, use) => { await use(new CartPage(page)); },
  sellerPage: async ({ page }, use) => { await use(new SellerPage(page)); },

  shopperApi: async ({ playwright, baseURL }, use, testInfo) => {
    const ctx = await playwright.request.newContext({ baseURL });
    const api = new VortexApi(ctx);
    const username = TestData.uniqueUsername();
    const password = 'Playwright123';
    await VortexApi.json(await api.post('/register', {
      username, email: `${username}@example.test`, name: 'Tutorial Shopper', password, confirmPassword: password, acceptTerms: true
    }), 201);
    await api.login(username, password);
    testInfo.annotations.push({ type: 'shopper', description: username });
    await use(api);
    await ctx.dispose(); // teardown: runs after the test, even if it failed
  },

  shopperPage: async ({ browser, baseURL, shopperApi }, use) => {
    const me = await VortexApi.json<{ username: string }>(await shopperApi.get('/me'));
    const token = (shopperApi as unknown as { token: string }).token;
    const context = await browser.newContext({ baseURL });
    await context.addInitScript(([t, u]) => {
      localStorage.setItem('shoplab.cookies', 'accepted');
      localStorage.setItem('shoplab.token', t);
      localStorage.setItem('shoplab.user', u);
    }, [token, JSON.stringify(me)]);
    const page = await context.newPage();
    await use(page);
    await context.close();
  },

  sellerApi: async ({ playwright, baseURL }, use) => {
    const ctx = await playwright.request.newContext({ baseURL });
    const api = new VortexApi(ctx);
    await api.login('seller_user', env.password);
    await use(api);
    await ctx.dispose();
  }
});

export { expect };
```
**Line by line.**

- `base.extend<Fixtures>({...})`: a new `test` function that knows our fixtures. Tests import `test` and `expect` from this file instead of `@playwright/test`.
- `page: async ({ page }, use) => {...}`: **overrides** the built-in `page` to add the cookie init script, so no test has to remember it.
- `loginPage: async ({ page }, use) => { await use(new LoginPage(page)); }`: tests just write `async ({ loginPage }) =>`.
- `shopperApi`: registers a **brand-new user for this test only** (unique name from `TestData.uniqueUsername()`), signs in, hands the client to the test, and disposes of the request context afterwards. Fresh data per test is what makes parallel runs safe.
- `testInfo.annotations.push(...)`: the generated username appears in the HTML report, so you can find the user when you investigate a failure.
- `shopperPage`: depends on `shopperApi`, reads `/me`, creates a separate browser context and injects the token with `addInitScript`. The test gets a page that is already signed in as the same user its API client uses.
- `sellerApi`: a seeded seller, for seller-side setup.

## 6.4 Global setup: sign in once

**`vortex-practice/fixtures/global-setup.ts`**

```ts
import { request, type FullConfig } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { env } from '../config/environment';

/**
 * Part 6/Part 5: runs once before all tests. Signs in standard_user through the API and saves
 * a storage state file so UI tests can start signed in without typing the password every time.
 */
export default async function globalSetup(config: FullConfig): Promise<void> {
  const baseURL = config.projects[0].use.baseURL ?? env.baseURL;
  const ctx = await request.newContext({ baseURL });
  const res = await ctx.post('/api/login', { data: { username: 'standard_user', password: env.password } });
  if (!res.ok()) throw new Error(`Global setup could not sign in at ${baseURL}: ${res.status()} ${await res.text()}`);
  const { token, user } = await res.json();
  const origin = new URL(baseURL).origin;
  await mkdir('.auth', { recursive: true });
  await writeFile('.auth/standard-user.json', JSON.stringify({
    cookies: [],
    origins: [{ origin, localStorage: [
      { name: 'shoplab.token', value: token },
      { name: 'shoplab.user', value: JSON.stringify(user) },
      { name: 'shoplab.cookies', value: 'accepted' }
    ] }]
  }, null, 2));
  await ctx.dispose();
}
```
It signs in through the API and writes a storage-state file in Playwright's format: an `origins` list, each with `localStorage` entries. Tests that need `standard_user` signed in say `test.use({ storageState: '.auth/standard-user.json' })`. `.auth/` is in `.gitignore`: tokens never go into Git.

The newer alternative is a **setup project**: a normal test file (`auth.setup.ts`) that signs in and saves state, plus `dependencies: ['setup']` on the other projects. Its advantage is that it appears in the report and the trace viewer like any test.

## 6.5 Configuration and environments

**`vortex-practice/config/environment.ts`**

```ts
import 'dotenv/config';

/** Part 6: one place that knows which site we test and with which credentials. */
export type EnvName = 'local' | 'live';

const ENVIRONMENTS: Record<EnvName, { baseURL: string; testControls: boolean }> = {
  local: { baseURL: 'http://localhost:3000', testControls: true },
  live: { baseURL: 'https://vortex-qa.onrender.com', testControls: false }
};

const name = (process.env.TEST_ENV ?? 'local') as EnvName;
if (!(name in ENVIRONMENTS)) throw new Error(`Unknown TEST_ENV "${name}". Use one of: ${Object.keys(ENVIRONMENTS).join(', ')}`);

export const env = {
  name,
  baseURL: process.env.BASE_URL ?? ENVIRONMENTS[name].baseURL,
  /** /api/test/* and /api/reset only exist on a local (non-production) server. */
  testControls: ENVIRONMENTS[name].testControls,
  password: process.env.VORTEX_PASSWORD ?? 'secret123'
} as const;
```
- One place decides the target: `TEST_ENV=local` (default) or `TEST_ENV=live`; `BASE_URL` overrides both.
- `testControls` says whether the reset and chaos endpoints exist, so tests that need them can `test.skip(!env.testControls, 'needs the local site')`.
- `import 'dotenv/config'` reads a `.env` file. **Secrets go in `.env` (ignored by Git) or CI secrets, never in code.** `.env.example` documents which variables exist.

## 6.6 Test data

**`vortex-practice/utils/TestData.ts`**

```ts
import { randomUUID } from 'node:crypto';
import users from '../test-data/users.json';
import { env } from '../config/environment';

export type UserKey = keyof typeof users;

export const TestData = {
  user(key: UserKey) {
    return { ...users[key], password: env.password };
  },
  /** Unique, short, valid username: 3-20 letters, numbers or underscore. */
  uniqueUsername(prefix = 'pw'): string {
    return `${prefix}_${randomUUID().replace(/-/g, '').slice(0, 10)}`;
  },
  /** A valid SKU for seller products: capitals, digits and dashes. */
  uniqueSku(prefix = 'TUT'): string {
    return `${prefix}-${randomUUID().slice(0, 8).toUpperCase()}`;
  },
  /** A 1x1 transparent PNG, handy for upload tests. */
  tinyPng(): Buffer {
    return Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  }
};
```
Three kinds of test data, and where each belongs:

| Kind | Example | Where |
|---|---|---|
| Static reference data | seeded users, login error cases | `test-data/*.json` |
| Generated unique data | new usernames, SKUs | builders in `utils/TestData.ts` (UUID-based, so parallel tests never collide) |
| Data created through the API | a cart with 3 lamps, a seller product | fixtures or `beforeEach`, deleted afterwards |

Avoid `Math.random()` for unique values (collisions) and `Date.now()` alone (two workers in the same millisecond). Avoid relying on data that someone else may change, such as "the 3rd product in the list".

## 6.7 Logging and reporting

**`vortex-practice/utils/Logger.ts`**

```ts
/** Part 6: a tiny logger. Each line carries a timestamp, a level and the test it came from. */
type Level = 'debug' | 'info' | 'warn' | 'error';
const ORDER: Level[] = ['debug', 'info', 'warn', 'error'];
const minimum = (process.env.LOG_LEVEL as Level) ?? 'info';

export class Logger {
  constructor(private readonly scope: string) {}

  private write(level: Level, message: string, data?: unknown): void {
    if (ORDER.indexOf(level) < ORDER.indexOf(minimum)) return;
    const line = `${new Date().toISOString()} ${level.toUpperCase().padEnd(5)} [${this.scope}] ${message}`;
    console.log(data === undefined ? line : `${line} ${JSON.stringify(data)}`);
  }
  debug(m: string, d?: unknown) { this.write('debug', m, d); }
  info(m: string, d?: unknown) { this.write('info', m, d); }
  warn(m: string, d?: unknown) { this.write('warn', m, d); }
  error(m: string, d?: unknown) { this.write('error', m, d); }
}
```
`log` is a fixture, so each test gets a logger tagged with its title. `LOG_LEVEL=debug npx playwright test` shows more. For anything you want **in the report**, prefer `test.step('Add the lamp to the cart', async () => {...})` (steps appear in the HTML report and the trace) and `testInfo.attach('name', { body, contentType })` (files and text attached to the test).

## 6.8 Real QA example: the reviewable test

Compare the same check written two ways.

```ts
// Without a framework
await page.goto('http://localhost:3000/login');
await page.locator('#username').fill('standard_user');
await page.locator('#password').fill('secret123');
await page.locator('button.btn-primary').click();
await page.waitForTimeout(2000);
expect(await page.locator('.user-name').innerText()).toBe('standard_user');
```

```ts
// With the framework
test('standard user signs in', async ({ loginPage }) => {
  const user = TestData.user('standard');
  await loginPage.open();
  await loginPage.login(user.username, user.password);
  await loginPage.expectSignedInAs(user.username);
});
```

The second one has no URL host, no password in the test, no selectors, no sleep, and reads like the test case in the test-management tool. When the login form changes, you fix `LoginPage` once.

## 6.9 Practical task

1. Add a `CheckoutPage` page object with `fillAddress(address)`, `continueToPayment()`, `pay(card)` and `placeOrder()`, and rewrite `tests/ui/checkout.spec.ts` to use it. Both tests should get much shorter.
2. Create a `Header` component class (search box, cart badge, user menu) and use it from `BasePage` instead of the three locators.
3. Add a worker-scoped fixture `catalog` that loads `/api/products?limit=100` once per worker and gives tests a lookup by name.
4. Add an automatic fixture that fails any UI test that logs a console error (move the logic from `browser.spec.ts`).
5. Add a `setup` project that signs in through the UI and saves storage state, and make `chromium` depend on it. Compare with the global-setup approach.
6. Wrap the steps of the cart test in `test.step(...)` and look at the HTML report.

## 6.10 More explanation: fixture lifecycle, options and steps

**The order of fixture setup and teardown** for `test('…', async ({ shopperPage }) => …)`:

```text
setup:    playwright, browser (worker) → baseURL → shopperApi (register + login) → shopperPage (context + page)
test body runs
teardown: shopperPage (context.close) → shopperApi (ctx.dispose)        ← reverse order, always
```

A fixture runs only if a test (or another fixture it needs) asks for it. Tests that never mention `shopperPage` never register a user.

**Option fixtures** make tests configurable from the config or `test.use`:

```ts
type Options = { shopperLocale: string };
export const test = base.extend<Options & Fixtures>({
  shopperLocale: ['en-US', { option: true }],             // default value, overridable
  page: async ({ page, shopperLocale }, use) => { /* use shopperLocale */ await use(page); }
});
// playwright.config.ts → projects: [{ name: 'india', use: { shopperLocale: 'en-IN' } }]
// or in a file: test.use({ shopperLocale: 'de-DE' });
```

**Automatic fixtures** (`{ auto: true }`) run for every test even if nobody asks: a good place for a console-error collector or for attaching logs on failure:

```ts
failOnConsoleErrors: [async ({ page }, use) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await use();
  expect(errors, 'uncaught errors on the page').toEqual([]);
}, { auto: true }],
```

**Steps and attachments make reports readable**

```ts
await test.step('Fill the shipping address', async () => { … });            // a named block in report and trace
await test.step('Pay', async () => { … }, { box: true });                     // errors point at the step call
await testInfo.attach('cart.json', { body: JSON.stringify(cart, null, 2), contentType: 'application/json' });
```

A page-object method can wrap itself in a step so every test that uses it reports at the business level ("Login as standard_user") instead of listing every fill and click.

**Naming conventions**

| Thing | Convention | Example |
|---|---|---|
| spec files | `feature.spec.ts`, `feature.api.spec.ts` | `checkout.spec.ts` |
| page objects | `PascalCase` + `Page` | `CheckoutPage` |
| components | `PascalCase` | `Header`, `ProductCard` |
| fixtures | `camelCase` nouns | `shopperPage`, `sellerApi` |
| test titles | behaviour, in business language | "a declined card shows a payment error and places no order" |
| tags | `@smoke`, `@regression`, `@cross-browser`, `@slow` | |

**Framework anti-patterns**

- A "God page object" with 80 methods for the whole site: split by page and component.
- Page objects that return raw `ElementHandle`s or CSS strings.
- Helper methods that swallow errors (`try { … } catch {}`) to "make tests stable".
- Tests that depend on each other's data or order.
- Hard-coded environment URLs or credentials in tests.
- Abstracting too early: write two or three similar tests first, then extract what is really shared.

## Interview questions

<details><summary>What is the Page Object Model and what problem does it solve?</summary>

A design pattern where each page or component is a class that holds its locators and user actions. Tests call those methods. It removes duplication, so a UI change is fixed in one place, and it makes tests read as user behaviour. It also separates what is tested from how the page is driven.
</details>

<details><summary>Should page objects contain assertions?</summary>

Mostly no. Business checks belong in the test, so the reader sees what is verified. Small helpers that wait for the page's own state, or express a reusable check such as `expectCartCount(n)`, are acceptable and common. Avoid page objects that hide many checks, so a failure points to a method name rather than a requirement.
</details>

<details><summary>What is a Playwright fixture and how is it different from <code>beforeEach</code>?</summary>

A fixture is a named dependency with setup and teardown in one function, created only for tests that ask for it, composable with other fixtures, and torn down reliably even on failure. `beforeEach` runs for every test in its scope whether needed or not and shares state through outer variables. Fixtures scale better and keep tests independent.
</details>

<details><summary>What is the difference between test-scoped and worker-scoped fixtures?</summary>

Test-scoped (default) fixtures are created for each test and torn down after it. Worker-scoped fixtures are created once per worker process and shared by all tests that worker runs, which suits expensive, read-only things (a database connection, a seeded catalogue, a signed-in API client for read-only calls). Do not share mutable state through worker fixtures.
</details>

<details><summary>How do you manage different environments?</summary>

One config module reads an environment variable (`TEST_ENV`) and returns the base URL and environment-specific settings. Secrets come from `.env` locally and CI secrets in pipelines, never from code. Tests use relative URLs, and tests that need environment-only features skip themselves with a clear reason.
</details>

<details><summary>How do you make tests independent so they can run in parallel?</summary>

Each test creates its own data (a unique user, its own cart, its own product) through fixtures or the API, never relies on another test's results or on execution order, and cleans up after itself. Shared accounts are used only for read-only checks. Unique values come from UUIDs, not timestamps.
</details>

<details><summary>Where do you keep test data, and how do you avoid hard-coding it?</summary>

Static reference data in JSON or TypeScript files (users, error messages, data-driven cases), generated unique data in builder functions, and per-test data created through the API in fixtures. Credentials come from environment variables. Tests read data through typed helpers like `TestData.user('standard')`.
</details>

<details><summary>What design principles apply to a test framework?</summary>

DRY (one place per locator and flow), single responsibility (tests check, pages drive, fixtures provide), KISS (no clever abstractions nobody else can follow), readable test names in business language, fast feedback (API setup over UI setup), and deterministic data. Also: the framework itself needs code review and occasional refactoring, like product code.
</details>

<details><summary>What is the difference between global setup and a setup project?</summary>

Global setup is a function referenced in the config that runs once before all projects; it is outside the test runner, so it gets no trace, report entry or fixtures. A setup project is a normal test file in its own project that other projects list in `dependencies`; it uses fixtures, appears in reports and traces, and can be retried. Playwright now recommends setup projects.
</details>

<details><summary>How would you design a framework for a team of ten testers?</summary>

A clear folder structure and naming conventions; page objects and fixtures as the only way into pages and data; typed API helpers for setup; environment config through variables; lint rules (no floating promises, no `waitForTimeout`, no `test.only`); tags for suites (smoke, regression); CI that runs on every pull request with traces on failure; a short contributing guide; and code review for tests. Optionally a BDD layer (Gherkin) if business people write or read scenarios.
</details>

## Assessment

- [ ] I can explain why tests contain no selectors in a POM framework.
- [ ] I wrote `CheckoutPage` and a `Header` component.
- [ ] I wrote a fixture with setup and teardown, and one with worker scope.
- [ ] I understand how `shopperPage` gets a signed-in browser without the UI.
- [ ] I can switch the whole suite between local and live with one variable.
- [ ] I can describe our framework in an interview in three minutes.
