<!-- Generated from tutorial/src/03-locators-interactions.md by build-book.ts. Edit the source, not this file. -->

# Part 3 — Locators and interactions

## 3.1 Locators

**Concept.** A **locator** describes how to find an element; it does not find it yet. Every time you act on it or assert on it, Playwright searches the page again. That is why locators never go "stale" like Selenium `WebElement`s, and why you can create them once in a page object's constructor.

**Which locator to choose, best first**

| Priority | Locator | Vortex example | Why |
|---|---|---|---|
| 1 | `getByRole(role, { name })` | `getByRole('button', { name: 'Continue to delivery' })` | How users and screen readers see the page. Also checks accessibility. |
| 2 | `getByLabel(text)` | `getByLabel('Username or email')` | Form fields by their visible label. |
| 3 | `getByPlaceholder`, `getByText`, `getByAltText`, `getByTitle` | `getByText('This account is locked')` | Visible text. Fragile if copy changes or is translated. |
| 4 | `getByTestId(id)` | `getByTestId('cart-badge')` | A contract with developers. Stable, but invisible to users. |
| 5 | `locator(css)` / `locator('xpath=…')` | `locator('html')` | Last resort, for things with no role, label or test ID. |

Vortex has both good roles and `data-testid` everywhere, so this book uses both: roles for buttons, links and form controls, test IDs for things like badges, prices and result containers.

**Syntax.**

```ts
page.getByRole('link', { name: 'Sign in' })
page.getByRole('heading', { name: /sign in/i, level: 1 })
page.getByLabel('Password', { exact: true })           // exact: not "Confirm password"
page.getByTestId('product-card').filter({ hasText: 'Lamp' })
page.getByTestId('product-card').filter({ has: page.getByText('In stock') })
page.getByTestId('cart-item').nth(1)                    // 0-based; also first(), last()
page.getByTestId('product-detail').getByTestId('add-to-cart')   // chaining: search inside
page.getByRole('button', { name: 'Save' }).or(page.getByRole('button', { name: 'Update' }))
page.locator('input[name="q"]'); page.locator('xpath=//footer//a')
page.frameLocator('#outer').getByRole('button')          // inside an iframe
```

**`exact` matters.** By default, a string name matches **case-insensitively and as a substring**: `getByLabel('Password')` matches both "Password" and "Confirm password" on the register page. Use `{ exact: true }` or a regular expression with anchors (`/^Password$/`).

## 3.2 Actions

| Action | What it does |
|---|---|
| `click()`, `dblclick()`, `click({ button: 'right' })`, `click({ modifiers: ['Shift'] })` | mouse clicks |
| `fill('text')` | clears and types the whole value at once (fires `input`) |
| `pressSequentially('ja', { delay: 50 })` | types key by key; for autocomplete and key handlers |
| `press('Enter')`, `press('Control+A')` | one key or shortcut |
| `check()`, `uncheck()`, `setChecked(true)` | checkboxes and radios; asserts the state changed |
| `selectOption('value')`, `selectOption({ label: 'India' })`, `selectOption(['a','b'])` | `<select>` |
| `hover()`, `focus()`, `blur()` | |
| `dragTo(target)` | drag and drop |
| `setInputFiles(path or { name, mimeType, buffer })` | file upload |
| `scrollIntoViewIfNeeded()` | rarely needed: actions scroll for you |
| `clear()` | empties an input |

Reading values: `innerText()`, `textContent()`, `inputValue()`, `getAttribute('x')`, `isVisible()`, `count()`, `allInnerTexts()`. These do **not** wait or retry. Prefer `expect(...)` assertions (Part 4), which do.

## 3.3 Code: login with a page object

**`vortex-practice/pages/LoginPage.ts`**

```ts
import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class LoginPage extends BasePage {
  protected readonly path = '/login';
  readonly username: Locator;
  readonly password: Locator;
  readonly submit: Locator;
  readonly error: Locator;

  constructor(page: Page) {
    super(page);
    this.username = page.getByLabel('Username or email');
    this.password = page.getByLabel('Password', { exact: true });
    this.submit = page.getByTestId('login-btn');
    this.error = page.getByTestId('login-error');
  }

  async login(username: string, password: string): Promise<void> {
    await this.username.fill(username);
    await this.password.fill(password);
    await this.submit.click();
  }

  async expectSignedInAs(username: string): Promise<void> {
    await this.userMenu.click();
    await expect(this.page.getByTestId('signed-in-as')).toHaveText(username);
  }
}
```
**`vortex-practice/tests/ui/login.spec.ts`**

```ts
// Parts 3, 6: login with a page object, data-driven negative cases, logout.
import { test, expect } from '../../fixtures/testFixtures';
import { TestData } from '../../utils/TestData';
import cases from '../../test-data/login-cases.json';

test.describe('login', () => {
  test.beforeEach(async ({ loginPage }) => { await loginPage.open(); });

  test('standard user signs in and out @smoke @cross-browser', async ({ loginPage, page }) => {
    const user = TestData.user('standard');
    await loginPage.login(user.username, user.password);
    await expect(page).toHaveURL(/\/shop/);
    await loginPage.expectSignedInAs(user.username);
    await loginPage.logout();
  });

  for (const c of cases) {
    test(`shows an error for ${c.title}`, async ({ loginPage, page }) => {
      await loginPage.login(c.username, c.password);
      await expect(loginPage.error).toContainText(c.error);
      await expect(page).toHaveURL(/\/login/);
    });
  }

  test('empty form shows field errors', async ({ loginPage, page }) => {
    await loginPage.submit.click();
    await expect(page.getByText(/required/i).first()).toBeVisible();
  });
});
```
**Line by line.**

- `page.getByLabel('Username or email')`: the field's `<label>` text. If a developer removes the label, this breaks, and that is a real accessibility bug worth catching.
- `getByLabel('Password', { exact: true })`: exact, so it can never match "Confirm password".
- `import cases from '../../test-data/login-cases.json'`: `resolveJsonModule` in `tsconfig.json` lets you import JSON as typed data.
- `for (const c of cases) { test(\`shows an error for ${c.title}\`, …) }`: one test per row, each with its own name in the report. **Test titles must be unique**, so put the case name in the title.
- `expect(loginPage.error).toContainText(c.error)`: "locked" matches "This account is locked" because `toContainText` checks a substring.

## 3.4 Code: search, filters and sorting

**`vortex-practice/pages/HomePage.ts`**

```ts
import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** The shop page (/shop): search, filters, sorting and the product grid. */
export class HomePage extends BasePage {
  protected readonly path = '/shop';
  readonly search: Locator;
  readonly cards: Locator;
  readonly resultsCount: Locator;
  readonly sort: Locator;

  constructor(page: Page) {
    super(page);
    this.search = page.getByTestId('search');
    this.cards = page.getByTestId('product-card');
    this.resultsCount = page.getByTestId('results-count');
    this.sort = page.getByTestId('sort');
  }

  async searchFor(term: string): Promise<void> {
    await this.search.fill(term);
    await this.search.press('Enter');
    await expect(this.page).toHaveURL(new RegExp(`q=${encodeURIComponent(term)}`));
  }

  card(name: string | RegExp): Locator {
    return this.cards.filter({ has: this.page.getByTestId('product-name').filter({ hasText: name }) });
  }

  async openProduct(name: string | RegExp): Promise<void> {
    await this.card(name).getByTestId('product-name').click();
    await expect(this.page.getByTestId('product-title')).toBeVisible();
  }

  async filterInStock(): Promise<void> {
    await this.page.getByTestId('filter-in-stock').check();
  }

  async productNames(): Promise<string[]> {
    return this.cards.getByTestId('product-name').allInnerTexts();
  }
}
```
**`vortex-practice/tests/ui/search.spec.ts`**

```ts
// Parts 3-4: search, filters, sort and product details on /shop.
import { test, expect } from '../../fixtures/testFixtures';

test('search finds the LED Desk Lamp @smoke', async ({ homePage }) => {
  await homePage.open();
  await homePage.searchFor('lamp');
  await expect(homePage.card('LED Desk Lamp')).toBeVisible();
  for (const name of await homePage.productNames()) expect(name.toLowerCase()).toContain('lamp');
});

test('a search with no results shows the empty state', async ({ homePage, page }) => {
  await homePage.open('?q=zzzzqqq');
  await expect(page.getByTestId('empty-results')).toBeVisible();
});

test('category and in-stock filters narrow the results', async ({ homePage, page }) => {
  await homePage.open('?category=Books');
  const before = await homePage.resultsCount.innerText();
  await homePage.filterInStock();
  await expect(page).toHaveURL(/inStock=true/);
  await expect(homePage.resultsCount).not.toHaveText(before);
  await expect(page.getByTestId('stock-status').filter({ hasText: /out of stock/i })).toHaveCount(0);
});

test('price low to high sorting', async ({ homePage, page }) => {
  await homePage.open('?category=Toys');
  await homePage.sort.selectOption({ label: 'Price: low to high' });
  await expect(page).toHaveURL(/sort=price_asc/);
  const prices = (await page.getByTestId('product-grid').getByTestId('product-price').allInnerTexts())
    .map(t => Number(t.replace(/[^0-9.]/g, '')));
  expect(prices).toEqual([...prices].sort((a, b) => a - b));
});

test('opening a product from the grid shows its details', async ({ homePage, page }) => {
  await homePage.open('?q=lamp');
  await homePage.openProduct('LED Desk Lamp');
  await expect(page).toHaveURL(/\/product\/8/);
  await expect(page.getByTestId('product-brand')).not.toBeEmpty();
  await page.getByRole('tab', { name: 'Specifications' }).click();
  await expect(page.getByTestId('panel-specs')).toBeVisible();
});
```
**Line by line.**

- `this.cards.filter({ has: page.getByTestId('product-name').filter({ hasText: name }) })`: "the card that contains a product name with this text". Filtering by a child is the standard way to find a row or card.
- `searchFor` ends with `expect(this.page).toHaveURL(...)`: an action method that waits for its own result makes every test that uses it more stable.
- `homePage.open('?category=Books')`: deep links make tests faster than clicking through menus. Test the menu once; use URLs elsewhere.
- `expect(homePage.resultsCount).not.toHaveText(before)`: wait until the count changes after filtering.
- `allInnerTexts()` then `map(Number)`: reading many values at once to check sort order. This does not retry, so it comes **after** `toHaveURL(/sort=price_asc/)`, which waits for the sort to apply.
- `getByRole('tab', { name: 'Specifications' })`: tabs have the `tab` role; the panel is checked by test ID.

## 3.5 Code: the UI Lab (/lab)

The UI Lab has one card per kind of interaction. These tests cover dialogs, frames, tabs and popups, mouse actions, drag and drop, form controls, the keyboard, uploads and downloads.

**`vortex-practice/tests/lab/interactions.spec.ts`**

```ts
// Part 3: browser interactions on the UI Lab (/lab). Each widget lives in a card: data-testid="lab-<name>".
import { readFile } from 'node:fs/promises';
import { test, expect } from '../../fixtures/testFixtures';
import type { Page } from '@playwright/test';

const card = (page: Page, name: string) => page.getByTestId(`lab-${name}`);
test.beforeEach(async ({ page }) => { await page.goto('/lab'); });

test('alert, confirm and prompt dialogs', async ({ page }) => {
  const c = card(page, 'dialogs');
  page.once('dialog', async d => { expect(d.type()).toBe('alert'); await d.accept(); });
  await c.getByRole('button', { name: 'Alert' }).click();
  await expect(c.getByTestId('dialog-result')).toHaveText('Alert dismissed');

  page.once('dialog', d => d.dismiss());
  await c.getByRole('button', { name: 'Confirm' }).click();
  await expect(c.getByTestId('dialog-result')).toHaveText('Confirmed: Cancel');

  page.once('dialog', d => d.accept('Asha'));
  await c.getByRole('button', { name: 'Prompt' }).click();
  await expect(c.getByTestId('dialog-result')).toHaveText('Hello, Asha!');
});

test('nested iframes', async ({ page }) => {
  const outer = page.frameLocator('[data-testid="outer-frame"]');
  await outer.getByRole('button', { name: /Clicked 0 times/ }).click();
  await expect(outer.getByTestId('outer-counter')).toHaveText('Clicked 1 time');
  const inner = outer.frameLocator('[data-testid="inner-frame"]');
  await inner.getByLabel('Your name').fill('Asha');
  await inner.getByRole('button', { name: 'Greet' }).click();
  await expect(inner.getByTestId('inner-greeting')).toHaveText('Hello, Asha!');
});

test('a link that opens a new tab', async ({ page, context }) => {
  const tabPromise = context.waitForEvent('page');
  await card(page, 'windows').getByRole('link', { name: 'Open terms in new tab' }).click();
  const tab = await tabPromise;
  await tab.waitForLoadState();
  await expect(tab).toHaveTitle(/Terms of Service/);
  await tab.close();
});

test('popup window talks back to its opener', async ({ page }) => {
  const popupPromise = page.waitForEvent('popup');
  await card(page, 'windows').getByRole('button', { name: 'Open popup window' }).click();
  const popup = await popupPromise;
  await popup.getByLabel('Message').fill('Hi from the tutorial');
  await popup.getByRole('button', { name: /Send to opener/ }).click();
  await expect(page.getByTestId('popup-message')).toHaveText('Popup says: Hi from the tutorial');
});

test('hover menu, tooltip, double-click and right-click', async ({ page }) => {
  const c = card(page, 'mouse');
  await c.getByRole('button', { name: 'Hover me ▾' }).hover();
  await c.getByRole('menuitem', { name: 'Settings' }).click();
  await expect(c.getByTestId('mouse-result')).toHaveText('Hover menu: Settings');

  await c.getByRole('button', { name: 'ⓘ Info' }).hover();
  await expect(c.getByRole('tooltip')).toHaveText('Tooltips only exist on hover');

  await c.getByTestId('dblclick-target').dblclick();
  await c.getByLabel('Edit text').fill('Playwright rocks');
  await c.getByLabel('Edit text').press('Enter');
  await expect(c.getByTestId('mouse-result')).toHaveText('Saved: Playwright rocks');

  await c.getByTestId('context-area').click({ button: 'right' });
  await page.getByTestId('context-menu').getByRole('menuitem', { name: 'Rename' }).click();
  await expect(c.getByTestId('mouse-result')).toHaveText('Context action: Rename');
});

test('drag and drop between kanban columns', async ({ page }) => {
  const c = card(page, 'dnd');
  await c.scrollIntoViewIfNeeded();
  await c.getByText('Automate login').dragTo(c.getByTestId('col-done'));
  await expect(c.getByTestId('col-done').getByTestId('task')).toHaveText(['Automate login']);
});

test('form controls: dropdown, radio, checkbox, slider', async ({ page }) => {
  const c = card(page, 'controls');
  await c.getByLabel('Skills (multi-select)').selectOption(['Playwright', 'Postman']);
  await c.getByRole('radio', { name: '3-5 yrs' }).check();
  await expect(c.getByRole('radio', { name: '3-5 yrs' })).toBeChecked();
  await c.getByRole('checkbox', { name: 'Cheese' }).check();
  await expect(c.getByRole('checkbox', { name: 'Cheese' })).toBeChecked();
  await c.getByRole('checkbox', { name: 'Cheese' }).uncheck();
  await expect(c.getByRole('checkbox', { name: 'Cheese' })).not.toBeChecked();
  await c.getByRole('slider').fill('75');
  await expect(c.getByTestId('range-value')).toHaveText('75');
});

test('keyboard: type character by character and use shortcuts', async ({ page }) => {
  const c = card(page, 'controls');
  const city = c.getByRole('combobox', { name: 'City (autocomplete)' });
  await city.pressSequentially('ja', { delay: 50 });
  await expect(c.getByRole('listbox', { name: 'City (autocomplete)' }).getByRole('option')).toHaveText(['Jamshedpur']);
  await city.press('ArrowDown');
  await city.press('Enter');
  await expect(city).toHaveValue('Jamshedpur');
});

test('upload files and download a generated file', async ({ page }) => {
  const c = card(page, 'files');
  await c.getByLabel('Choose files (multiple)').setInputFiles([
    { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') },
    { name: 'b.csv', mimeType: 'text/csv', buffer: Buffer.from('x,y\n1,2') }
  ]);
  await expect(c.getByTestId('uploaded-file')).toHaveText(['a.txt — 5 bytes', 'b.csv — 7 bytes']);

  const downloadPromise = page.waitForEvent('download');
  await c.getByRole('button', { name: '⬇ products.csv' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('products.csv');
  const firstLine = (await readFile(await download.path(), 'utf8')).split('\n')[0];
  expect(firstLine).toBe('id,name,category,price,stock');
});
```
**Line by line.**

- `const card = (page, name) => page.getByTestId(\`lab-${name}\`)` then `c.getByRole(...)`: always search **inside the card**, so a "Confirm" button somewhere else on the page cannot be clicked by mistake.
- **Dialogs.** `alert`, `confirm` and `prompt` are browser dialogs, not HTML. Playwright **dismisses them automatically** unless you listen. `page.once('dialog', d => d.accept('Asha'))` handles the next one only. Register the listener **before** the click that opens it.
- **Frames.** `page.frameLocator('[data-testid="outer-frame"]')` returns a locator scope inside the iframe; chain another `frameLocator` for a nested frame. Newer versions also have `locator.contentFrame()`.
- **New tab.** `context.waitForEvent('page')` waits for any new page in the context. Start waiting **before** clicking, then `await` the promise.
- **Popup.** `page.waitForEvent('popup')` waits for a window opened by this page (`window.open`).
- **Hover.** `hover()` then click the menu item that appears. A tooltip only exists while hovered.
- **Right-click.** `click({ button: 'right' })` opens the site's custom context menu.
- **Drag and drop.** `source.dragTo(target)`. For custom drag libraries that need mouse moves, use `page.mouse.move/down/up` step by step.
- **`selectOption([...])`** on a multi-select picks several options. `slider.fill('75')` works on `<input type="range">`.
- **Keyboard.** `pressSequentially('ja')` sends real key events one at a time, so the autocomplete list opens. `fill` would set the value in one go and might not trigger it.
- **Upload.** `setInputFiles` with in-memory buffers: no fixture files on disk needed.
- **Download.** Wait for the `download` event, then `download.path()` gives the temporary file to read.

## 3.6 Real QA example: the cart

**`vortex-practice/pages/CartPage.ts`**

```ts
import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class CartPage extends BasePage {
  protected readonly path = '/cart';
  readonly items: Locator;
  readonly subtotal: Locator;
  readonly total: Locator;
  readonly empty: Locator;
  readonly checkout: Locator;

  constructor(page: Page) {
    super(page);
    this.items = page.getByTestId('cart-item');
    this.subtotal = page.getByTestId('subtotal');
    this.total = page.getByTestId('total');
    this.empty = page.getByTestId('cart-empty');
    this.checkout = page.getByTestId('checkout-btn');
  }

  item(name: string): Locator {
    return this.items.filter({ hasText: name });
  }

  async increase(name: string): Promise<void> {
    await this.item(name).getByTestId('qty-increase').click();
  }

  async remove(name: string): Promise<void> {
    await this.item(name).getByTestId('remove-item').click();
  }

  async expectQuantity(name: string, qty: number): Promise<void> {
    await expect(this.item(name).getByTestId('qty-input')).toHaveValue(String(qty));
  }
}
```
**`vortex-practice/tests/ui/cart.spec.ts`**

```ts
// Part 3 assignment: add to cart, update quantity, remove. Each test gets a fresh shopper.
import { test, expect } from '../../fixtures/testFixtures';
import { ProductPage } from '../../pages/ProductPage';
import { CartPage } from '../../pages/CartPage';

test('add, update quantity and remove @smoke', async ({ shopperPage }) => {
  const product = new ProductPage(shopperPage);
  const cart = new CartPage(shopperPage);

  await product.openById(8);
  await product.add();
  await product.expectCartCount(1);

  await cart.open();
  await expect(cart.item('LED Desk Lamp')).toBeVisible();
  await cart.increase('LED Desk Lamp');
  await cart.expectQuantity('LED Desk Lamp', 2);
  await cart.expectCartCount(2);

  await cart.remove('LED Desk Lamp');
  await expect(cart.empty).toBeVisible();
  await cart.expectCartCount(0);
});

test('API setup, UI check: a cart seeded through the API shows in the browser', async ({ shopperApi, shopperPage }) => {
  await shopperApi.addToCart(8, 3);
  const cart = new CartPage(shopperPage);
  await cart.open();
  await cart.expectQuantity('LED Desk Lamp', 3);
  await expect(cart.subtotal).toHaveText('$116.97');
});
```
`shopperPage` is a fixture (Part 6) that registers a brand-new user and opens a browser signed in as them, so the cart is always empty at the start and the test can run in parallel with others.

The second test is the **hybrid** pattern you will use on every project: prepare data through the API (fast, reliable), check the UI. It also checks the money: 3 × $38.99 = **$116.97**, shown as text, so there is no floating-point problem.

## 3.7 Practical assignment

Automate on Vortex QA (local site):

1. **Login**: add a test for `slow_user` (sign-in takes about 3 seconds). Does the default 5-second assertion timeout cover it? What happens on the live site, where the network adds time?
2. **Search**: search for "lamp" by pressing the search button instead of Enter; check the results count text.
3. **Add to cart**: open product 8, set quantity 2 in the quantity box, add, check the badge says 2.
4. **Update and remove**: add two different products; remove one; check the other is still there and the subtotal changed.
5. **Checkout**: read `tests/ui/checkout.spec.ts`, then write your own version that pays with the declined card and checks the error message.
6. **UI Lab**: the `lab-controls` card has more controls than the test uses. Automate the date input (`date-input`, `fill('2026-12-25')`) and one more control. Then pick three other cards on `/lab` that no test covers yet (for example shadow DOM, the editable table, the date picker, toasts or the OTP field) and write one test for each.

## 3.8 More explanation: roles, accessible names and filters

**The accessibility tree.** Browsers build a second tree next to the DOM for assistive technology such as screen readers. Every element in it has a **role** (what it is) and an **accessible name** (what it is called). `getByRole` searches this tree, which is why it matches what users perceive and ignores layout `div`s.

**Roles you will use most**

| Role | HTML that has it automatically | Vortex example |
|---|---|---|
| `button` | `<button>`, `<input type="submit">` | Add to cart, Place order |
| `link` | `<a href>` | Sign in, product names in the grid |
| `textbox` | `<input type="text/email/password…">`, `<textarea>` | Username or email |
| `searchbox` | `<input type="search">` | |
| `checkbox`, `radio` | `<input type="checkbox/radio">` | I agree to the terms of sale |
| `combobox` | `<select>`, autocomplete inputs | Country, sort |
| `option`, `listbox` | `<option>`, the list of a select or autocomplete | |
| `heading` | `<h1>`…`<h6>` (`level` option) | Sign in |
| `img` | `<img alt="…">` | product photos |
| `tab`, `tablist`, `tabpanel` | ARIA tabs | Specifications |
| `dialog`, `alertdialog` | `<dialog>`, modals | confirmations |
| `alert`, `status` | live messages | toasts, errors |
| `navigation`, `main`, `banner`, `contentinfo` | `<nav>`, `<main>`, `<header>`, `<footer>` | page regions |
| `list`, `listitem` | `<ul>`, `<li>` | |
| `table`, `row`, `cell`, `columnheader` | `<table>` elements | the editable table on `/lab` |
| `menu`, `menuitem` | ARIA menus | the hover and context menus on `/lab` |
| `slider`, `progressbar`, `spinbutton` | range inputs, progress | the lab's slider and upload progress |

**Where the accessible name comes from** (first one found wins): `aria-labelledby` → `aria-label` → a `<label>` element (for inputs) → the element's text content (buttons, links) → `alt` (images) → `title`/`placeholder`. If `getByRole('button', { name: 'Add to cart' })` does not find a button that clearly says "Add to cart", the name probably comes from an `aria-label` that says something else, a real accessibility defect (the axe finding in Part 9 is exactly this).

To see the tree yourself: Chrome DevTools → Elements → Accessibility pane, or the Playwright inspector, or `console.log(await page.locator('main').ariaSnapshot())`.

**Filtering options**

```ts
cards.filter({ hasText: 'Lamp' })                                  // text anywhere inside (substring, case-insensitive)
cards.filter({ hasText: /^LED Desk Lamp$/ })                       // exact, via a regex
cards.filter({ hasNotText: 'Out of stock' })
cards.filter({ has: page.getByRole('button', { name: 'Add to cart' }) })   // contains a matching child
cards.filter({ hasNot: page.getByTestId('sale-badge') })
page.getByRole('button').filter({ visible: true })                // only visible matches
page.getByRole('button', { name: 'Save' }).and(page.getByTestId('save-profile'))  // both must match
```

**Chaining** (`parent.getByRole(...)`) searches *inside* the parent. **`filter({ has })`** keeps parents that *contain* a match. Use chaining to act on a child, `has` to choose a parent.

**CSS and XPath cheat sheet** (for the last-resort cases)

| Need | CSS | XPath |
|---|---|---|
| by attribute | `[data-testid="cart-badge"]` | `//*[@data-testid="cart-badge"]` |
| by id / class | `#total`, `.price` | `//*[@id="total"]` |
| child / descendant | `ul > li`, `form input` | `//ul/li`, `//form//input` |
| attribute starts with | `[id^="product-"]` | `//*[starts-with(@id,"product-")]` |
| nth match | `li:nth-child(2)` | `(//li)[2]` |
| by text | (use `getByText`) | `//button[normalize-space()="Save"]` |

Avoid long paths such as `div > div:nth-child(3) > span`: any layout change breaks them.

**When the site is translated.** Text-based locators break when the language changes. Either run tests in one fixed locale (`locale: 'en-US'` in the config), or use test IDs for elements whose text is translated, and keep role + name for structure that is stable.

## Interview questions

<details><summary>What is the difference between a locator and an element handle?</summary>

A locator is a description that is resolved again on every use, with auto-waiting and strict mode. An `ElementHandle` (`page.$()`) points at one DOM node found at one moment; if the page re-renders, it points at a removed node ("stale"). Use locators. Handles are a legacy API.
</details>

<details><summary>What is your locator strategy?</summary>

User-facing first: role with accessible name, then label, then text. Then test IDs agreed with developers for elements with no good role or text (badges, prices, containers). CSS or XPath only as a last resort, never long absolute paths. Scope locators inside a container (a card, a row, a dialog) instead of using indexes. Keep all locators in page objects so a UI change is fixed in one place.
</details>

<details><summary>When would you use <code>getByTestId</code> instead of <code>getByRole</code>?</summary>

When the element has no meaningful role or name (a price, a badge, a results container), when the text is translated or changes often, or when several elements share the same role and name and a container is not enough. Test IDs are stable contracts, but they do not prove the element is usable; roles also check accessibility.
</details>

<details><summary>How do you choose one item from a list, such as the "Add to cart" button for a specific product?</summary>

Find the container for that product, then the button inside it: `page.getByTestId('product-card').filter({ hasText: 'LED Desk Lamp' }).getByRole('button', { name: 'Add to cart' })`. Avoid `nth(3)`: the order can change, and the test would silently act on the wrong product.
</details>

<details><summary>What is the difference between <code>fill</code> and <code>pressSequentially</code>?</summary>

`fill` focuses the field, clears it and sets the whole value in one input event: fast, and right for almost all forms. `pressSequentially` sends a key event for every character, which is needed when the page reacts to each key (autocomplete, input masks, character counters). The old name was `type`.
</details>

<details><summary>How do you handle JavaScript alerts, confirms and prompts?</summary>

Register a handler before the action: `page.once('dialog', d => d.accept())`, or `d.dismiss()`, or `d.accept('text')` for a prompt. You can assert `d.type()` and `d.message()`. Without a handler, Playwright dismisses dialogs automatically, so a test does not hang, but you also do not check them.
</details>

<details><summary>How do you work with iframes?</summary>

`page.frameLocator('iframe selector')` returns a scope; locators chained from it search inside the frame, with auto-waiting. Nested frames chain: `outer.frameLocator('#inner')`. You can also get a `Frame` object with `page.frame({ name })` or `locator.contentFrame()`.
</details>

<details><summary>How do you handle a link that opens a new tab?</summary>

Start waiting before the click: `const pagePromise = context.waitForEvent('page'); await link.click(); const tab = await pagePromise; await tab.waitForLoadState();`. Then use `tab` like any page. For `window.open` from a page, `page.waitForEvent('popup')` works too.
</details>

<details><summary>How do you test file upload and download?</summary>

Upload: `locator.setInputFiles('path')` or an in-memory `{ name, mimeType, buffer }`; for a button that opens a file chooser, `page.waitForEvent('filechooser')`. Download: `const d = page.waitForEvent('download'); await button.click(); const download = await d;` then `download.suggestedFilename()`, `download.path()` or `download.saveAs()`, and check the content.
</details>

<details><summary>Why does <code>getByLabel('Password')</code> sometimes match two fields?</summary>

String matching is case-insensitive and by substring by default, so "Password" also matches "Confirm password". Use `{ exact: true }` or a regular expression such as `/^Password$/`.
</details>

<details><summary>Which methods do not auto-wait, and why does it matter?</summary>

Reading methods such as `isVisible()`, `textContent()`, `innerText()`, `count()` and `allInnerTexts()` return the current value immediately. If the page is still loading, you get an old or empty value. Use web-first assertions (`expect(locator).toBeVisible()`, `toHaveText`, `toHaveCount`) for checks, and only read values after something has waited for the page to be ready.
</details>

## Assessment

- [ ] I can list the locator priority and give a Vortex example for each.
- [ ] I can find "the remove button of the LED Desk Lamp row" without an index.
- [ ] I handled a dialog, an iframe, a new tab, a download and an upload myself.
- [ ] I know when `exact: true` is needed.
- [ ] I completed the practical assignment, including the declined-card checkout.
