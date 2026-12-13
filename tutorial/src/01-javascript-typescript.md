# Part 1 — JavaScript and TypeScript for testers

You do not need to be a developer to write good Playwright tests, but you do need the parts of the language that tests use every day: variables, functions, arrays of objects, `async`/`await`, classes and types. This part covers exactly those, with Vortex QA data.

Run every example with `npm run basics` (or one file: `npx tsx basics/02-async.ts`). Files 02 and 04 call the site's API, so start the site first.

## 1.1 Variables, types and operators

**Concept.** A variable is a name for a value. In tests you store URLs, usernames, prices and expected messages.

**Syntax.**

```ts
const site = 'Vortex QA';   // cannot be reassigned: use this by default
let attempts = 0;           // can change: use only when it must
const price: number = 38.99; // a type annotation (optional when TypeScript can infer it)
```

The basic types: `string`, `number` (there is no separate integer type), `boolean`, `null`, `undefined`, arrays (`string[]`) and objects.

Operators you will use: `===` and `!==` (always the triple form, which does not convert types), `&&`, `||`, `??` (use the right side only if the left is `null` or `undefined`), `?.` (stop if the left side is `null`/`undefined`), and the ternary `cond ? a : b`.

**Code.**

@@include(basics/01-language.ts)

**Line by line.**

- `export {};` makes the file a module. Without it, TypeScript treats all files as one global script and complains that `BASE` is declared twice.
- `Number((price * 1.08).toFixed(2))`: money in JavaScript is a floating-point number. `0.1 + 0.2` is `0.30000000000000004`. Round before you compare prices.
- `products.filter(...)`, `.map(...)`, `.find(...)`, `.reduce(...)`: the four array methods you will use most. `filter` keeps items that pass, `map` changes each item, `find` returns the first match (or `undefined`), `reduce` folds the list into one value.
- `const { name, ...rest } = lamp!;` destructuring: takes `name` out and puts the other properties in `rest`. The `!` tells TypeScript "I know this is not undefined"; use it sparingly.
- Template strings use backticks: `` `${count} products` ``.

**Real QA example.** A test reads every price on the shop grid as text (`"$38.99"`), converts them with `Number(text.replace('$', ''))`, and checks that the list is sorted: `expect(prices).toEqual([...prices].sort((a, b) => a - b))`. That is `map`, spread and `sort` in one line.

## 1.2 Conditions, loops and functions

```ts
if (subtotal >= 100) { ... } else if (...) { ... } else { ... }
switch (value) { case 'a': ...; break; default: ... }
for (const item of list) { ... }          // values of an array
for (const key in object) { ... }         // keys of an object (rare in tests)
while (condition) { ... }
function add(a: number, b: number): number { return a + b; }
const add2 = (a: number, b: number) => a + b;   // arrow function
```

In tests, loops are most useful for **data-driven tests**: one `test()` per row of test data. You will see `for (const c of cases) test(...)` in Part 6.

## 1.3 Asynchronous code: promises and `async`/`await`

**Concept.** Opening a page, clicking a button or calling an API takes time. JavaScript does not stop and wait; it gives you a **Promise**, an object that will hold the result later. `await` pauses your function until the promise settles. Almost every Playwright call returns a promise, so almost every line of a test starts with `await`.

**Syntax.**

```ts
async function getProduct(id: number) {     // async functions always return a Promise
  const res = await fetch(`/api/products/${id}`);
  return res.json();
}
const [a, b] = await Promise.all([getProduct(8), getProduct(1)]); // run in parallel
try { ... } catch (error) { ... } finally { ... }
```

**Code.**

@@include(basics/02-async.ts)

**Line by line.**

- `if (!res.ok) throw new Error(...)`: `fetch` does **not** fail on HTTP 404 or 500. Only network errors reject. Check the status yourself. Playwright's `request` behaves the same way.
- `Promise.all([...])` starts both requests at once and waits for both. If either fails, the whole thing fails.
- `catch (error)` receives `unknown` in strict TypeScript; `(error as Error).message` tells TypeScript what it is.
- `main()` at the bottom: this project is CommonJS, which does not allow `await` at the top level of a file. Wrapping code in `async function main()` is the usual fix.

**The most common beginner bug** is a missing `await`:

```ts
page.getByTestId('login-btn').click();   // no await: the test moves on before the click happens
await expect(page).toHaveURL(/shop/);    // fails at random
```

Turn on the ESLint rule `@typescript-eslint/no-floating-promises` in real projects; it catches this for you.

## 1.4 TypeScript: interfaces, unions, classes and generics

**Concept.** TypeScript adds types to JavaScript. Types catch mistakes before you run anything: a misspelt property, a missing argument, a `string` where a `number` belongs. Page objects (Part 6) are classes, and fixtures are typed objects, so you need these features.

**Code.**

@@include(basics/03-typescript.ts)

**Line by line.**

- `interface Product { ... salePrice?: number }`: the `?` makes a property optional.
- `type Role = 'customer' | 'seller' | ...`: a union of string literals. Passing `'buyer'` is a compile error. Great for test data such as user roles or order statuses.
- `Product & Timestamped`: an intersection has every property of both.
- `enum Priority`: a named set of values. String unions do the same job with less code; both are fine.
- `abstract class Account`: cannot be created directly; subclasses must implement `canEdit`. `BasePage` in Part 6 is abstract for the same reason.
- `constructor(public readonly username: string, protected role: Role)`: a shortcut that declares and assigns the properties. `public` is visible everywhere, `protected` only inside the class and subclasses, `private` only inside the class. `#loginCount` is private even at run time.
- `function first<T>(items: T[]): T | undefined`: a generic. `T` is filled in from the argument, so `first(['a'])` returns `string | undefined`.
- `class Repository<T extends { id: number }>`: a generic class with a constraint: `T` must have an `id`.

**Real QA example.** `VortexApi.json<T>(response, 201)` in Part 7 is a generic. The test says what shape it expects (`VortexApi.json<SellerProduct>(...)`), and from then on the editor autocompletes `created.price`, and a typo such as `created.prise` is a compile error.

## 1.5 Practical assignment: a tiny test runner

Write a program that stores test cases, runs them, and prints PASS or FAIL. This is what Playwright Test does for you, so writing a tiny one yourself shows you what a test runner is.

@@include(basics/04-assignment-runner.ts)

Run it: `npx tsx basics/04-assignment-runner.ts`. You should see a table with TC-04 failing on purpose and the line `3 passed, 1 failed`.

**Your task.**

1. Add TC-05: searching `/api/products?q=lamp` returns at least one item whose name contains "Lamp".
2. Add TC-06: `locked_user` gets HTTP 423 at `/api/login`.
3. Add a `timeoutMs` to each case and fail it if it runs longer (hint: `Promise.race` with a timer).
4. Fix TC-04 so the suite passes, then make the program exit with code 1 when any case fails (it already sets `process.exitCode`; check with `echo $?`).

## Interview questions

<details><summary>What is the difference between <code>let</code>, <code>const</code> and <code>var</code>?</summary>

`const` cannot be reassigned, `let` can; both are block-scoped (they exist only inside the `{ }` where they are declared). `var` is function-scoped and hoisted, which causes surprising bugs; do not use it in new code. Note that `const` does not freeze an object: `const user = {}; user.name = 'x'` is allowed.
</details>

<details><summary>What is the difference between <code>==</code> and <code>===</code>?</summary>

`==` converts types before comparing (`'1' == 1` is `true`), `===` does not (`'1' === 1` is `false`). Always use `===` in tests: you want to know if the API returned the string `"1"` when it should return the number `1`.
</details>

<details><summary>What is a Promise, and what does <code>await</code> do?</summary>

A Promise represents a result that is not ready yet. It is pending, then fulfilled with a value or rejected with an error. `await` pauses the current `async` function until the promise settles and gives you the value, or throws the error so `try/catch` can handle it. Other code keeps running while you wait; the thread is not blocked.
</details>

<details><summary>What happens if you forget <code>await</code> before a Playwright action?</summary>

The action starts, but the test does not wait for it. The next line may run before the click or navigation happened, which causes random failures, and an error in the action may surface as an "unhandled promise rejection" or not at all. If the test finishes first, Playwright may report that the page or browser was closed while the action was still running. The fix is to await every Playwright call and to enable the `no-floating-promises` lint rule.
</details>

<details><summary>When would you use <code>Promise.all</code> in a test?</summary>

When two things must happen at the same time. The classic case is waiting for an event that a click triggers: `const [download] = await Promise.all([page.waitForEvent('download'), button.click()])`. It is also useful to prepare data in parallel, such as creating three products through the API at once. Today many people instead start the wait first (`const p = page.waitForEvent(...)`), then click, then `await p`; it does the same thing and reads more clearly.
</details>

<details><summary>Interface or type alias: which one, and why?</summary>

Both describe the shape of an object. Interfaces can be extended and merged (declaring the same interface twice adds properties), which suits public object shapes. Type aliases can also express unions, intersections and mapped types (`'a' | 'b'`, `A & B`). Many teams use `interface` for objects and `type` for everything else. Consistency matters more than the choice.
</details>

<details><summary>What do <code>public</code>, <code>private</code>, <code>protected</code> and <code>readonly</code> mean in a page object?</summary>

`public` (the default): tests can use it, as with locators such as `loginPage.error`. `private`: only the class itself, as with a helper that builds a selector. `protected`: the class and subclasses, as with `page` in `BasePage`, which every page object needs but tests should not reach through. `readonly`: set once in the constructor, never reassigned. Locators are usually `readonly`.
</details>

<details><summary>What is a generic? Give a testing example.</summary>

A type parameter, so one function or class works with many types while keeping type safety. Example: `async function json<T>(res: APIResponse): Promise<T>`. The caller says `json<Product>(res)` and gets a `Product` back, so the editor can check `product.price`.
</details>

<details><summary>What is the difference between <code>null</code>, <code>undefined</code> and an optional property?</summary>

`undefined` means "no value was given" (a missing property, a function with no `return`). `null` is an explicit "nothing" that someone set on purpose. `prop?: string` means the property may be missing, so its type is `string | undefined`. In API tests, check which one the contract promises: `"salePrice": null` and a missing `salePrice` are different responses.
</details>

<details><summary>Why does <code>0.1 + 0.2 !== 0.3</code>, and how does it affect tests?</summary>

Numbers are binary floating point, and 0.1 cannot be stored exactly. Totals such as `3 × 38.99` may come out as `116.97000000000001`. Compare money with `toBeCloseTo(116.97, 2)`, or compare the formatted text the user sees (`$116.97`), or compute in cents.
</details>

## Assessment

- [ ] I can explain `const` vs `let`, `===` vs `==`, and `??` vs `||`.
- [ ] I can use `filter`, `map`, `find` and `reduce` on a list of products without looking anything up.
- [ ] I can write an `async` function that calls an API, checks the status and handles errors with `try/catch`.
- [ ] I know why a missing `await` causes flaky tests.
- [ ] I can write a class with a constructor, a `protected` property and an abstract method.
- [ ] I can write an interface, a union type and a generic function.
- [ ] My test runner has TC-05 and TC-06, a timeout per case, and a non-zero exit code on failure.
