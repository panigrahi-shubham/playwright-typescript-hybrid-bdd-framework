<!-- Generated from tutorial/src/01-javascript-typescript.md by build-book.ts. Edit the source, not this file. -->

# Part 1 — JavaScript and TypeScript for testers

Playwright tests are TypeScript programs. You do not need to become a software developer, but you do need to read and write the language fluently: every test uses variables, functions, objects, `async`/`await` and types, and every page object is a class. This part teaches the language from zero, with Vortex QA data in every example.

**How to use this part.** Each section has a runnable file in `vortex-practice/basics/`. Read the section, run the file, then change something and run it again: break a type on purpose and read the error. That habit teaches more than reading.

```bash
npm run basics                        # runs every file in order
npx tsx basics/06-narrowing.ts        # runs one file
npx tsc --noEmit                      # type-checks the whole project without running anything
```

Files `02` and `04` call the site's API, so start the site first (see "Start here").

## 1.0 How TypeScript works

**JavaScript** is the language browsers and Node.js run. **TypeScript** is JavaScript plus **types**: labels that say what kind of value a variable holds (`string`, `number`, a `Product`…). TypeScript itself never runs. Before code runs, the types are checked and then removed, leaving plain JavaScript.

```text
login.spec.ts ──(type check: tsc / your editor)──► errors shown while you type
              ──(types removed: tsx / Playwright)──► JavaScript ──► Node.js runs it
```

Two consequences matter in testing:

1. **Type errors do not stop a test run.** Playwright removes types without checking them. Run `npx tsc --noEmit` (our `npm run typecheck`) to see them, and do it in CI.
2. **Types do not exist at run time.** You cannot ask "is this value a `Product`?" with types alone. Checking data from an API needs a real check: a type guard (1.7) or a schema (Part 7).

**Tools.** Install Node.js 20 or newer (`node -v`) and VS Code. VS Code shows TypeScript errors as red underlines and gives autocompletion: type `page.` and it lists every method with its parameters. That autocompletion comes from the types and is the biggest everyday benefit of TypeScript.

**The project's `tsconfig.json`** controls how strict TypeScript is:

**`vortex-practice/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "skipLibCheck": true,
    "noEmit": true,
    "types": ["node"]
  },
  "include": ["**/*.ts"],
  "exclude": ["node_modules"]
}
```
| Option | Meaning |
|---|---|
| `target: ES2022` | which JavaScript features may be used (modern: `??`, `?.`, class fields, top-level features) |
| `module`, `moduleResolution` | how `import` statements are understood |
| `strict: true` | turns on all the important checks, including `strictNullChecks` (you must handle `undefined`) and `noImplicitAny` (every value needs a known type). Always keep it on |
| `esModuleInterop` | lets you write `import path from 'node:path'` for older CommonJS packages |
| `resolveJsonModule` | lets you `import users from './users.json'` with types |
| `noEmit` | only check, do not write `.js` files (Playwright and `tsx` run the `.ts` files directly) |
| `types: ["node"]` | include Node.js types (`process`, `Buffer`, `fs`) |

**Reading a compiler error.** Example:

```text
tests/ui/cart.spec.ts:12:27 - error TS2345: Argument of type 'string' is not assignable to parameter of type 'number'.
12   await product.openById('8');
                            ~~~
```

File, line and column; an error code (search "TS2345" when stuck); what was given (`string`) and what was expected (`number`). The fix here is `openById(8)`.

## 1.1 Variables, types and operators

**Concept.** A variable is a named box for a value. Tests store URLs, usernames, prices and expected messages in variables.

```ts
const site = 'Vortex QA';    // const: the box cannot be given a new value. Use it by default.
let attempts = 0;            // let: the value can change. Use only when it must.
attempts = attempts + 1;
// var: old, function-scoped, confusing. Never use it.
```

**Type annotations and inference.** You *can* write the type after a colon, but TypeScript usually **infers** it from the value:

```ts
const price: number = 38.99;     // annotated
const name = 'LED Desk Lamp';    // inferred as the literal type 'LED Desk Lamp' (const never changes)
let qty = 1;                      // inferred as number
qty = 'two';                      // ✗ error TS2322: Type 'string' is not assignable to type 'number'
```

Rule of thumb: annotate function parameters and return values and public properties; let TypeScript infer local variables.

**The basic types**

| Type | Values | Test example |
|---|---|---|
| `string` | text in `'…'`, `"…"` or `` `…` `` | `'standard_user'` |
| `number` | all numbers, whole or decimal (no separate integer type) | `38.99`, `422` |
| `boolean` | `true`, `false` | `inStock` |
| `null` | "deliberately empty" | `salePrice: null` from an API |
| `undefined` | "not set" | a missing optional field |
| `string[]` or `Array<string>` | a list | `['smoke', 'cart']` |
| `[string, number]` | a **tuple**: fixed length, fixed type per position | `['SL-HOM-008', 44]` |
| `{ id: number; name: string }` | an object with those properties | a product |
| `'GET' \| 'POST'` | a **literal union**: only these exact values | an HTTP method |
| `any` | anything, with checking switched off | avoid |
| `unknown` | anything, but you must check before using it | data from `JSON.parse` |
| `never` | no value can exist (a function that always throws) | the exhaustive check in 1.7 |
| `void` | a function returns nothing useful | `log()` |

**Operators**

| Operator | Meaning | Example |
|---|---|---|
| `+ - * / %` | arithmetic (`%` is remainder) | `qty * price` |
| `===`, `!==` | strict equal / not equal, no type conversion. Always use these | `status === 201` |
| `==`, `!=` | loose equality with conversion (`'1' == 1` is true). Never use | |
| `< <= > >=` | comparison | `price < 50` |
| `&&`, `\|\|`, `!` | and, or, not | `inStock && price < 50` |
| `??` | "use the right side if the left is `null` or `undefined`" | `process.env.BASE_URL ?? 'http://localhost:3000'` |
| `?.` | "stop and give `undefined` if the left is `null`/`undefined`" | `order?.items?.length` |
| `cond ? a : b` | ternary: inline if/else | `count === 1 ? 'item' : 'items'` |
| `` `${x}` `` | template string: put values into text | `` `/product/${id}` `` |

`||` vs `??`: `||` replaces every **falsy** value, `??` only `null` and `undefined`. With `const qty = input || 1`, an input of `0` becomes `1`, a bug. `input ?? 1` keeps the `0`.

**Truthy and falsy.** In `if (x)`, these count as false: `false`, `0`, `''` (empty string), `null`, `undefined`, `NaN`. Everything else is true, including `'0'`, `'false'`, `[]` and `{}`. An empty array is truthy: check `list.length > 0`.

**Code.**

**`vortex-practice/basics/01-language.ts`**

```ts
// Part 1, chapters 1-8: variables, types, operators, conditions, loops, functions, arrays, objects, strings.
export {}; // makes this file a module, so its names do not clash with other files
const site = 'Vortex QA';            // const: cannot be reassigned
let attempts = 0;                     // let: can change
attempts += 1;
const price: number = 38.99;
const inStock: boolean = true;
const tags: string[] = ['smoke', 'cart'];

const priceWithTax = Number((price * 1.08).toFixed(2));
const isCheap = price < 50 && inStock;          // logical AND
const status = isCheap ? 'buy' : 'wait';        // ternary

function shippingFor(subtotal: number): number {
  if (subtotal >= 100) return 0;
  else if (subtotal >= 50) return 2.99;
  return 5.99;
}
const label = (count: number) => (count === 1 ? '1 product' : `${count} products`); // arrow function

const products = [
  { id: 8, name: 'LED Desk Lamp', price: 38.99, stock: 44 },
  { id: 3, name: 'Clean Code', price: 29.5, stock: 0 },
  { id: 21, name: 'Robot Kit', price: 64, stock: 7 }
];
const available = products.filter(p => p.stock > 0);
const names = available.map(p => p.name);
const lamp = products.find(p => p.id === 8);
const total = available.reduce((sum, p) => sum + p.price, 0);
const { name, ...rest } = lamp!;                 // destructuring

for (const p of products) {
  switch (true) {
    case p.stock === 0: console.log(`${p.name}: out of stock`); break;
    case p.stock <= 5: console.log(`${p.name}: low stock`); break;
    default: console.log(`${p.name}: in stock`);
  }
}
console.log({ site, attempts, priceWithTax, status, shipping: shippingFor(total), label: label(names.length), name, rest, tags: tags.join(', ').toUpperCase() });
```
**Line by line.**

- `export {};` makes the file a **module** (1.10). Without it, TypeScript treats all files without imports as one shared script and complains when two files both declare `BASE`.
- `Number((price * 1.08).toFixed(2))`: money in JavaScript is a floating-point number, and `0.1 + 0.2` is `0.30000000000000004`. `toFixed(2)` rounds to a string with two decimals, and `Number(…)` turns it back into a number.
- `if … else if … else` in `shippingFor`: the first true condition wins, so order matters: test the most specific condition first.
- `const label = (count: number) => …`: an **arrow function** stored in a variable. Covered in detail in 1.3.
- `products.filter(…)`, `.map(…)`, `.find(…)`, `.reduce(…)`: see 1.4.
- `const { name, ...rest } = lamp!;` **destructuring**: take `name` out, put the other properties into `rest`. The `!` (non-null assertion) tells TypeScript "I know `find` did not return `undefined` here". If you are wrong, it fails at run time, so use it only when you are sure.
- `switch (true) { case p.stock === 0: … }`: a pattern for several ranges. `break` stops execution from "falling through" into the next case.
- `console.log({ site, attempts, … })`: **shorthand properties**: `{ site }` means `{ site: site }`. Printing an object labels every value.

## 1.2 Conditions and loops

```ts
if (status === 200) { … } else if (status === 404) { … } else { … }

switch (method) {                 // compares with ===
  case 'GET': … break;
  case 'POST':
  case 'PUT': … break;            // two cases sharing code
  default: …
}

for (const product of products) { … }          // values of an array: the one you will use most
for (const [index, product] of products.entries()) { … }   // with the index
for (const key in object) { … }               // keys of an object (prefer Object.keys / Object.entries)
for (let i = 0; i < 5; i++) { … }             // classic counter loop
while (!done) { … }                            // repeat while true
// inside loops: break (leave the loop), continue (skip to the next round)
```

**Where loops appear in tests**

- **Data-driven tests**: one `test()` per row: `for (const c of cases) test(\`login: ${c.title}\`, …)` (Part 3).
- **Checking every item**: `for (const name of await homePage.productNames()) expect(name).toContain('Lamp')`.
- **Not for waiting.** A `while` loop that keeps checking the page is almost always wrong in Playwright: use web-first assertions (Part 4).

## 1.3 Functions

**Concept.** A function is a named, reusable piece of code with inputs (**parameters**) and an output (**return value**). Page-object methods, fixtures, helpers and the test bodies themselves are all functions.

```ts
function add(a: number, b: number): number { return a + b; }     // declaration
const add2 = (a: number, b: number): number => a + b;            // arrow function (short form)
const square = (n: number) => n * n;                            // one expression: no braces, no return
```

Parameters should always have types; the return type can usually be inferred, but writing it documents the function and catches mistakes inside it.

**Code.**

**`vortex-practice/basics/05-functions.ts`**

```ts
// Part 1.5: functions in depth: parameters, return types, callbacks, closures, higher-order functions.
export {};

// Optional (?) and default (=) parameters. Optional ones must come after required ones.
function formatPrice(amount: number, currency = 'USD', showCode?: boolean): string {
  const text = new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
  return showCode ? `${text} (${currency})` : text;
}

// Rest parameter: any number of arguments, received as an array.
function total(...prices: number[]): number {
  return prices.reduce((sum, p) => sum + p, 0);
}

// A function TYPE: describes the shape of a function, like an interface describes an object.
type Validator = (value: string) => string | null;          // returns an error message or null
const required: Validator = value => (value.trim() ? null : 'is required');
const maxLength = (max: number): Validator => value =>        // a function that RETURNS a function
  value.length <= max ? null : `must be at most ${max} characters`;

// Callback: a function passed to another function, which calls it later.
function validate(field: string, value: string, rules: Validator[]): string[] {
  return rules.map(rule => rule(value)).filter((e): e is string => e !== null).map(e => `${field} ${e}`);
}

// Closure: the inner function remembers variables of the function that created it.
function makeCounter(prefix: string) {
  let n = 0;
  return () => `${prefix}-${String(++n).padStart(3, '0')}`;
}
const nextTestId = makeCounter('TC');

// Overloads: one function, two call signatures, one implementation.
function findUser(id: number): { id: number; name: string };
function findUser(name: string): { id: number; name: string };
function findUser(key: number | string) {
  const users = [{ id: 1, name: 'standard_user' }, { id: 2, name: 'seller_user' }];
  const user = users.find(u => (typeof key === 'number' ? u.id === key : u.name === key));
  if (!user) throw new Error(`No user ${key}`);
  return user;
}

// void: returns nothing useful. never: never returns (always throws or loops forever).
function log(message: string): void { console.log(`  · ${message}`); }
function fail(message: string): never { throw new Error(message); }

console.log(formatPrice(38.99), formatPrice(38.99, 'INR', true));
console.log('total:', total(38.99, 29.5, 64));
console.log(validate('Username', '   ', [required, maxLength(20)]));
console.log(validate('Username', 'a_very_long_username_indeed', [required, maxLength(20)]));
console.log(nextTestId(), nextTestId(), nextTestId());
console.log(findUser(2).name, findUser('standard_user').id);
log('void functions return undefined');
try { fail('stop here'); } catch (e) { console.log('caught:', (e as Error).message); }
```
**Line by line.**

- `currency = 'USD'` is a **default parameter**: used when the caller leaves it out. `showCode?: boolean` is **optional**: its type becomes `boolean | undefined`. Optional and default parameters go after required ones.
- `new Intl.NumberFormat('en-US', { style: 'currency', currency })` formats money the way a page shows it, which is useful for building expected text.
- `...prices: number[]` is a **rest parameter**: `total(1, 2, 3)` receives `[1, 2, 3]`.
- `type Validator = (value: string) => string | null;` is a **function type**. Anything with that shape can be used as a `Validator`.
- `maxLength(20)` **returns a function**. Functions are values in JavaScript: they can be stored, passed and returned. That is how Playwright's `test('title', async ({ page }) => {…})` works: you pass a function, and Playwright calls it later with fixtures.
- `.filter((e): e is string => e !== null)`: a filter that also tells TypeScript the result has no `null`s (a type guard, see 1.7).
- `makeCounter` returns a function that keeps using `n` after `makeCounter` has finished. That is a **closure**. Fixtures rely on it: the code after `await use(value)` still sees variables from before it.
- **Overloads** (`function findUser(id: number)…; function findUser(name: string)…`): two ways to call one function, each with an exact type. The last signature is the implementation and is not callable from outside.
- `void` means "returns nothing useful". `never` means "never returns": it always throws.

**`this` and arrow functions.** Inside a class method, `this` is the object. A regular `function` passed as a callback loses `this`; an arrow function keeps the `this` of where it was written. In page objects, write callbacks as arrows: `items.map(i => this.format(i))`.

## 1.4 Arrays and objects

Most test data is an **array of objects**: products, cart lines, users, test cases.

**Array methods you must know**

| Method | Returns | Example | Changes the array? |
|---|---|---|---|
| `map(fn)` | a new array with every item transformed | prices from products | no |
| `filter(fn)` | a new array with the items that pass | products in stock | no |
| `find(fn)` | the first match, or `undefined` | product with id 8 | no |
| `some(fn)` / `every(fn)` | `true`/`false` | any out of stock? all in Home? | no |
| `reduce(fn, start)` | one combined value | cart total | no |
| `includes(x)` | `true`/`false` | `roles.includes('admin')` | no |
| `indexOf(x)` / `findIndex(fn)` | position or `-1` | | no |
| `slice(a, b)` | a copy of part of the array | first 5 | no |
| `join(sep)` | a string | `tags.join(', ')` | no |
| `flat()` / `flatMap(fn)` | flattened arrays | | no |
| `sort(fn)` | the **same** array, sorted | | **yes** |
| `reverse()` | the **same** array, reversed | | **yes** |
| `push`, `pop`, `shift`, `unshift`, `splice` | add or remove | | **yes** |

**Sorting pitfalls.** `[10, 9, 1].sort()` gives `[1, 10, 9]`, because the default sort compares **text**. For numbers: `sort((a, b) => a - b)`. And `sort` changes the original array, so to check "is this list sorted?" compare with a sorted **copy**: `expect(prices).toEqual([...prices].sort((a, b) => a - b))`.

**Objects**

```ts
const product = { id: 8, name: 'LED Desk Lamp', price: 38.99 };
product.price;                               // dot access
product['price'];                            // bracket access (key in a variable: product[key])
const copy = { ...product, price: 35 };      // spread: copy and override, original unchanged
const { name, price: cost } = product;       // destructuring, with renaming
Object.keys(product);    // ['id', 'name', 'price']
Object.values(product);  // [8, 'LED Desk Lamp', 38.99]
Object.entries(product); // [['id', 8], …]
```

**Copy, don't mutate.** Test data shared between tests must not be changed by one of them. Use spread (`{ ...base, username: 'x' }`, `[...list]`) to make changed copies. `const` does not prevent changes inside an object; `Readonly<T>` and `as const` do (1.8).

**Equality.** `===` on objects compares **identity**, not content: `{ a: 1 } === { a: 1 }` is `false`. In tests use `expect(x).toEqual(y)` for content.

## 1.5 Asynchronous code: promises and `async`/`await`

**Concept.** Opening a page, clicking, or calling an API takes time. JavaScript does not stop and wait: it runs on **one thread** and keeps going. A slow operation returns a **Promise**, an object that will hold the result later. A promise is *pending*, then either *fulfilled* (with a value) or *rejected* (with an error).

`await` pauses **the current `async` function** until the promise settles, then gives you the value, or throws the error. Other work continues meanwhile. Almost every Playwright call returns a promise, so almost every line of a test starts with `await`.

```ts
async function getProduct(id: number): Promise<Product> {   // async functions always return a Promise
  const res = await fetch(`/api/products/${id}`);
  return res.json();
}
```

**Code: the basics.**

**`vortex-practice/basics/02-async.ts`**

```ts
// Part 1, chapters 9-11: promises, async/await, try/catch/finally, modules (this file imports nothing but fetch).
export {}; // makes this file a module, so its names do not clash with other files
const BASE = process.env.BASE_URL ?? 'http://localhost:3000';

function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function getProduct(id: number): Promise<{ id: number; name: string; price: number }> {
  const res = await fetch(`${BASE}/api/products/${id}`);
  if (!res.ok) throw new Error(`Product ${id}: HTTP ${res.status}`);
  return res.json() as Promise<{ id: number; name: string; price: number }>;
}

async function main() {
  console.time('two products in parallel');
  const [lamp, other] = await Promise.all([getProduct(8), getProduct(1)]); // both requests at once
  console.timeEnd('two products in parallel');
  console.log(lamp.name, other.name);

  try {
    await getProduct(999999);
  } catch (error) {
    console.log('Expected failure:', (error as Error).message);
  } finally {
    console.log('finally always runs');
  }
  await wait(100);
}
main();
```
**Line by line.**

- `if (!res.ok) throw new Error(...)`: `fetch` does **not** fail on HTTP 404 or 500; only network errors reject. Check the status yourself. Playwright's `request` behaves the same way.
- `Promise.all([...])` starts both requests at once and waits for both. If either fails, the whole thing fails.
- `catch (error)`: in strict TypeScript, `error` has type `unknown`, because anything can be thrown. `(error as Error).message` tells TypeScript what you expect.
- `finally` runs whether the `try` succeeded or failed: the place to clean up.
- `main()` at the bottom: this project is CommonJS (1.10), which does not allow `await` at the top level of a file. Wrapping code in `async function main()` is the usual fix.

**Code: in depth.**

**`vortex-practice/basics/09-async-deep.ts`**

```ts
// Part 1.9: asynchronous code in depth: the event loop, sequential vs parallel, allSettled, race, retry.
export {};
const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

// 1) Order of execution: synchronous code first, then promise callbacks (microtasks), then timers.
async function eventLoopDemo() {
  const order: string[] = [];
  setTimeout(() => order.push('timer'), 0);
  Promise.resolve().then(() => order.push('promise'));
  order.push('sync');
  await sleep(10);
  console.log('order:', order.join(' → '));            // sync → promise → timer
}

// A fake API call that takes `ms` and fails when asked to.
async function fakeCall(name: string, ms: number, fail = false): Promise<string> {
  await sleep(ms);
  if (fail) throw new Error(`${name} failed`);
  return `${name} ok`;
}

async function main() {
  await eventLoopDemo();

  // 2) Sequential: each await waits for the previous one. 3 × 100 ms ≈ 300 ms.
  let t = Date.now();
  for (const n of ['a', 'b', 'c']) await fakeCall(n, 100);
  console.log(`sequential: ${Date.now() - t} ms`);

  // 3) Parallel: start all, then wait for all. ≈ 100 ms.
  t = Date.now();
  await Promise.all(['a', 'b', 'c'].map(n => fakeCall(n, 100)));
  console.log(`parallel:   ${Date.now() - t} ms`);

  // 4) Promise.all fails fast on the first error; allSettled reports every result.
  try { await Promise.all([fakeCall('x', 20), fakeCall('y', 10, true)]); }
  catch (e) { console.log('all  →', (e as Error).message); }
  const settled = await Promise.allSettled([fakeCall('x', 20), fakeCall('y', 10, true)]);
  console.log('allSettled →', settled.map(s => (s.status === 'fulfilled' ? s.value : `rejected: ${s.reason.message}`)));

  // 5) race: a timeout wrapper. Whichever settles first wins.
  const withTimeout = <T>(p: Promise<T>, ms: number) =>
    Promise.race([p, sleep(ms).then(() => { throw new Error(`timed out after ${ms} ms`); })]);
  console.log('race →', await withTimeout(fakeCall('fast', 20), 100));
  await withTimeout(fakeCall('slow', 200), 50).catch(e => console.log('race →', e.message));

  // 6) A generic retry with backoff. (In Playwright tests prefer expect.poll / toPass, Part 4.)
  let attempts = 0;
  async function retry<T>(fn: () => Promise<T>, times: number, delayMs = 20): Promise<T> {
    for (let i = 1; ; i++) {
      try { return await fn(); }
      catch (e) { if (i >= times) throw e; await sleep(delayMs * i); }
    }
  }
  const result = await retry(() => fakeCall('flaky', 5, ++attempts < 3), 5);
  console.log(`retry → ${result} after ${attempts} attempts`);

  // 7) The classic bug: forEach does not wait for async callbacks.
  const done: string[] = [];
  ['p', 'q'].forEach(async n => { done.push(await fakeCall(n, 10)); });
  console.log('forEach finished with', done.length, 'results (expected 2!)');
  await sleep(30);
  console.log('…and later it has', done.length, '— use for…of or Promise.all instead');
}
main();
```
**Line by line.**

- **The event loop** (`sync → promise → timer`): synchronous code always finishes first; then promise callbacks (**microtasks**); then timers. You rarely need this, but it explains why code after an un-awaited call runs "too early".
- **Sequential vs parallel**: `await` inside a `for…of` runs one call after another (300 ms). `Promise.all(list.map(...))` starts all of them together (100 ms). Use parallel for independent setup, such as creating three products through the API.
- **`Promise.all` vs `Promise.allSettled`**: `all` rejects as soon as one fails; `allSettled` waits for all and tells you each outcome. Use `allSettled` for cleanup, where one failed delete must not stop the others.
- **`Promise.race`**: the first to settle wins. Combined with a timer it gives a timeout.
- **`retry`**: a generic retry with growing delay (`delayMs * i`). In Playwright tests, prefer the built-in `expect.poll` and `toPass` (Part 4); this is how they work inside.
- **`forEach` with `async`** does not wait: it starts the callbacks and returns immediately, so `done` is still empty. Use `for…of` with `await`, or `Promise.all` with `map`.

**The most common beginner bug** is a missing `await`:

```ts
page.getByTestId('login-btn').click();   // no await: the test moves on before the click happens
await expect(page).toHaveURL(/shop/);    // fails at random
```

Add the ESLint rule `@typescript-eslint/no-floating-promises` in real projects; it catches this for you.

## 1.6 Interfaces, types, classes and generics

**Concept.** TypeScript checks that every value has the shape you said it has. You describe shapes with **interfaces** and **type aliases**, group data and behaviour with **classes** (every page object is a class), and write reusable typed code with **generics**.

**Code.**

**`vortex-practice/basics/03-typescript.ts`**

```ts
// Part 1, chapters 12-22: classes, interfaces, unions, enums, generics, access modifiers.
export {}; // makes this file a module, so its names do not clash with other files
interface Product { id: number; name: string; price: number; salePrice?: number }   // optional property
type Role = 'customer' | 'seller' | 'support' | 'admin';                             // union type
type Timestamped = { createdAt: Date };
type ProductRecord = Product & Timestamped;                                          // intersection

enum Priority { Low = 'low', Medium = 'medium', High = 'high' }

abstract class Account {
  constructor(public readonly username: string, protected role: Role) {}
  abstract canEdit(product: { sellerId: string }): boolean;
  describe(): string { return `${this.username} (${this.role})`; }
}
class Seller extends Account {
  #loginCount = 0;                                    // truly private field
  constructor(username: string) { super(username, 'seller'); }
  canEdit(product: { sellerId: string }) { return product.sellerId === this.username; }
  login() { this.#loginCount++; return this.#loginCount; }
}

function first<T>(items: T[]): T | undefined { return items[0]; }                // generic function
class Repository<T extends { id: number }> {                                       // generic class
  private items = new Map<number, T>();
  save(item: T) { this.items.set(item.id, item); return item; }
  get(id: number): T | undefined { return this.items.get(id); }
}

const seller = new Seller('seller_user');
const repo = new Repository<ProductRecord>();
repo.save({ id: 8, name: 'LED Desk Lamp', price: 38.99, createdAt: new Date() });
console.log(seller.describe(), seller.canEdit({ sellerId: 'seller_two' }), seller.login());
console.log(first(['a', 'b']), repo.get(8)?.name, Priority.High);
```
**Line by line.**

- `interface Product { …; salePrice?: number }`: the `?` makes a property optional, so its type is `number | undefined`.
- `type Role = 'customer' | 'seller' | …`: a union of string literals. Passing `'buyer'` is a compile error. Ideal for roles, order statuses and HTTP methods.
- `Product & Timestamped`: an **intersection** has every property of both.
- `enum Priority`: a named set of values. A string union does the same with less code; many teams prefer unions or `as const` (1.8).
- `abstract class Account`: cannot be created with `new`; subclasses must implement `canEdit`. `BasePage` in Part 6 is abstract for the same reason: every page must say which URL it opens.
- `constructor(public readonly username: string, protected role: Role)`: **parameter properties**, a shortcut that declares and assigns properties in one line.
- **Access modifiers**: `public` (default) is visible everywhere; `protected` only inside the class and subclasses; `private` only inside the class. These are checked by TypeScript only. `#loginCount` is private in JavaScript itself, even at run time.
- `readonly`: can be set in the constructor, never changed afterwards. Page-object locators are usually `readonly`.
- `class Seller extends Account` and `super(username, 'seller')`: **inheritance**. The subclass must call `super(...)` before using `this`.
- `function first<T>(items: T[]): T | undefined`: a **generic**. `T` is a type parameter filled in from the argument: `first(['a'])` returns `string | undefined`, `first([1])` returns `number | undefined`.
- `class Repository<T extends { id: number }>`: a generic class with a **constraint**: `T` can be any type, as long as it has a numeric `id`.

**Interface or type?** Both describe objects. Interfaces can be extended (`interface Seller extends User`) and are merged if declared twice; type aliases can also express unions, intersections, tuples and mapped types. A common convention: `interface` for object shapes, `type` for everything else.

**Structural typing.** TypeScript compares **shapes**, not names: any object with `id`, `name` and `price` of the right types *is* a `Product`, even if nobody declared it as one. That is why a plain object literal can be passed where an interface is expected.

**Class features you will meet in page objects**

```ts
export class CartPage extends BasePage implements HasPath {    // implements: promise to match an interface
  static readonly PATH = '/cart';                              // static: belongs to the class, not each object
  private cachedTotal?: number;
  constructor(page: Page) { super(page); }
  get isEmpty(): Promise<boolean> {                            // getter: used like a property
    return this.page.getByTestId('cart-empty').isVisible();
  }
}
```

Prefer **composition** for shared components: a `Header` object used by many pages (`this.header = new Header(page)`) instead of very deep inheritance.

## 1.7 Union types and narrowing

**Concept.** A value with a union type (`string | number`, `Product | undefined`, an API result that can be success *or* error) must be **narrowed** before you use the parts specific to one member. Narrowing is TypeScript following your `if`s and `switch`es: after `if (typeof x === 'string')`, it knows `x` is a string.

**Code.**

**`vortex-practice/basics/06-narrowing.ts`**

```ts
// Part 1.6: union types and narrowing: how TypeScript knows which type you have at each line.
export {};

// typeof narrowing on primitives
function describe(value: string | number | boolean): string {
  if (typeof value === 'string') return `text of length ${value.length}`;   // here value: string
  if (typeof value === 'number') return `number ${value.toFixed(2)}`;       // here value: number
  return value ? 'yes' : 'no';                                              // here value: boolean
}

// Truthiness and null checks
function greet(name?: string | null): string {
  if (!name) return 'Hello, guest';          // covers undefined, null and ''
  return `Hello, ${name.toUpperCase()}`;      // name: string
}

// Discriminated union: every member has the same literal property ("kind"), with different values.
type ApiResult =
  | { kind: 'ok'; status: 200 | 201; body: { id: number } }
  | { kind: 'validation'; status: 422; fields: Record<string, string> }
  | { kind: 'error'; status: number; message: string };

function explain(r: ApiResult): string {
  switch (r.kind) {
    case 'ok': return `created/read id ${r.body.id}`;
    case 'validation': return `invalid fields: ${Object.keys(r.fields).join(', ')}`;
    case 'error': return `HTTP ${r.status}: ${r.message}`;
    default: {
      const unreachable: never = r;            // compile error here if a new kind is added and not handled
      return unreachable;
    }
  }
}

// "in" narrowing and instanceof narrowing
type Shopper = { username: string; cart: number[] };
type Seller = { username: string; store: string };
function home(u: Shopper | Seller): string {
  return 'store' in u ? `/seller (${u.store})` : `/shop (${u.cart.length} in cart)`;
}
function messageOf(e: unknown): string {
  if (e instanceof Error) return e.message;     // e: Error
  if (typeof e === 'string') return e;
  return JSON.stringify(e);
}

// A user-defined type guard: "value is Product" teaches TypeScript your own check.
interface Product { id: number; name: string; price: number }
function isProduct(value: unknown): value is Product {
  return typeof value === 'object' && value !== null
    && typeof (value as Product).id === 'number'
    && typeof (value as Product).name === 'string'
    && typeof (value as Product).price === 'number';
}

// unknown vs any: unknown forces you to check before use; any switches type checking off.
const fromApi: unknown = JSON.parse('{"id":8,"name":"LED Desk Lamp","price":38.99}');
if (isProduct(fromApi)) console.log('guarded:', fromApi.name, fromApi.price);

console.log(describe('lamp'), '|', describe(38.987), '|', describe(false));
console.log(greet(), '|', greet(''), '|', greet('asha'));
console.log(explain({ kind: 'ok', status: 201, body: { id: 42 } }));
console.log(explain({ kind: 'validation', status: 422, fields: { price: 'required', sku: 'required' } }));
console.log(explain({ kind: 'error', status: 403, message: 'not_owner' }));
console.log(home({ username: 'standard_user', cart: [8, 8] }), '|', home({ username: 'seller_user', store: 'Keyhaus Store' }));
console.log(messageOf(new Error('boom')), '|', messageOf('plain text'), '|', messageOf({ code: 42 }));
```
**Line by line.**

- `typeof value === 'string'`: narrows primitives (`'string'`, `'number'`, `'boolean'`, `'undefined'`, `'object'`, `'function'`). Note `typeof null === 'object'`, a famous JavaScript quirk.
- `if (!name)`: truthiness narrowing removes `null`, `undefined` and `''` in one check.
- **Discriminated union** `ApiResult`: every member has a `kind` property with a different literal value. A `switch (r.kind)` narrows to exactly one member in each `case`, so `r.fields` is only reachable when `kind` is `'validation'`. This is the cleanest way to model API responses in typed test helpers.
- `const unreachable: never = r;` in `default`: the **exhaustive check**. If someone adds a fourth kind and forgets a `case`, this line stops compiling.
- `'store' in u`: narrows by the presence of a property. `e instanceof Error`: narrows to a class.
- `function isProduct(value: unknown): value is Product`: a **user-defined type guard**. The `value is Product` return type means "if this returns true, treat the value as a `Product`". Use it to check data from outside (APIs, files) before trusting it. For larger shapes use a schema library such as Zod (Part 7), which does the same thing with less code.
- `unknown` vs `any`: `JSON.parse` returns `any`, and `any` lets you write `fromApi.nmae` without complaint. Typing it as `unknown` forces a check first.

## 1.8 Type tools: `keyof`, utility types, `as const`, `satisfies`

**Concept.** You rarely write every type by hand. TypeScript can **derive** new types from existing ones, so that when `Product` changes, everything built from it changes too.

**Code.**

**`vortex-practice/basics/07-type-tools.ts`**

```ts
// Part 1.7: tools that build new types from existing ones: keyof, typeof, utility types, as const, satisfies.
export {};

interface Product { id: number; sku: string; name: string; price: number; stock: number; category: string }

type ProductKey = keyof Product;                         // 'id' | 'sku' | 'name' | 'price' | 'stock' | 'category'
type NewProduct = Omit<Product, 'id'>;                   // what you POST: everything except the server's id
type ProductPatch = Partial<Pick<Product, 'price' | 'stock' | 'name'>>;   // what you PATCH: some fields, all optional
type PriceList = Record<string, number>;                 // { [sku: string]: number }
type FrozenProduct = Readonly<Product>;                  // no property can be reassigned

// Indexed access: the type of one property.
type Price = Product['price'];                           // number

// as const: keep literal values and make everything readonly. Great for fixed test data.
const ROLES = ['customer', 'seller', 'support', 'admin'] as const;
type Role = (typeof ROLES)[number];                      // 'customer' | 'seller' | 'support' | 'admin'

// satisfies: check a value against a type but keep its exact, narrower type.
const TEST_CARDS = {
  success: '4242 4242 4242 4242',
  declined: '4000 0000 0000 0002'
} satisfies Record<string, string>;
type CardName = keyof typeof TEST_CARDS;                 // 'success' | 'declined' (Record alone would give string)

// Types that come from functions
function makeOrder(items: number[]) { return { id: `ORD-${items.length}`, items, createdAt: new Date() }; }
type Order = ReturnType<typeof makeOrder>;
type MakeOrderArgs = Parameters<typeof makeOrder>;       // [items: number[]]
async function loadProduct(): Promise<Product> { return { id: 8, sku: 'SL-HOM-008', name: 'LED Desk Lamp', price: 38.99, stock: 44, category: 'Home' }; }
type Loaded = Awaited<ReturnType<typeof loadProduct>>;   // Product (the Promise is unwrapped)

// A generic function that uses keyof: read any property with the right type.
function pluck<T, K extends keyof T>(items: T[], key: K): T[K][] {
  return items.map(item => item[key]);
}

// Mapped type: build a type by looping over keys.
type Checks<T> = { [K in keyof T]: (value: T[K]) => boolean };
const productChecks: Partial<Checks<Product>> = {
  price: p => p >= 0,
  sku: s => /^[A-Z]{2,}-[A-Z0-9-]+$/.test(s)
};

async function main() {
  const lamp: Loaded = await loadProduct();
  const create: NewProduct = { sku: 'TUT-1', name: 'Desk Mat', price: 25, stock: 20, category: 'Home' };
  const patch: ProductPatch = { price: 19.5 };
  const prices: PriceList = { 'SL-HOM-008': 38.99 };
  const frozen: FrozenProduct = lamp;
  // frozen.price = 1;          // ✗ error: Cannot assign to 'price' because it is a read-only property
  const role: Role = 'seller';
  const card: CardName = 'declined';
  const order: Order = makeOrder([8, 8]);
  const args: MakeOrderArgs = [[1, 2]];
  const price: Price = frozen.price;

  console.log({ create, patch, prices, role, card: TEST_CARDS[card], orderId: order.id, args, price });
  console.log('names:', pluck([lamp, { ...lamp, id: 9, name: 'Lamp Shade' }], 'name'));
  console.log('checks:', productChecks.price!(lamp.price), productChecks.sku!(lamp.sku), productChecks.sku!('bad sku'));
  const keys: ProductKey[] = ['price', 'stock'];
  console.log('keys:', keys.join(', '), '| roles:', ROLES.join(', '));
}
main();
```
**Line by line.**

| Tool | Result | Use in tests |
|---|---|---|
| `keyof Product` | union of property names | a function that reads any field: `pluck(items, 'name')` |
| `Omit<Product, 'id'>` | everything except `id` | the body you POST (the server creates the id) |
| `Pick<Product, 'price' \| 'stock'>` | only those properties | |
| `Partial<T>` | every property optional | the body of a PATCH |
| `Required<T>` | every property required | |
| `Readonly<T>` | no property can be reassigned | shared test data |
| `Record<K, V>` | an object with keys `K` and values `V` | `Record<string, number>` price lists, error `fields` |
| `Product['price']` | the type of one property | |
| `ReturnType<typeof fn>` | what a function returns | type of a helper's result without repeating it |
| `Parameters<typeof fn>` | a tuple of a function's parameters | |
| `Awaited<P>` | what a promise resolves to | `Awaited<ReturnType<typeof loadProduct>>` |
| `typeof value` (in a type position) | the type of a variable | `keyof typeof TEST_CARDS` |

- `as const`: keeps literal values (`'seller'` instead of `string`) and makes everything `readonly`. `(typeof ROLES)[number]` then turns the array into a union of its values. Data and type stay in sync automatically.
- `satisfies Record<string, string>`: checks that `TEST_CARDS` fits the type **without widening it**, so `keyof typeof TEST_CARDS` is still `'success' | 'declined'`. With `const TEST_CARDS: Record<string, string> = …` the keys would be just `string`, and a typo such as `TEST_CARDS.decline` would compile.
- `type Checks<T> = { [K in keyof T]: … }`: a **mapped type** loops over the keys of `T`. Utility types like `Partial` are built this way.

## 1.9 Errors and the everyday toolbox

**Code.**

**`vortex-practice/basics/08-errors-collections.ts`**

```ts
// Part 1.8: errors, Map/Set, strings, regular expressions, dates and JSON: the everyday toolbox of test code.
export {};

// Custom error classes carry extra data and can be told apart with instanceof.
class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}
function checkStatus(status: number, body: { error?: string; code?: string }): void {
  if (status >= 400) throw new ApiError(status, body.code ?? 'unknown', body.error ?? `HTTP ${status}`);
}
try {
  checkStatus(403, { error: 'You do not own this product', code: 'not_owner' });
} catch (e) {
  if (e instanceof ApiError && e.status === 403) console.log(`${e.name} ${e.status} ${e.code}: ${e.message}`);
  else throw e;                           // never swallow errors you did not expect
}

// Map: key → value with any key type, keeps insertion order. Set: unique values.
const stockBySku = new Map<string, number>([['SL-HOM-008', 44], ['SL-TOY-021', 7]]);
stockBySku.set('SL-BOO-003', 0);
const outOfStock = [...stockBySku].filter(([, stock]) => stock === 0).map(([sku]) => sku);
const categories = new Set(['Home', 'Books', 'Home', 'Toys', 'Books']);
console.log('size', stockBySku.size, 'has lamp?', stockBySku.has('SL-HOM-008'), 'out of stock:', outOfStock, 'categories:', [...categories]);

// Strings
const priceText = '  Price: $1,234.50 ';
const amount = Number(priceText.replace(/[^0-9.]/g, ''));                 // 1234.5
console.log(amount, '|', 'led desk lamp'.split(' ').map(w => w[0].toUpperCase() + w.slice(1)).join(' '),
  '|', 'SL-HOM-008'.startsWith('SL-'), '|', 'Order ORD-7'.includes('ORD-'), '|', 'x'.padEnd(3, '.'), '|', priceText.trim());

// Regular expressions: test, match with groups, replace
const orderLine = 'Order ORD-20261215-0042 placed for $116.97';
const m = orderLine.match(/ORD-(\d{8})-(\d{4}).*\$(\d+\.\d{2})/);
if (m) { const [, date, seq, total] = m; console.log({ date, seq, total: Number(total) }); }
console.log(/^[\w.+-]+@[\w-]+\.[\w.]+$/.test('asha@example.test'), /^\d{6}$/.test('50008'));

// Dates: always be explicit about time zones in tests.
const placed = new Date('2026-12-15T10:30:00Z');
const delivery = new Date(placed.getTime() + 3 * 24 * 60 * 60 * 1000);   // + 3 days
console.log(placed.toISOString(), '→', delivery.toISOString().slice(0, 10),
  '|', delivery.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }));

// JSON: parse gives `any`, so give it a type (and validate it in real tests, Part 7).
interface CartLine { productId: number; qty: number }
const parsed = JSON.parse('[{"productId":8,"qty":3}]') as CartLine[];
console.log(JSON.stringify({ lines: parsed, count: parsed.length }), '|', JSON.stringify(parsed[0], null, 2).split('\n').length, 'lines when pretty');

// Spread and destructuring with defaults: copy and change without mutating the original
const base = { username: 'standard_user', role: 'customer', locale: 'en-IN' };
const seller = { ...base, username: 'seller_user', role: 'seller' };
const { locale = 'en-US', timezone = 'Asia/Kolkata' } = base as typeof base & { timezone?: string };
console.log(base.username, seller.username, locale, timezone);
```
**Line by line.**

- `class ApiError extends Error`: a **custom error** with extra fields (`status`, `code`). Setting `this.name` makes it print nicely. `instanceof ApiError` tells your own errors apart from unexpected ones.
- `else throw e;`: **re-throw** errors you did not expect. A `catch` that swallows everything hides real failures; in tests that means a test that passes when it should fail.
- `Map` stores key–value pairs with any key type and keeps insertion order; `.has`, `.get`, `.set`, `.size`. `[...map]` gives `[key, value]` pairs. `Set` keeps unique values: `new Set(list)` removes duplicates, and `set.size !== list.length` detects them, a handy check for duplicate products in a grid.
- **Strings**: `replace(/[^0-9.]/g, '')` keeps only digits and dots, turning `"$1,234.50"` into `1234.5`. `trim`, `split`, `startsWith`, `includes`, `padStart`/`padEnd`, `toUpperCase`, `slice` cover most needs.
- **Regular expressions**: `/ORD-(\d{8})-(\d{4})/` has **groups** in parentheses; `match` returns them, and destructuring (`const [, date, seq] = m`) names them. `\d` is a digit, `\w` a letter, digit or underscore, `{8}` means exactly 8, `^` and `$` mark start and end, `i` ignores case, `g` finds all matches. Playwright accepts regexes almost everywhere text is expected: `toHaveURL(/\/checkout\/review$/)`, `getByRole('button', { name: /place order/i })`.
- **Dates**: `new Date('2026-12-15T10:30:00Z')` (the `Z` means UTC). Add time in milliseconds. Format with `toISOString()` (machine) or `toLocaleDateString(locale, options)` (what users see). Always set `timeZone` when you build expected text, or the test passes in India and fails on a CI server in the US.
- **JSON**: `JSON.parse` turns text into objects (`any`, so type or validate it); `JSON.stringify(value, null, 2)` turns objects into readable text, useful for attachments and logs.
- **Spread with defaults**: `{ ...base, username: 'seller_user' }` copies and overrides; `const { locale = 'en-US' } = obj` uses a default when the property is missing.

## 1.10 Modules: `import` and `export`

Every file with an `import` or `export` is a **module**: its variables are private unless exported.

```ts
// utils/TestData.ts
export const TestData = { … };            // named export
export type UserKey = …;                  // types can be exported too
export default class Logger { … }         // default export (one per file)

// tests/ui/login.spec.ts
import { TestData, type UserKey } from '../../utils/TestData';   // named imports; `type` = only a type
import Logger from '../../utils/Logger';                        // default import: you choose the name
import * as fs from 'node:fs/promises';                          // everything, as one object
import users from '../../test-data/users.json';                  // JSON, typed (resolveJsonModule)
```

- Paths starting with `./` or `../` are your files, relative to the current file. Others (`'@playwright/test'`, `'zod'`) are packages from `node_modules`. `node:` marks Node.js built-ins.
- **Prefer named exports**: names stay consistent across files and editors can auto-import them.
- **CommonJS vs ES modules.** Node.js has two module systems. CommonJS (`require`, `module.exports`) is the older one; ES modules (`import`/`export`, `"type": "module"` in `package.json`) are the standard. You write `import` in both cases with TypeScript, but some details differ: this practice project is CommonJS, so it uses `__dirname` and wraps top-level `await` in `main()`. In an ESM project you would use `import.meta.dirname` and could `await` at the top level. Playwright supports both.

## 1.11 Common TypeScript errors and fixes

| Error | Typical cause | Fix |
|---|---|---|
| TS2322 `Type 'X' is not assignable to type 'Y'` | wrong value type | fix the value, or widen the type deliberately |
| TS2345 `Argument of type 'X' is not assignable to parameter of type 'Y'` | wrong argument | `openById(8)` not `openById('8')` |
| TS2339 `Property 'x' does not exist on type 'Y'` | typo, or the union is not narrowed | fix spelling; narrow with `if`/`in`/`switch` first |
| TS18048 `'x' is possibly 'undefined'` | `find`, optional properties, `Map.get` | check `if (!x) throw …`, use `?.`, or a default with `??` |
| TS7006 `Parameter 'x' implicitly has an 'any' type` | missing parameter type | add `: Type` |
| TS2451 `Cannot redeclare block-scoped variable` | two script files without imports/exports | add `export {}` |
| TS1378 `Top-level 'await' expressions are only allowed when…` | `await` outside a function in CommonJS | wrap in `async function main()` |
| TS2307 `Cannot find module 'x'` | package not installed or wrong path | `npm i x`; check `../` levels |
| TS2554 `Expected 2 arguments, but got 1` | missing argument | pass it, or make the parameter optional |
| TS2741 `Property 'x' is missing in type …` | object literal lacks a required property | add it, or use `Partial<T>` where that is intended |

## 1.12 TypeScript in Playwright tests

Everything above shows up in a test. Here is one annotated example:

```ts
import { test, expect, type Page } from '@playwright/test';        // named imports + a type import

type Card = { number: string; label: 'success' | 'declined' };      // literal union
const CARDS = [
  { number: '4242 4242 4242 4242', label: 'success' },
  { number: '4000 0000 0000 0002', label: 'declined' }
] as const satisfies readonly Card[];                               // as const + satisfies

async function pay(page: Page, card: Card): Promise<void> {         // typed helper, returns a promise
  await page.getByLabel('Card number', { exact: true }).fill(card.number);
}

for (const card of CARDS) {                                         // data-driven loop
  test(`checkout with the ${card.label} card`, async ({ page }) => {   // arrow function + destructured fixture
    await page.goto('/checkout/payment');                         // (a sketch: the real flow fills the address first)
    await pay(page, card);                                          // every Playwright call is awaited
    const outcome = card.label === 'success'                         // narrowing on a literal
      ? page.getByTestId('order-confirmation')
      : page.getByTestId('payment-error');
    await expect(outcome).toBeVisible();
  });
}
```

`Page`, `Locator`, `APIRequestContext`, `APIResponse`, `TestInfo` and `BrowserContext` are the Playwright types you will import most. Hover over anything in VS Code to see its type.

## 1.13 Practical assignment: a tiny test runner

Write a program that stores test cases, runs them, and prints PASS or FAIL. This is what Playwright Test does for you, so writing a tiny one yourself shows you what a test runner is.

**`vortex-practice/basics/04-assignment-runner.ts`**

```ts
// Part 1 practical assignment: store test cases, run validations, print PASS/FAIL.
export {}; // makes this file a module, so its names do not clash with other files
// This is a tiny test runner. Playwright Test does the same job, with far more features.
const BASE = process.env.BASE_URL ?? 'http://localhost:3000';

interface TestCase { id: string; title: string; run: () => Promise<void> }
interface Result { id: string; title: string; status: 'PASS' | 'FAIL'; ms: number; error?: string }

function assertEqual<T>(actual: T, expected: T, what: string): void {
  if (actual !== expected) throw new Error(`${what}: expected ${String(expected)}, got ${String(actual)}`);
}

const cases: TestCase[] = [
  { id: 'TC-01', title: 'Products API answers 200', run: async () => {
    const res = await fetch(`${BASE}/api/products?limit=1`);
    assertEqual(res.status, 200, 'status');
  } },
  { id: 'TC-02', title: 'Product 8 is the LED Desk Lamp', run: async () => {
    const p = await (await fetch(`${BASE}/api/products/8`)).json();
    assertEqual(p.name, 'LED Desk Lamp', 'name');
  } },
  { id: 'TC-03', title: 'Wrong password is rejected with 401', run: async () => {
    const res = await fetch(`${BASE}/api/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'standard_user', password: 'nope' }) });
    assertEqual(res.status, 401, 'status');
  } },
  { id: 'TC-04', title: 'Deliberately failing case (shows a FAIL)', run: async () => {
    const p = await (await fetch(`${BASE}/api/products/8`)).json();
    assertEqual(p.price, 1, 'price');
  } }
];

async function runAll(): Promise<void> {
  const results: Result[] = [];
  for (const tc of cases) {
    const start = Date.now();
    try {
      await tc.run();
      results.push({ id: tc.id, title: tc.title, status: 'PASS', ms: Date.now() - start });
    } catch (e) {
      results.push({ id: tc.id, title: tc.title, status: 'FAIL', ms: Date.now() - start, error: (e as Error).message });
    }
  }
  console.table(results);
  const failed = results.filter(r => r.status === 'FAIL').length;
  console.log(`${results.length - failed} passed, ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
}
runAll();
```
Run it: `npx tsx basics/04-assignment-runner.ts`. You should see a table with TC-04 failing on purpose and the line `3 passed, 1 failed`.

**Your tasks.**

1. Add TC-05: searching `/api/products?q=lamp` returns at least one item whose name contains "Lamp".
2. Add TC-06: `locked_user` gets HTTP 423 at `/api/login`.
3. Add a `timeoutMs` to each case and fail it if it runs longer (use the `withTimeout` idea from `09-async-deep.ts`).
4. Change the result type to a discriminated union (`{ status: 'PASS' } | { status: 'FAIL'; error: string }`) and print failures with a `switch`.
5. Add tags (`tags: ('smoke' | 'api')[]`) and a command-line filter: `npx tsx basics/04-assignment-runner.ts smoke`.
6. Run the independent cases in parallel with `Promise.allSettled` and compare the time.
7. Fix TC-04 so the suite passes, and check the exit code with `echo $?`.

**More exercises**

- Write `type OrderStatus = 'placed' | 'packed' | 'shipped' | 'delivered' | 'cancelled'` and a function `nextStatus(s)` with an exhaustive `switch`.
- Write a generic `groupBy<T, K extends keyof T>(items: T[], key: K): Map<T[K], T[]>` and group the catalogue by category.
- Parse `"Arrives by Fri, 18 Dec"` with a regex into a day and a month.
- Write a type guard `isApiError(x): x is { error: string; code?: string }`.
- Model the seller product as an interface, then derive `NewSellerProduct` and `SellerProductPatch` with utility types.

## Interview questions

<details><summary>What is the difference between JavaScript and TypeScript?</summary>

TypeScript is JavaScript with a static type system. Types are checked by the compiler (or the editor) before the code runs, and then removed; Node.js and browsers run the resulting JavaScript. Benefits: errors found while typing, autocompletion, safe refactoring and self-documenting code. Types do not exist at run time, so external data still needs run-time validation.
</details>

<details><summary>What is the difference between <code>let</code>, <code>const</code> and <code>var</code>?</summary>

`const` cannot be reassigned, `let` can; both are block-scoped (they exist only inside the `{ }` where they are declared). `var` is function-scoped and hoisted, which causes surprising bugs; do not use it in new code. `const` does not freeze an object: `const user = {}; user.name = 'x'` is allowed.
</details>

<details><summary>What is the difference between <code>==</code> and <code>===</code>?</summary>

`==` converts types before comparing (`'1' == 1` is `true`), `===` does not (`'1' === 1` is `false`). Always use `===` in tests: you want to know if the API returned the string `"1"` when it should return the number `1`.
</details>

<details><summary>What is the difference between <code>any</code> and <code>unknown</code>?</summary>

Both accept any value. `any` switches type checking off, so any property access or call compiles, even wrong ones. `unknown` makes you narrow the value (with `typeof`, `instanceof`, a type guard or a schema) before using it. Use `unknown` for data from outside: API responses, `JSON.parse`, caught errors.
</details>

<details><summary>What is <code>never</code> used for?</summary>

It is the type with no values. Functions that always throw return `never`, and it powers exhaustive checks: assigning a value to `never` in a `switch`'s `default` makes the compiler complain if a case is missing.
</details>

<details><summary>What is type narrowing? Name four ways to narrow.</summary>

TypeScript refining a union to a more specific type based on control flow. Ways: `typeof` checks, truthiness checks, equality checks on a discriminant property (`switch (r.kind)`), the `in` operator, `instanceof`, and user-defined type guards (`x is T`).
</details>

<details><summary>What is a discriminated union and why is it useful for API responses?</summary>

A union where every member has a common property with a distinct literal value (`kind: 'ok' | 'validation' | 'error'`). A `switch` on that property narrows to exactly one member, so you can only read `fields` on a validation error, and an exhaustive check catches unhandled cases. It models "success or one of several errors" precisely.
</details>

<details><summary>What is a type guard?</summary>

A function whose return type is `value is T`. When it returns `true`, TypeScript treats the value as `T` in that branch. It is how you safely turn `unknown` data into typed data after checking it at run time.
</details>

<details><summary>Explain <code>Partial</code>, <code>Pick</code>, <code>Omit</code> and <code>Record</code> with a testing example.</summary>

`Partial<Product>` makes all fields optional (a PATCH body). `Pick<Product, 'price' | 'stock'>` keeps only some fields. `Omit<Product, 'id'>` removes fields (a create body without the server-generated id). `Record<string, string>` is an object with string keys and string values (validation errors per field). They keep request and response types derived from one source, so a change to `Product` flows everywhere.
</details>

<details><summary>What do <code>as const</code> and <code>satisfies</code> do?</summary>

`as const` makes a value deeply `readonly` and keeps its literal types, so an array of role names can become a union type. `satisfies` checks that a value matches a type without changing the value's inferred type, so you get validation and still keep exact keys and literals.
</details>

<details><summary>Enum or string union?</summary>

Both restrict values to a fixed set. Enums generate JavaScript objects and have some quirks (numeric enums accept any number). String literal unions, or `as const` objects with a derived union, have no run-time cost and work naturally with JSON data from APIs. Many teams prefer unions; consistency within a codebase matters most.
</details>

<details><summary>Interface or type alias: which one, and why?</summary>

Both describe object shapes. Interfaces can be extended and are merged when declared twice, which suits public object shapes. Type aliases also express unions, intersections, tuples and mapped types. A common convention is `interface` for objects and `type` for everything else.
</details>

<details><summary>What is structural typing?</summary>

TypeScript decides compatibility by shape, not by declared name: any value with the required properties of the required types is accepted. A plain object literal therefore satisfies an interface without `implements`. Extra properties in a fresh object literal are an error (excess-property checking), which catches typos.
</details>

<details><summary>What is a generic? Give a testing example.</summary>

A type parameter, so one function or class works with many types while keeping type safety. Example: `async function json<T>(res: APIResponse): Promise<T>`. The caller writes `json<Product>(res)` and gets a `Product`, so the editor can check `product.price`. Constraints (`T extends { id: number }`) limit which types are allowed.
</details>

<details><summary>What do <code>public</code>, <code>private</code>, <code>protected</code> and <code>readonly</code> mean in a page object?</summary>

`public` (the default): tests can use it, such as locators like `loginPage.error`. `private`: only the class itself. `protected`: the class and subclasses, such as `page` in `BasePage`. `readonly`: set once in the constructor. `#field` is private at run time too; the keywords are compile-time only.
</details>

<details><summary>Abstract class or interface?</summary>

An interface only describes a shape and produces no code. An abstract class can hold shared implementation (`open()`, `logout()` in `BasePage`) plus abstract members that subclasses must provide. A class can implement many interfaces but extend only one class.
</details>

<details><summary>What is a closure, and where do you see one in Playwright?</summary>

A function that keeps access to variables from the scope where it was created, even after that scope has finished. In fixtures, the teardown code after `await use(value)` still sees the context created before it. Helpers such as a counter for unique IDs are closures too.
</details>

<details><summary>What is a Promise, and what does <code>await</code> do?</summary>

A Promise represents a result that is not ready yet: pending, then fulfilled or rejected. `await` pauses the current `async` function until it settles and gives you the value, or throws the error for `try/catch`. Other code keeps running meanwhile; the thread is not blocked.
</details>

<details><summary>What happens if you forget <code>await</code> before a Playwright action?</summary>

The action starts but the test does not wait for it. The next line may run before the click or navigation happened, causing random failures; an error in the action may surface as an unhandled rejection or not at all; if the test ends first, Playwright reports that the page was closed. Await every Playwright call and enable `no-floating-promises`.
</details>

<details><summary><code>Promise.all</code>, <code>allSettled</code> and <code>race</code>: when do you use each?</summary>

`all` runs promises in parallel and fails fast on the first rejection: parallel setup steps that must all succeed. `allSettled` waits for all and reports each result: cleanup, where one failure must not stop the rest. `race` settles with the first one: a timeout wrapper.
</details>

<details><summary>Why does <code>array.forEach(async …)</code> not work as expected?</summary>

`forEach` ignores the promises its callback returns, so it finishes immediately and nothing waits for the async work. Errors inside are also unhandled. Use `for…of` with `await` for sequential work or `await Promise.all(array.map(async …))` for parallel work.
</details>

<details><summary>What is the event loop?</summary>

The mechanism that lets single-threaded JavaScript handle asynchronous work. It runs synchronous code to completion, then queued promise callbacks (microtasks), then timer and I/O callbacks (macrotasks), repeating. Long synchronous loops block everything, including Playwright's communication with the browser.
</details>

<details><summary>CommonJS or ES modules: what is the difference?</summary>

CommonJS uses `require`/`module.exports` and loads synchronously; ES modules use `import`/`export`, are the JavaScript standard, and allow top-level `await`. A package's `"type": "module"` (or `.mjs`/`.cjs` extensions) decides which one Node.js uses. In CommonJS you have `__dirname`; in ESM `import.meta.dirname`.
</details>

<details><summary>Why does <code>0.1 + 0.2 !== 0.3</code>, and how does it affect tests?</summary>

Numbers are binary floating point, and 0.1 cannot be stored exactly. Totals like `3 × 38.99` may come out as `116.97000000000001`. Compare money with `toBeCloseTo(116.97, 2)`, compare the formatted text the user sees (`$116.97`), or calculate in cents.
</details>

<details><summary>What is the difference between <code>null</code>, <code>undefined</code> and an optional property?</summary>

`undefined` means "no value was given" (a missing property, a function with no `return`). `null` is an explicit "nothing". `prop?: string` means the property may be missing, so its type is `string | undefined`. In API tests, check which one the contract promises: `"salePrice": null` and a missing `salePrice` are different responses.
</details>

<details><summary>Why can type errors exist in a test suite that runs green?</summary>

Playwright (like `tsx` and most bundlers) strips types without checking them, for speed. The code runs as long as the JavaScript is valid. That is why CI should also run `tsc --noEmit`.
</details>

## Assessment

- [ ] I can explain how TypeScript turns into JavaScript, and why type errors do not stop Playwright.
- [ ] I can explain `const` vs `let`, `===` vs `==`, `??` vs `||`, and which values are falsy.
- [ ] I can use `filter`, `map`, `find`, `some`, `every` and `reduce` without looking anything up, and I know which array methods change the array.
- [ ] I can write functions with optional, default and rest parameters, and pass functions as values.
- [ ] I can write an `async` function that calls an API, checks the status and handles errors, and I know when to use `Promise.all` vs `allSettled`.
- [ ] I know why a missing `await` and `forEach(async …)` cause bugs.
- [ ] I can write a class with a constructor, `protected` and `readonly` members, and an abstract method.
- [ ] I can model an API response as a discriminated union and narrow it with `switch`.
- [ ] I can write a type guard and explain `unknown` vs `any`.
- [ ] I can derive types with `Omit`, `Partial`, `Pick`, `Record`, `keyof`, `as const` and `satisfies`.
- [ ] I can read a compiler error and fix the ten common ones in 1.11.
- [ ] My test runner has TC-05 and TC-06, timeouts, tags, and a non-zero exit code on failure.
