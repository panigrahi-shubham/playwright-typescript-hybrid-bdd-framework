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

@@include(utils/VortexApi.ts)

**Line by line.**

- `constructor(private readonly request: APIRequestContext, private token?: string)`: wraps any request context, the built-in fixture or one you create.
- `headers()`: adds `Authorization: Bearer <token>` once signed in. Every call gets it without repeating code.
- `static async json<T>(res, status = 200)`: checks the status and, **if it is wrong, puts the URL and the first 300 characters of the body into the failure message**. "Expected 201, got 422 → {"fields":{"price":"Price is required"}}" tells you the cause at once; a bare "expected 201, received 422" does not.
- `login()` stores the token on the instance.
- `upload()` sends raw bytes with a `content-type` header; that is how the Vortex upload endpoint expects images.
- `addToCart()` asserts `201`: setup steps should fail loudly, not leave the test running with no data.

## 7.4 Code: read, auth and negative tests

@@include(tests/api/products.api.spec.ts)

**Line by line.**

- `params: { category: 'Books', limit: 5 }`: query parameters are encoded for you.
- `ProductListSchema.parse(await res.json())`: a **schema check** with Zod (`utils/schemas.ts`). It verifies every field's type and allowed values, for every item. A renamed field (`price` → `amount`) or a `null` stock fails here with a precise message.
- `for (const p of body.items) expect(p.category).toBe('Books')`: the filter really filtered.
- Case-insensitive search: compares two requests rather than hard-coding a number, so the test survives catalogue changes.
- `ErrorSchema.parse(...)` on the 404: error responses are a contract too.
- Auth: a token unlocks `/api/me`; no token is 401; wrong password is 401; missing fields are 422.

@@include(utils/schemas.ts)

## 7.5 Code: a full CRUD lifecycle with ownership checks

@@include(tests/api/seller-crud.api.spec.ts)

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
