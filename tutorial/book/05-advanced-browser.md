<!-- Generated from tutorial/src/05-advanced-browser.md by build-book.ts. Edit the source, not this file. -->

# Part 5 — Advanced browser automation

## 5.1 Browser, context, page

**Concept.**

```text
Browser (one process, e.g. Chromium)
 └── BrowserContext (a fresh profile: cookies, localStorage, permissions, geolocation, viewport)
      └── Page (a tab)
           └── Frame (the main frame and any iframes)
```

The `page` fixture gives each test a new context with one page. You create more contexts yourself when a test needs **two users at once** (a seller and a shopper, a support agent and a customer), and more pages when it needs **two tabs** of the same user.

## 5.2 Storage, cookies and sign-in state

- `context.cookies()`, `context.addCookies([...])`, `context.clearCookies()`.
- `page.evaluate(() => localStorage.getItem('shoplab.theme'))` runs code in the page and returns the result.
- `page.addInitScript(fn)` / `context.addInitScript(fn)` runs code **before** the page's own scripts on every navigation. We use it to hide the cookie banner and to inject a sign-in token.
- `context.storageState({ path })` saves cookies and `localStorage` to a file; `browser.newContext({ storageState: path })` or `test.use({ storageState: path })` starts already signed in.

Vortex keeps the token in `localStorage` (`shoplab.token`), not in a cookie. Our global setup signs in through the API and writes the storage-state file directly (shown in Part 6).

## 5.3 Network control

```ts
await page.route('**/api/products?*', route => route.fulfill({ json: {...} }));   // mock
await page.route('**/api/products?*', async route => {                            // modify
  const response = await route.fetch(); const json = await response.json();
  json.items[0].name = 'Patched'; await route.fulfill({ response, json });
});
await page.route(/\.(png|jpg)$/, route => route.abort());                          // block
await page.route('**/api/checkout', route => route.fulfill({ status: 500 }));     // force an error
await page.routeFromHAR('vortex.har', { url: '**/api/**' });                       // replay a recording
page.on('request', r => ...); page.on('response', r => ...); page.on('requestfailed', r => ...);
await context.setOffline(true);                                                     // no network
```

Why it matters: you can test **error handling** (what does the cart do when the API returns 500?), **edge cases** that are hard to create with real data (an empty catalogue, a 300-character product name), and make tests **faster and more stable** by blocking third parties.

## 5.4 Code

**`vortex-practice/tests/advanced/browser.spec.ts`**

```ts
// Part 5: contexts, storage, auth state, network control, console, geolocation, devices, screenshots.
import { test, expect } from '../../fixtures/testFixtures';

test.describe('reusing a signed-in session (storage state from global setup)', () => {
  test.use({ storageState: '.auth/standard-user.json' });
  test('starts signed in without typing a password', async ({ page }) => {
    await page.goto('/shop');
    await page.getByTestId('user-menu').click();
    await expect(page.getByTestId('signed-in-as')).toHaveText('standard_user');
  });
});

test('local storage: theme choice survives a reload', async ({ page }) => {
  await page.goto('/shop');
  await page.getByTestId('theme-toggle').click();
  const theme = await page.evaluate(() => localStorage.getItem('shoplab.theme'));
  expect(theme).toBeTruthy();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme!);
});

test('two browser contexts are two separate users', async ({ browser, baseURL }) => {
  const a = await browser.newContext({ baseURL, storageState: '.auth/standard-user.json' });
  const b = await browser.newContext({ baseURL });
  const pa = await a.newPage(), pb = await b.newPage();
  await pa.goto('/shop'); await pb.goto('/shop');
  await expect(pa.getByTestId('user-menu')).toBeVisible();
  await expect(pb.getByTestId('nav-login')).toBeVisible();
  await a.close(); await b.close();
});

test('mock the product list (route.fulfill)', async ({ page }) => {
  await page.route('**/api/products?*', route => route.fulfill({
    json: { total: 1, page: 1, pages: 1, limit: 12, items: [{ id: 999, sku: 'SL-MOCK-999', name: 'Mocked Gadget', category: 'Electronics', brand: 'Mock', price: 1, stock: 5, rating: 5, reviewCount: 1 }] }
  }));
  await page.goto('/shop');
  await expect(page.getByTestId('product-card')).toHaveCount(1);
  await expect(page.getByTestId('product-name')).toHaveText('Mocked Gadget');
});

test('patch a real response (route.fetch then fulfill)', async ({ page }) => {
  await page.route('**/api/products?*', async route => {
    const response = await route.fetch();
    const body = await response.json();
    body.items[0].name = 'Patched by Playwright';
    await route.fulfill({ response, json: body });
  });
  await page.goto('/shop');
  await expect(page.getByTestId('product-name').first()).toHaveText('Patched by Playwright');
});

test('block images and record every API call', async ({ page }) => {
  await page.route(/\.(png|jpg|jpeg|webp)$/, route => route.abort());
  const calls: string[] = [];
  page.on('request', r => { if (r.url().includes('/api/')) calls.push(`${r.method()} ${new URL(r.url()).pathname}`); });
  await page.goto('/shop');
  await expect(page.getByTestId('product-card').first()).toBeVisible();
  expect(calls).toContain('GET /api/products');
});

// Known, accepted noise. Keep this list short and explain every entry.
const IGNORED_CONSOLE = [
  /Content Security Policy directive 'connect-src' contains an invalid source/ // local dev server only: CSP lists ws://[::1]:* for live reload
];

test('fail the test on any console error or uncaught exception', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', m => {
    if (m.type() === 'error' && !IGNORED_CONSOLE.some(re => re.test(m.text()))) problems.push(m.text());
  });
  page.on('pageerror', e => problems.push(e.message));
  await page.goto('/shop');
  await expect(page.getByTestId('product-card').first()).toBeVisible();
  expect(problems).toEqual([]);
});

test.describe('geolocation and permissions', () => {
  test.use({ geolocation: { latitude: 17.4375, longitude: 78.4483 }, permissions: ['geolocation'] });
  test('nearest store uses the fake location', async ({ page }) => {
    await page.goto('/lab');
    await page.getByTestId('lab-geo').getByRole('button', { name: /Find my nearest store/ }).click();
    await expect(page.getByTestId('geo-result')).toContainText('Hyderabad');
  });
});

test('screenshots: full page and one element', async ({ page }, testInfo) => {
  await page.goto('/product/8');
  await page.screenshot({ path: testInfo.outputPath('product-full.png'), fullPage: true });
  await page.getByTestId('product-detail').screenshot({ path: testInfo.outputPath('product-detail.png') });
});
```
**Line by line.**

- `test.use({ storageState: '.auth/standard-user.json' })` inside a `describe`: only these tests start signed in.
- `page.evaluate(() => localStorage.getItem('shoplab.theme'))`: the arrow function runs **in the browser**, not in Node. It cannot use variables from the test unless you pass them as an argument: `page.evaluate(id => …, 8)`.
- `toHaveAttribute('data-theme', theme!)`: the theme is applied after reload, so the setting really persisted.
- Two contexts `a` and `b`: one signed in, one not, side by side in one test. **Close contexts you create**; the fixture only closes its own.
- `route.fulfill({ json })`: the browser never reaches the server. The test checks that the UI renders exactly what the API returns, including our fake "Mocked Gadget".
- `route.fetch()` then `route.fulfill({ response, json: body })`: the real request goes out, the test changes the answer. Good for "what if the first product has a very long name?".
- `route.abort()` for images: faster pages, and proof the page still works when images fail.
- `page.on('request', …)`: listen to every request. Here it proves the shop called `GET /api/products`.
- **Console errors**: listen to `console` messages of type `error` and to `pageerror` (uncaught exceptions). The allowlist `IGNORED_CONSOLE` is explained entry by entry; when we first wrote this test it caught a real Content-Security-Policy notice from the local dev server. Keep such lists short and documented.
- `test.use({ geolocation, permissions: ['geolocation'] })`: the browser reports a fake position (Hyderabad) and grants permission without a prompt.
- `page.screenshot({ fullPage: true })` and `locator.screenshot()`: `testInfo.outputPath()` puts the file in the test's own result folder, so parallel tests never overwrite each other.

## 5.5 Devices, viewports, locale and time

```ts
import { devices } from '@playwright/test';
test.use({ ...devices['iPhone 14'] });                     // viewport, user agent, touch, scale
test.use({ viewport: { width: 375, height: 800 } });
test.use({ locale: 'de-DE', timezoneId: 'Europe/Berlin' });
test.use({ colorScheme: 'dark' });
await page.clock.setFixedTime(new Date('2026-12-24T10:00:00'));   // control Date.now() and timers
```

**`vortex-practice/tests/advanced/shop-mobile.spec.ts`**

```ts
// Part 5/9: device emulation. Runs in the "mobile" project (Pixel 7).
import { test, expect } from '../../fixtures/testFixtures';

test('the bottom tab bar replaces the header links on a phone', async ({ page, isMobile }) => {
  expect(isMobile).toBe(true);
  await page.goto('/shop');
  await expect(page.getByTestId('tab-bar')).toBeVisible();
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(page.viewportSize()!.width); // no horizontal scroll
});
```
The `mobile` project in the config runs only files ending in `-mobile.spec.ts` on a Pixel 7. The test checks the bottom tab bar appears and that the page does not scroll sideways, a very common mobile layout bug.

## 5.6 Multiple users in one test (real QA example)

Marketplace sites need two-sided tests: a seller publishes a product, a shopper sees it; a shopper sends a message, support answers. This test creates a product through the seller API, checks it as a shopper in the test's own `page`, then opens a **second context** signed in as the seller to check the dashboard:

**`vortex-practice/tests/ui/seller-hybrid.spec.ts`**

```ts
// Part 7: UI + API hybrid. Create through the API (fast, reliable), verify in the UI (what users see).
import { test, expect } from '../../fixtures/testFixtures';
import { VortexApi } from '../../utils/VortexApi';
import { TestData } from '../../utils/TestData';

test('a product created by API shows in the shop and on the seller dashboard', async ({ sellerApi, browser, baseURL, page }) => {
  const image = await sellerApi.upload('cover.png', TestData.tinyPng());
  const sku = TestData.uniqueSku();
  const name = `Hybrid Lamp ${sku}`;
  const p = await VortexApi.json<{ id: number }>(await sellerApi.post('/seller/products', {
    name, description: 'Created by the tutorial API test.', category: 'Home', images: [image.id], price: 12, sku, stock: 9, status: 'published'
  }), 201);

  // Shopper view
  await page.goto(`/shop?q=${encodeURIComponent(sku)}`);
  await expect(page.getByTestId('product-card').filter({ hasText: name })).toBeVisible();

  // Seller view, in a second browser context signed in as seller_user
  const { token, user } = await sellerApi.login('seller_user', 'secret123');
  const ctx = await browser.newContext({ baseURL });
  await ctx.addInitScript(([t, u]) => {
    localStorage.setItem('shoplab.cookies', 'accepted');
    localStorage.setItem('shoplab.token', t);
    localStorage.setItem('shoplab.user', u);
  }, [token, JSON.stringify(user)]);
  const sellerPage = await ctx.newPage();
  await sellerPage.goto('/seller');
  const row = sellerPage.getByTestId('seller-product').filter({ hasText: name });
  await expect(row.getByTestId('seller-product-status')).toHaveText(/active/i);
  await ctx.close();

  await sellerApi.delete(`/seller/products/${p.id}`, { confirm: sku, permanent: true });
});
```
Note the cleanup at the end: a test that creates data deletes it, so the shop does not fill up with test products. (If the test fails before that line, the product stays. Part 6 shows how a fixture guarantees cleanup.)

## 5.7 Practical task

1. Mock `GET /api/products` to return an empty list and check the shop's empty state.
2. Make `POST /api/cart` return HTTP 500. First explore by hand (or in `--ui` mode) what the product page does: an error toast? an unchanged badge? Then assert that behaviour. If the page pretends the item was added, you found a bug.
3. Make `/api/products` slow (`await new Promise(r => setTimeout(r, 3000))` inside the route handler, then `route.continue()`) and find out whether the shop shows a loading state. Assert it if it does; report it as a usability issue if it does not. (This is the one place a timer is fine: it is inside the mock, not in the test.)
4. Record a HAR of the shop (`npx playwright open --save-har=shop.har localhost:3000/shop`) and replay it with `routeFromHAR` while the server is stopped.
5. Open `/shop` with `locale: 'de-DE'` and check whether prices are formatted for Germany. Is that a bug or a decision? Write it down as a question for the product owner.
6. Write a two-context test: `support_user` and a new shopper exchange a message in the inbox.

## 5.8 More explanation: routes, storage state and context options

**URL patterns in `page.route`**

| Pattern | Matches |
|---|---|
| `'**/api/products'` | that path on any host, **without** a query string |
| `'**/api/products?*'` | with a query string (`*` matches within one segment, `**` across segments) |
| `'**/api/products**'` | both |
| `/\/api\/products(\?|$)/` | a regular expression, for anything glob patterns cannot express |
| `url => url.searchParams.get('q') === 'lamp'` | a predicate function on the parsed `URL` |

**Order and fallback.** When several routes match, the **last registered runs first**. Inside a handler: `route.fulfill()` answers, `route.abort()` fails the request, `route.continue()` sends it to the network, and `route.fallback()` passes it to the next matching handler (useful when a fixture adds a general route and a test adds a specific one). Remove routes with `page.unroute(pattern)`.

**Page or context?** `page.route` affects one tab. `context.route` affects every page in the context, including popups and new tabs, which is what you want for "block all analytics". Requests made by **service workers** can bypass page routes; set `serviceWorkers: 'block'` in the config if a site's service worker hides requests from you.

**The storage-state file.** It is plain JSON:

```json
{
  "cookies": [{ "name": "session", "value": "…", "domain": "localhost", "path": "/", "expires": -1, "httpOnly": true, "secure": false, "sameSite": "Lax" }],
  "origins": [{ "origin": "http://localhost:3000", "localStorage": [{ "name": "shoplab.token", "value": "…" }] }]
}
```

Cookies are matched by domain; `localStorage` by exact origin (scheme, host **and port**). A state saved for `http://localhost:3000` does nothing on `https://vortex-qa.onrender.com`. `sessionStorage` is not saved; set it with an init script if an app needs it.

**Init scripts.** They run in every frame, before the page's own scripts, on every navigation and reload, in the order they were added (context scripts before page scripts). Keep them small and idempotent (safe to run many times).

**Context options worth knowing**

| Option | Use |
|---|---|
| `baseURL` | relative `goto` and `request` paths |
| `storageState` | start signed in |
| `viewport`, `deviceScaleFactor`, `isMobile`, `hasTouch` | screen and device (or `...devices['Pixel 7']`) |
| `locale`, `timezoneId` | language and time zone (`'en-IN'`, `'Asia/Kolkata'`) |
| `geolocation`, `permissions` | location and granted permissions (`geolocation`, `clipboard-read`, `notifications`) |
| `colorScheme`, `reducedMotion` | dark mode, fewer animations |
| `offline` | start without network |
| `extraHTTPHeaders` | headers on every request (feature flags, test-traffic markers) |
| `httpCredentials` | HTTP basic auth on staging sites |
| `ignoreHTTPSErrors` | self-signed certificates on test environments |
| `recordHar`, `recordVideo` | recordings |
| `javaScriptEnabled: false` | test the no-JavaScript experience |
| `acceptDownloads` | on by default |

**`page.evaluate` rules.** The function is serialised and runs in the browser, so it cannot use test variables, imports or Node.js APIs. Pass data as the second argument (`page.evaluate(([a, b]) => a + b, [1, 2])`), and return only serialisable values (no DOM elements; use `evaluateHandle` or a locator for those).

## Interview questions

<details><summary>What is the difference between a browser, a context and a page?</summary>

The browser is the process. A context is an isolated profile inside it (cookies, storage, permissions, viewport), cheap to create. A page is a tab inside a context. Tests get a new context each for isolation; two contexts in one test simulate two users.
</details>

<details><summary>How do you avoid logging in through the UI in every test?</summary>

Sign in once (in global setup or a setup project), save `context.storageState()` to a file, and start tests with `storageState` pointing at it. For apps that keep the token in `localStorage`, either save state after a UI login, or sign in through the API and write the storage file yourself, as our global setup does. Keep one UI login test so the login page itself is still tested.
</details>

<details><summary>How do you mock an API response in Playwright?</summary>

`page.route(urlPattern, route => route.fulfill({ status, json, headers }))`. To change a real response: `const r = await route.fetch(); route.fulfill({ response: r, json: modified })`. To block: `route.abort()`. To pass through: `route.continue()`, optionally with changed headers or body. Context-level `context.route` covers every page and popup.
</details>

<details><summary>When should you mock and when should you not?</summary>

Mock to test front-end behaviour that is hard to reach with real data (errors, empty states, edge values), to remove flaky third parties (payments, maps, analytics), and to speed up UI-only checks. Do not mock in end-to-end tests whose purpose is to prove the front end and back end work together; at least one real path must stay unmocked, and the API itself needs its own tests.
</details>

<details><summary>What is <code>addInitScript</code> and when do you use it?</summary>

It registers JavaScript that runs in every new document before the page's own scripts. Uses: set `localStorage` (consent banners, feature flags, tokens), stub `Math.random` or `Date`, or add test hooks. It runs on every navigation, including reloads.
</details>

<details><summary>How do you test geolocation, permissions or a different time zone?</summary>

Context options: `geolocation: { latitude, longitude }` together with `permissions: ['geolocation']`, `timezoneId`, `locale`, `colorScheme`. Set them in `test.use`, the config, or `browser.newContext`. You can change geolocation during a test with `context.setGeolocation`. For time itself, use the `page.clock` API.
</details>

<details><summary>How do you catch JavaScript errors on a page during a test?</summary>

Listen to `page.on('pageerror')` for uncaught exceptions and `page.on('console')` for `console.error` messages, collect them, and assert the list is empty at the end (or in an `afterEach` / fixture). Keep a short, documented allowlist for known noise.
</details>

<details><summary>What is a HAR file and how does Playwright use it?</summary>

HTTP Archive: a JSON recording of requests and responses. Playwright can record one (`recordHar` context option, or `--save-har` with `open`) and replay it with `page.routeFromHAR` so tests run against recorded responses. Good for stable demos or for front-end tests while a back end is unavailable; it goes stale when the API changes.
</details>

<details><summary>How do you emulate a mobile device, and what does it not cover?</summary>

`devices['Pixel 7']` sets viewport, device scale factor, user agent, touch and `isMobile`. It does not run a real mobile browser or OS: no real iOS Safari quirks, no real performance limits, no native keyboard behaviour. For those you need real devices or a cloud device farm.
</details>

## Assessment

- [ ] I can explain browser vs context vs page and when to create my own context.
- [ ] I saved and reused a storage state.
- [ ] I mocked, modified and blocked network calls, and forced a 500 error.
- [ ] My tests fail on unexpected console errors.
- [ ] I ran a test on a mobile device profile and with a different locale.
- [ ] I wrote a test with two users in two contexts.
