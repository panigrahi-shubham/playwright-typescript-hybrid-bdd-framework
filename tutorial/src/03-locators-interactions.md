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

@@include(pages/LoginPage.ts)

@@include(tests/ui/login.spec.ts)

**Line by line.**

- `page.getByLabel('Username or email')`: the field's `<label>` text. If a developer removes the label, this breaks, and that is a real accessibility bug worth catching.
- `getByLabel('Password', { exact: true })`: exact, so it can never match "Confirm password".
- `import cases from '../../test-data/login-cases.json'`: `resolveJsonModule` in `tsconfig.json` lets you import JSON as typed data.
- `for (const c of cases) { test(\`shows an error for ${c.title}\`, …) }`: one test per row, each with its own name in the report. **Test titles must be unique**, so put the case name in the title.
- `expect(loginPage.error).toContainText(c.error)`: "locked" matches "This account is locked" because `toContainText` checks a substring.

## 3.4 Code: search, filters and sorting

@@include(pages/HomePage.ts)

@@include(tests/ui/search.spec.ts)

**Line by line.**

- `this.cards.filter({ has: page.getByTestId('product-name').filter({ hasText: name }) })`: "the card that contains a product name with this text". Filtering by a child is the standard way to find a row or card.
- `searchFor` ends with `expect(this.page).toHaveURL(...)`: an action method that waits for its own result makes every test that uses it more stable.
- `homePage.open('?category=Books')`: deep links make tests faster than clicking through menus. Test the menu once; use URLs elsewhere.
- `expect(homePage.resultsCount).not.toHaveText(before)`: wait until the count changes after filtering.
- `allInnerTexts()` then `map(Number)`: reading many values at once to check sort order. This does not retry, so it comes **after** `toHaveURL(/sort=price_asc/)`, which waits for the sort to apply.
- `getByRole('tab', { name: 'Specifications' })`: tabs have the `tab` role; the panel is checked by test ID.

## 3.5 Code: the UI Lab (/lab)

The UI Lab has one card per kind of interaction. These tests cover dialogs, frames, tabs and popups, mouse actions, drag and drop, form controls, the keyboard, uploads and downloads.

@@include(tests/lab/interactions.spec.ts)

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

@@include(pages/CartPage.ts)

@@include(tests/ui/cart.spec.ts)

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
