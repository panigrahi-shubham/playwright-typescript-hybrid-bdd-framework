<!-- Generated from tutorial/src/07-api-testing.md by build-book.ts. Edit the source, not this file. -->

# Part 7 — API testing with Playwright

## 7.1 Why API tests

**Concept.** The browser is the slowest and most fragile layer. Most business rules (validation, prices, permissions, stock) live in the API, and an API test checks them in milliseconds with no rendering, no waiting for animations and no locators. A healthy suite has many API tests, fewer UI tests, and API calls for **setup** inside UI tests.

| HTTP method | Meaning | Vortex example |
|---|---|---|
| `GET` | read | `GET /api/products?q=lamp` |
| `POST` | create / action | `POST /api/login`, `POST /api/cart`, `POST /api/seller/products` |
| `PUT` | replace | |
| `PATCH` | change some fields | `PATCH /api/seller/products/:id` `{ price: 19.5 }` |
| `DELETE` | remove | `DELETE /api/seller/products/:id` `{ confirm: sku }` |

**Status codes you must know**: 200 OK, 201 Created, 204 No Content, 400 Bad Request, 401 Unauthorized (not signed in), 403 Forbidden (signed in, not allowed), 404 Not Found, 409 Conflict, 422 Unprocessable Entity (validation failed), 423 Locked (Vortex's `locked_user`), 429 Too Many Requests (rate limit), 500 Internal Server Error.

## 7.2 `APIRequestContext`

**Syntax.**

```ts
test('...', async ({ request }) => {                      // built-in fixture, uses baseURL
  const res = await request.get('/api/products', { params: { q: 'lamp', limit: 5 } });
  await expect(res).toBeOK();                             // 2xx
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('json');
  const body = await res.json();                          // also .text(), .body()
});
await request.post('/api/login', { data: { username, password } });          // JSON body
await request.post('/api/x', { form: { a: '1' } });                           // form-encoded
await request.post('/api/x', { multipart: { file: { name, mimeType, buffer } } });
await request.get('/api/me', { headers: { authorization: `Bearer ${token}` } });
const ctx = await playwright.request.newContext({ baseURL, extraHTTPHeaders: {...} }); // your own
await ctx.dispose();
```

`page.request` shares cookies with the page's context. The `request` fixture has its own cookie jar. Like `fetch`, **a 4xx or 5xx response does not throw**: check the status yourself (or set `failOnStatusCode: true`).

## 7.3 A small API client

**`vortex-practice/utils/VortexApi.ts`**

```ts
import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';

/** Part 7: a thin, typed wrapper over the site's REST API (/api). */
export interface Product {
  id: number; sku: string; name: string; category: string; brand: string;
  price: number; stock: number; rating: number; reviewCount: number;
}
export interface ProductPage { total: number; page: number; pages: number; limit: number; items: Product[] }

export class VortexApi {
  constructor(private readonly request: APIRequestContext, private token?: string) {}

  private headers(): Record<string, string> {
    return this.token ? { authorization: `Bearer ${this.token}` } : {};
  }

  /** Fails the test with the response body if the status is not the expected one. */
  static async json<T>(res: APIResponse, status = 200): Promise<T> {
    const body = await res.text();
    expect(res.status(), `${res.url()} → ${body.slice(0, 300)}`).toBe(status);
    return (body ? JSON.parse(body) : undefined) as T;
  }

  async login(username: string, password: string): Promise<{ token: string; user: { username: string; role: string } }> {
    const data = await VortexApi.json<{ token: string; user: { username: string; role: string } }>(
      await this.request.post('/api/login', { data: { username, password } }));
    this.token = data.token;
    return data;
  }

  get(path: string, params?: Record<string, string | number>) {
    return this.request.get(`/api${path}`, { headers: this.headers(), params });
  }
  post(path: string, data?: unknown) {
    return this.request.post(`/api${path}`, { headers: this.headers(), data });
  }
  patch(path: string, data?: unknown) {
    return this.request.patch(`/api${path}`, { headers: this.headers(), data });
  }
  put(path: string, data?: unknown) {
    return this.request.put(`/api${path}`, { headers: this.headers(), data });
  }
  delete(path: string, data?: unknown) {
    return this.request.delete(`/api${path}`, { headers: this.headers(), data });
  }

  /** Uploads an image (raw body) and returns its id, e.g. for a seller product's images. */
  async upload(name: string, buffer: Buffer, mimeType = 'image/png'): Promise<{ id: string; url: string }> {
    return VortexApi.json(await this.request.post(`/api/uploads?name=${encodeURIComponent(name)}`, {
      headers: { ...this.headers(), 'content-type': mimeType }, data: buffer
    }), 201);
  }

  async products(params: Record<string, string | number> = {}): Promise<ProductPage> {
    return VortexApi.json<ProductPage>(await this.get('/products', params));
  }

  async addToCart(productId: number, qty = 1): Promise<void> {
    await VortexApi.json(await this.post('/cart', { productId, qty }), 201);
  }
}
```
**Line by line.**

- `constructor(private readonly request: APIRequestContext, private token?: string)`: wraps any request context, the built-in fixture or one you create.
- `headers()`: adds `Authorization: Bearer <token>` once signed in. Every call gets it without repeating code.
- `static async json<T>(res, status = 200)`: checks the status and, **if it is wrong, puts the URL and the first 300 characters of the body into the failure message**. "Expected 201, got 422 → {"fields":{"price":"Price is required"}}" tells you the cause at once; a bare "expected 201, received 422" does not.
- `login()` stores the token on the instance.
- `upload()` sends raw bytes with a `content-type` header; that is how the Vortex upload endpoint expects images.
- `addToCart()` asserts `201`: setup steps should fail loudly, not leave the test running with no data.

## 7.4 Code: read, auth and negative tests

**`vortex-practice/tests/api/products.api.spec.ts`**

```ts
// Part 7: API testing with APIRequestContext: GET with query params, schema checks, negative cases.
import { test, expect } from '@playwright/test';
import { VortexApi } from '../../utils/VortexApi';
import { ProductListSchema, ErrorSchema } from '../../utils/schemas';

test('GET /api/products returns a valid, paginated list @smoke', async ({ request }) => {
  const res = await request.get('/api/products', { params: { category: 'Books', limit: 5 } });
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('application/json');
  const body = ProductListSchema.parse(await res.json()); // throws with a clear message if the shape is wrong
  expect(body.items).toHaveLength(5);
  for (const p of body.items) expect(p.category).toBe('Books');
});

test('search is case-insensitive', async ({ request }) => {
  const lower = await (await request.get('/api/products', { params: { q: 'lamp' } })).json();
  const upper = await (await request.get('/api/products', { params: { q: 'LAMP' } })).json();
  expect(upper.total).toBe(lower.total);
});

test('an unknown product is 404 with an error body', async ({ request }) => {
  const res = await request.get('/api/products/999999');
  expect(res.status()).toBe(404);
  ErrorSchema.parse(await res.json());
});

test.describe('auth', () => {
  test('login returns a token that unlocks /api/me', async ({ request }) => {
    const api = new VortexApi(request);
    const { user } = await api.login('standard_user', 'secret123');
    expect(user.username).toBe('standard_user');
    const me = await VortexApi.json<{ username: string }>(await api.get('/me'));
    expect(me.username).toBe('standard_user');
  });

  test('without a token /api/me is 401', async ({ request }) => {
    expect((await request.get('/api/me')).status()).toBe(401);
  });

  test('wrong password is 401, missing fields are 422', async ({ request }) => {
    expect((await request.post('/api/login', { data: { username: 'standard_user', password: 'x' } })).status()).toBe(401);
    expect((await request.post('/api/login', { data: {} })).status()).toBe(422);
  });
});
```
**Line by line.**

- `params: { category: 'Books', limit: 5 }`: query parameters are encoded for you.
- `ProductListSchema.parse(await res.json())`: a **schema check** with Zod (`utils/schemas.ts`). It verifies every field's type and allowed values, for every item. A renamed field (`price` → `amount`) or a `null` stock fails here with a precise message.
- `for (const p of body.items) expect(p.category).toBe('Books')`: the filter really filtered.
- Case-insensitive search: compares two requests rather than hard-coding a number, so the test survives catalogue changes.
- `ErrorSchema.parse(...)` on the 404: error responses are a contract too.
- Auth: a token unlocks `/api/me`; no token is 401; wrong password is 401; missing fields are 422.

**`vortex-practice/utils/schemas.ts`**

```ts
import { z } from 'zod';

/** Part 7: response schemas. A schema check catches renamed or missing fields that value checks miss. */
export const ProductSchema = z.object({
  id: z.number().int().positive(),
  sku: z.string().min(3),
  name: z.string().min(1),
  category: z.enum(['Electronics', 'Books', 'Home', 'Toys', 'Fashion', 'Sports', 'Beauty', 'Garden']),
  brand: z.string(),
  price: z.number().nonnegative(),
  stock: z.number().int().nonnegative(),
  rating: z.number().min(0).max(5),
  reviewCount: z.number().int().nonnegative()
});

export const ProductListSchema = z.object({
  total: z.number().int(),
  page: z.number().int(),
  pages: z.number().int(),
  limit: z.number().int(),
  items: z.array(ProductSchema)
});

export const ErrorSchema = z.object({
  error: z.string(),
  code: z.string().optional(),
  fields: z.record(z.string(), z.string()).optional()
});
```
## 7.5 Code: a full CRUD lifecycle with ownership checks

**`vortex-practice/tests/api/seller-crud.api.spec.ts`**

```ts
// Part 7 assignment: create a product through the API, check it, update it, delete it, restore it.
import { test, expect } from '../../fixtures/testFixtures';
import { VortexApi } from '../../utils/VortexApi';
import { TestData } from '../../utils/TestData';

interface SellerProduct { id: number; name: string; sku: string; price: number; status: string; sellerId: string }

test('seller product lifecycle: create → read → update → delete → restore', async ({ sellerApi, request }) => {
  const image = await sellerApi.upload('cover.png', TestData.tinyPng());
  const sku = TestData.uniqueSku();
  const created = await VortexApi.json<SellerProduct>(await sellerApi.post('/seller/products', {
    name: `Tutorial Desk Mat ${sku}`, description: 'A felt desk mat for the tutorial.', category: 'Home',
    images: [image.id], price: 25, sku, stock: 20, status: 'published'
  }), 201);
  expect(created).toMatchObject({ status: 'published', sellerId: 'seller_user', price: 25 });

  // The public catalog sees it (no token needed).
  const pub = await request.get(`/api/products/${created.id}`);
  expect(pub.status()).toBe(200);

  const updated = await VortexApi.json<SellerProduct>(await sellerApi.patch(`/seller/products/${created.id}`, { price: 19.5 }));
  expect(updated.price).toBe(19.5);

  const del = await VortexApi.json<{ status: string }>(await sellerApi.delete(`/seller/products/${created.id}`, { confirm: sku }));
  expect(del.status).toBe('trash');
  expect((await request.get(`/api/products/${created.id}`)).status()).toBe(404);

  const restored = await VortexApi.json<SellerProduct>(await sellerApi.post(`/seller/products/${created.id}/restore`));
  expect(restored.status).toBe('published');

  // Teardown: leave nothing behind.
  await sellerApi.delete(`/seller/products/${created.id}`, { confirm: sku, permanent: true });
});

test('negative: validation errors, wrong confirmation, another seller is 403', async ({ sellerApi, playwright, baseURL }) => {
  const bad = await sellerApi.post('/seller/products', { name: 'ab', status: 'published' });
  expect(bad.status()).toBe(422);
  const body = await bad.json();
  expect(Object.keys(body.fields)).toEqual(expect.arrayContaining(['name', 'description', 'category', 'images', 'price', 'sku']));

  const sku = TestData.uniqueSku();
  const draft = await VortexApi.json<SellerProduct>(await sellerApi.post('/seller/products', { name: `Draft ${sku}`, sku, status: 'draft' }), 201);
  expect((await sellerApi.delete(`/seller/products/${draft.id}`, { confirm: 'WRONG' })).status()).toBe(422);

  const ctx = await playwright.request.newContext({ baseURL });
  const other = new VortexApi(ctx);
  await other.login('seller_two', 'secret123');
  const res = await other.patch(`/seller/products/${draft.id}`, { price: 1 });
  expect(res.status()).toBe(403);
  expect((await res.json()).code).toBe('not_owner');
  await ctx.dispose();
  await sellerApi.delete(`/seller/products/${draft.id}`, { confirm: sku, permanent: true });
});
```
**Line by line.**

- One test walks the whole lifecycle: **create → read (public) → update → delete (to trash) → public 404 → restore → permanent delete.** Each step asserts the status and the important fields.
- `expect(created).toMatchObject({ status: 'published', sellerId: 'seller_user', price: 25 })`: checks only the fields that matter, ignoring `id`, timestamps and so on.
- The public `request` fixture has no token: the catalogue must be readable by anyone, and a trashed product must disappear from it.
- `{ confirm: sku }`: Vortex makes you type the SKU to delete, as many real admin tools do. The negative test proves a wrong confirmation is refused (422).
- **Authorization test**: `seller_two` tries to change `seller_user`'s product and gets **403 with code `not_owner`**. Broken object-level authorization (one user changing another's data) is the most common serious API bug; every API with ownership needs this test.
- `Object.keys(body.fields)` with `arrayContaining`: one request with missing fields must report all of them, not only the first.
- Both tests delete what they create.

## 7.6 UI + API hybrid tests

The pattern from Parts 3 and 5, as a rule:

| Step | Use |
|---|---|
| Create users, products, carts, orders | API |
| The behaviour under test | UI (if it is a UI test) |
| Check side effects (order saved, stock reduced) | API |
| Clean up | API |

`tests/ui/checkout.spec.ts` prepares the cart through the API, checks out in the UI, captures the `POST /api/checkout` response with `waitForResponse`, and then confirms through `GET /api/orders` that the order exists. The declined-card test checks the API too: **no order was created**. A UI that shows an error while the server still charged the card would pass a UI-only test.

## 7.7 Real QA example: what to test on an endpoint

For `POST /api/seller/products`, a checklist you can reuse for any endpoint:

1. **Happy path**: valid body → 201, response matches the schema, the item can be read back.
2. **Validation**: each required field missing; wrong types; boundary values (price 0, negative price, 1-character and 200-character names); duplicates (same SKU twice → 409 or 422).
3. **Auth**: no token → 401; expired or garbage token → 401; wrong role (a shopper) → 403.
4. **Ownership**: another seller → 403.
5. **Side effects**: the public catalogue shows it only when published; drafts are hidden.
6. **Idempotency and concurrency**: two identical requests quickly (does checkout create two orders?).
7. **Rate limits**: Vortex limits login to 120 attempts per minute per username and answers 429 with code `login_flood` (local site; do not hammer the live site).
8. **Response details**: content type, no internal fields leaked (password hashes, stack traces in 500 errors).

## 7.8 Practical assignment

1. Write `tests/api/cart.api.spec.ts`: a new shopper (use the `shopperApi` fixture) adds product 8 twice with quantity 1, then reads the cart: one line with quantity 2, or two lines? Decide what is correct, assert it, and report it if the site disagrees.
2. Test that adding more items than are in stock is refused, and with which status and code.
3. Test `GET /api/products` pagination: `page=1` and `page=2` with `limit=5` share no IDs, and `total`/`pages` are consistent.
4. Add the duplicate-SKU case and the "shopper cannot create products" (403) case to `seller-crud.api.spec.ts`.
5. Create a seller product through the API, buy it through the UI as a new shopper, and check through the API that its stock went down by one.

## 7.9 More explanation: HTTP, REST and authentication

**Anatomy of a request and a response**

```text
POST /api/cart HTTP/1.1                        ← method, path
Host: localhost:3000
Authorization: Bearer eyJhbGciOi…               ← headers
Content-Type: application/json

{"productId": 8, "qty": 1}                     ← body

HTTP/1.1 201 Created                            ← status
Content-Type: application/json; charset=utf-8

{"items":[{"productId":8,"qty":1}],"subtotal":38.99}
```

**Headers you will check or send**: `Content-Type` (format of the body), `Accept` (format you want back), `Authorization` (credentials), `Cookie` / `Set-Cookie`, `Cache-Control`, `Location` (where a created resource lives, often with 201), `Retry-After` (with 429), CORS headers (`Access-Control-Allow-Origin`), and security headers (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options`).

**Authentication styles**

| Style | How it is sent | Playwright |
|---|---|---|
| Bearer token (Vortex) | `Authorization: Bearer <token>` | `headers` per call or `extraHTTPHeaders` on the context |
| Session cookie | `Cookie:` header set by the server | the request context keeps cookies; `storageState()` saves them |
| Basic auth | `Authorization: Basic base64(user:pass)` | `httpCredentials` |
| API key | a header such as `X-Api-Key` | `extraHTTPHeaders` |
| OAuth 2.0 | get a token from an identity provider first, then Bearer | a fixture that fetches and caches the token |

**JSON in one minute.** Objects `{ "key": value }`, arrays `[ … ]`, strings in double quotes, numbers, `true`/`false`, `null`. No comments, no trailing commas, no `undefined`, no dates (dates travel as ISO strings such as `"2026-12-15T10:30:00Z"`).

**REST conventions** (useful for spotting API design bugs): resources are plural nouns (`/products/8`, not `/getProduct?id=8`); the method says the action; `201` + the created object (or a `Location` header) after POST; `204` with no body after a DELETE that returns nothing; errors use 4xx with a consistent body (`{ error, code, fields }`).

**Pagination styles**: page and limit (`?page=2&limit=20`, Vortex), offset and limit, or a cursor (`?after=abc`). Tests: first page, a middle page, the last page, one past the last page, limit 0 and a very large limit, and that pages do not overlap or skip items.

**Functional vs contract tests.** Functional API tests (this part) check behaviour: rules, permissions, side effects. **Contract tests** check that provider and consumer agree on request and response shapes (schemas, or consumer-driven contracts with a tool such as Pact). Our Zod schemas are a light form of contract test.

## Interview questions

<details><summary>Why test APIs when you already have UI tests?</summary>

API tests are 10–100 times faster, far less flaky, reach rules the UI hides (validation, permissions, error codes), and point directly at the failing service. UI tests prove the screens work for users. A balanced suite has many API tests and fewer UI tests, and uses the API to set up UI tests.
</details>

<details><summary>What is the difference between 401 and 403?</summary>

401 Unauthorized means the server does not know who you are: no token or an invalid one. 403 Forbidden means it knows who you are, but you are not allowed to do this (another seller's product, a shopper calling an admin endpoint).
</details>

<details><summary>What does Playwright's <code>request</code> fixture give you?</summary>

An `APIRequestContext` that uses the configured `baseURL`, `extraHTTPHeaders`, proxy and certificate settings, has its own cookie jar, and is disposed of after the test. You can make GET/POST/PUT/PATCH/DELETE calls with JSON, form or multipart bodies and assert with `expect(response).toBeOK()`.
</details>

<details><summary>How do you validate the structure of a JSON response?</summary>

With a schema: Zod, Ajv with JSON Schema, or the OpenAPI spec. Parsing the body against the schema checks every field's presence and type at once and gives a precise error. Then assert the business values separately (`category` is Books, `price` is 19.5).
</details>

<details><summary>How do you share an auth token between API calls?</summary>

Sign in once and store the token: in a client class (like `VortexApi`), in a request context created with `extraHTTPHeaders: { authorization: 'Bearer …' }`, or in a worker-scoped fixture for read-only use. For cookie-based auth, the request context keeps cookies automatically, and `storageState()` can save them.
</details>

<details><summary>What is a hybrid UI + API test?</summary>

A test that uses the API for setup, verification of side effects and cleanup, and the UI only for the behaviour under test. For example: create a cart through the API, check out in the UI, confirm the order through the API, delete test data through the API. Faster and more reliable than doing everything in the UI, and it verifies the back end too.
</details>

<details><summary>What negative tests would you write for a login API?</summary>

Wrong password, unknown user, empty body, missing each field, wrong types, very long values, SQL or script injection strings (expect a normal 401/422, never a 500), a locked account (Vortex: 423), rate limiting after many attempts (429), and checking that error messages do not reveal whether the username exists.
</details>

<details><summary>What is idempotency and how would you test it?</summary>

An operation is idempotent if doing it twice has the same effect as doing it once. `PUT` and `DELETE` should be; `POST /checkout` usually is not, so APIs use an idempotency key. Test: send the same checkout request twice (or double-click "Place order") and assert only one order and one payment exist.
</details>

<details><summary>What is BOLA / IDOR and how would you test for it?</summary>

Broken object-level authorization (insecure direct object reference): changing an ID in a request gives access to someone else's data. Test it by creating an object as user A and calling read, update and delete on it as user B; expect 403 or 404. Our `seller_two` test does exactly this.
</details>

<details><summary>Can Playwright replace Postman or REST Assured?</summary>

For automated API checks in a TypeScript project, yes: requests, assertions, fixtures, parallel runs and reports, all in the same runner as the UI tests. Postman stays useful for manual exploration and sharing collections; contract testing (Pact) and load testing need other tools.
</details>

## Assessment

- [ ] I can name the common status codes and when each is correct.
- [ ] I wrote GET, POST, PATCH and DELETE tests with status, schema and value checks.
- [ ] My API failures print the response body.
- [ ] I tested auth (401), permissions (403) and ownership (another user's object).
- [ ] I wrote a hybrid test that uses the API for setup and verification.
- [ ] I can list eight things to test on any endpoint.
