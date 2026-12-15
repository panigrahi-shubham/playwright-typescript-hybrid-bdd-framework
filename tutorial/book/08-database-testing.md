<!-- Generated from tutorial/src/08-database-testing.md by build-book.ts. Edit the source, not this file. -->

# Part 8 — Database testing

## 8.1 Why testers touch the database

**Concept.** The UI and the API show you what the application **says**; the database shows what it **stored**. Database checks answer questions like: did checkout really save the order and reduce stock? Was a deleted product soft-deleted or removed? Are there duplicate SKUs? Did a failed payment leave half an order behind?

Typical uses in automation:

- **Verify** side effects of a UI or API action.
- **Prepare** data that has no API (rare states, old dates).
- **Clean up** data a test created.
- **Check data integrity** (constraints, orphans, duplicates) after a migration or a batch job.

> In most companies testers get **read-only** access to a test database, and write access only to their own test schema. Never run tests against a production database.

## 8.2 The practice setup

The Vortex site can itself run on PostgreSQL, but its in-memory mode is simpler for practice. So this part uses a small **practice database**: we copy the site's catalogue into PostgreSQL through the API, then test the API against the database copy and practise SQL, transactions and cleanup. Everything you learn applies to testing an application's own database.

**Start PostgreSQL** (pick one):

```bash
# Docker
docker run --name vortex-pg -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:16
# or install PostgreSQL 16 locally, then:
createdb -U postgres vortex_qa
```

With Docker, create the database once: `docker exec -it vortex-pg createdb -U postgres vortex_qa`.

Then set the connection string, in `.env` or the shell:

```bash
DATABASE_URL=postgres://postgres:postgres@localhost:5432/vortex_qa
npm run db:sync        # copies the catalogue from the site into PostgreSQL
npm run test:db        # runs tests/db; without DATABASE_URL they are skipped
```

## 8.3 SQL you need

```sql
SELECT id, name, price FROM products WHERE category = 'Home' ORDER BY price DESC LIMIT 5;
SELECT category, count(*) AS n, avg(price) FROM products GROUP BY category HAVING count(*) > 3;
SELECT p.name, a.new_price FROM products p JOIN price_audit a ON a.product_id = p.id;   -- INNER JOIN
SELECT p.name FROM products p LEFT JOIN price_audit a ON a.product_id = p.id WHERE a.id IS NULL; -- never changed
INSERT INTO price_audit (product_id, old_price, new_price, changed_by) VALUES (8, 38.99, 35, 'qa');
UPDATE products SET stock = stock - 1 WHERE id = 8;
DELETE FROM price_audit WHERE changed_by = 'qa';
BEGIN; ... COMMIT;   /  BEGIN; ... ROLLBACK;
```

## 8.4 Code

**`vortex-practice/db/schema.sql`**

```sql
-- Part 8: a small practice database. A copy of the site's catalog plus an audit table.
DROP TABLE IF EXISTS price_audit;
DROP TABLE IF EXISTS products;

CREATE TABLE products (
  id          INTEGER PRIMARY KEY,
  sku         TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  category    TEXT NOT NULL,
  brand       TEXT NOT NULL,
  price       NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  stock       INTEGER NOT NULL CHECK (stock >= 0),
  synced_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE price_audit (
  id          SERIAL PRIMARY KEY,
  product_id  INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  old_price   NUMERIC(10, 2) NOT NULL,
  new_price   NUMERIC(10, 2) NOT NULL,
  changed_by  TEXT NOT NULL,
  changed_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
```
**`vortex-practice/db/client.ts`**

```ts
import { Pool, type PoolClient } from 'pg';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import 'dotenv/config';

/** Part 8: one connection pool for the whole run. DATABASE_URL e.g. postgres://postgres@localhost:5432/vortex_qa */
export const pool = new Pool({ connectionString: process.env.DATABASE_URL ?? 'postgres://postgres@localhost:5432/vortex_qa', max: 4 });

export async function applySchema(): Promise<void> {
  await pool.query(await readFile(path.join(__dirname, 'schema.sql'), 'utf8'));
}

/** Runs fn inside a transaction: COMMIT if it succeeds, ROLLBACK if it throws. */
export async function inTransaction<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
```
**`vortex-practice/db/sync-catalog.ts`**

```ts
// Part 8: copy the site's catalog from the API into PostgreSQL (npx tsx db/sync-catalog.ts).
import { pool, applySchema, inTransaction } from './client';
import { env } from '../config/environment';

interface ApiProduct { id: number; sku: string; name: string; category: string; brand: string; price: number; stock: number }

export async function syncCatalog(): Promise<number> {
  const items: ApiProduct[] = [];
  for (let page = 1; ; page++) {
    const res = await fetch(`${env.baseURL}/api/products?limit=50&page=${page}`);
    const body = await res.json() as { items: ApiProduct[]; pages: number };
    items.push(...body.items);
    if (page >= body.pages) break;
  }
  await applySchema();
  await inTransaction(async c => {
    for (const p of items) {
      // Parameterised query: values are sent separately from SQL, so a product name can never inject SQL.
      await c.query('INSERT INTO products (id, sku, name, category, brand, price, stock) VALUES ($1,$2,$3,$4,$5,$6,$7)',
        [p.id, p.sku, p.name, p.category, p.brand ?? '', p.price, p.stock]);
    }
  });
  return items.length;
}

if (require.main === module) {
  syncCatalog().then(n => { console.log(`Synced ${n} products`); return pool.end(); });
}
```
**`vortex-practice/tests/db/catalog.db.spec.ts`**

```ts
// Part 8: database testing. Needs a PostgreSQL and DATABASE_URL (see the book). Skipped otherwise.
import { test, expect } from '@playwright/test';
import { pool, inTransaction } from '../../db/client';
import { syncCatalog } from '../../db/sync-catalog';

test.describe.configure({ mode: 'serial' }); // these tests share one database
test.skip(!process.env.DATABASE_URL, 'Set DATABASE_URL to run database tests');

test.beforeAll(async () => { await syncCatalog(); });
test.afterAll(async () => { await pool.end(); });

test('API and database agree on product count and a sample product', async ({ request }) => {
  const api = await (await request.get('/api/products', { params: { limit: 1 } })).json();
  const { rows: [{ count }] } = await pool.query<{ count: string }>('SELECT count(*) FROM products');
  expect(Number(count)).toBe(api.total);

  const lamp = await (await request.get('/api/products/8')).json();
  const { rows: [row] } = await pool.query('SELECT name, price::float AS price, category FROM products WHERE id = $1', [8]);
  expect(row).toEqual({ name: lamp.name, price: lamp.price, category: lamp.category });
});

test('data integrity: unique SKUs, no negative stock, every category is known', async () => {
  const dupes = await pool.query('SELECT sku, count(*) FROM products GROUP BY sku HAVING count(*) > 1');
  expect(dupes.rows).toEqual([]);
  const negative = await pool.query('SELECT id FROM products WHERE stock < 0 OR price < 0');
  expect(negative.rowCount).toBe(0);
  const { rows } = await pool.query<{ category: string }>('SELECT DISTINCT category FROM products ORDER BY 1');
  expect(rows.map(r => r.category)).toEqual(['Beauty', 'Books', 'Electronics', 'Fashion', 'Garden', 'Home', 'Sports', 'Toys']);
});

test('a failed transaction leaves no partial data (rollback)', async () => {
  const before = (await pool.query('SELECT count(*)::int AS n FROM price_audit')).rows[0].n;
  await expect(inTransaction(async c => {
    await c.query("INSERT INTO price_audit (product_id, old_price, new_price, changed_by) VALUES (8, 38.99, 35, 'tutorial')");
    await c.query('UPDATE products SET price = -1 WHERE id = 8'); // violates CHECK (price >= 0) → whole transaction rolls back
  })).rejects.toThrow(/check constraint/);
  const after = (await pool.query('SELECT count(*)::int AS n FROM price_audit')).rows[0].n;
  expect(after).toBe(before);
  const { rows: [{ price }] } = await pool.query('SELECT price::float AS price FROM products WHERE id = 8');
  expect(price).toBe(38.99);
});

test('cleanup: delete what the test created, by a marker', async () => {
  await pool.query("INSERT INTO price_audit (product_id, old_price, new_price, changed_by) VALUES (8, 38.99, 30, 'tutorial-cleanup')");
  const deleted = await pool.query("DELETE FROM price_audit WHERE changed_by = 'tutorial-cleanup'");
  expect(deleted.rowCount).toBe(1);
});
```
**Line by line.**

- **Schema.** `CHECK (price >= 0)` and `UNIQUE` on `sku` are rules the database enforces itself. `REFERENCES products(id) ON DELETE CASCADE` links audit rows to products.
- **`Pool`**: a pool of connections reused across queries. Create it **once** and call `pool.end()` at the end, or the test process hangs, waiting on open connections.
- **`inTransaction`**: `BEGIN`, run the work, `COMMIT`; if anything throws, `ROLLBACK`. Always `release()` the client in `finally`.
- **Parameterised queries** (`$1, $2 …` plus an array): values travel separately from the SQL text. Never build SQL with template strings from data: `` `WHERE name = '${name}'` `` breaks on "Children's Book" and is an SQL-injection hole.
- `test.describe.configure({ mode: 'serial' })`: these tests share one database copy, so they run in order in one worker.
- `test.skip(!process.env.DATABASE_URL, …)`: the suite runs everywhere; database tests only run where a database is configured.
- **API vs database**: the count of rows equals the API's `total`, and product 8's name, price and category match. `price::float` converts PostgreSQL's `NUMERIC` (returned as a string by the `pg` driver, to avoid rounding) into a number.
- **Integrity checks**: no duplicate SKUs (`GROUP BY … HAVING count(*) > 1` must return nothing), no negative values, only known categories.
- **Rollback test**: insert an audit row, then make an update that violates the `CHECK` constraint. The whole transaction rolls back, so the audit row is gone too. This is exactly what you check after a failed payment: no half-written order.
- **Cleanup by marker**: test data carries a marker (`changed_by = 'tutorial-cleanup'`), so cleanup deletes only what tests created.

## 8.5 Real QA example: checkout and stock

A real check after checkout, if the application stored orders in PostgreSQL:

```ts
const order = await placeOrderThroughUi(page);
const { rows } = await pool.query(
  `SELECT o.status, o.total, i.product_id, i.qty
     FROM orders o JOIN order_items i ON i.order_id = o.id
    WHERE o.id = $1`, [order.id]);
expect(rows).toEqual([expect.objectContaining({ status: 'paid', product_id: 8, qty: 1 })]);
const stock = await pool.query('SELECT stock FROM products WHERE id = 8');
expect(stock.rows[0].stock).toBe(stockBefore - 1);
```

And for the declined card: `SELECT count(*) FROM orders WHERE user_id = $1` must be 0.

## 8.6 Practical task

1. Add a test that finds products whose price differs between the API and the database (there should be none just after a sync).
2. Change a product's price through the seller API (Part 7), run the sync again, and write a test that checks the new price is in the database and an audit row was written. (You will need to add the audit insert to the sync.)
3. Write a query that returns the three most expensive products per category (`ROW_NUMBER() OVER (PARTITION BY category ORDER BY price DESC)`).
4. Add a worker-scoped fixture that gives tests a database client and closes the pool at the end (instead of `afterAll`).
5. Explain in writing why the database tests run in serial mode, and what you would change to run them in parallel (hint: a schema or a transaction per test).

## 8.7 More explanation: keys, NULL and isolation

**Keys and indexes**

- A **primary key** (`id INTEGER PRIMARY KEY`) uniquely identifies a row.
- A **foreign key** (`REFERENCES products(id)`) says a value must exist in another table. `ON DELETE CASCADE` deletes child rows with the parent; without it, deleting a parent that has children fails, which is often what an application relies on.
- A **unique constraint** (`sku TEXT UNIQUE`) forbids duplicates.
- An **index** makes lookups by that column fast. Tests rarely create indexes, but a slow query found by a test is a real performance bug.

**`NULL` is not a value, it is "unknown"**

```sql
SELECT * FROM products WHERE sale_price = NULL;      -- always returns nothing!
SELECT * FROM products WHERE sale_price IS NULL;     -- correct
SELECT count(sale_price) FROM products;              -- counts only non-NULL values
SELECT coalesce(sale_price, price) FROM products;    -- the first non-NULL
```

**Isolation in practice.** Two transactions running at the same time can see different things. PostgreSQL's default (Read Committed) means a query sees data committed before **that query** started. For testers this matters in two places: (1) a test that writes data in one connection and reads in another sees it only after commit; (2) race conditions, such as two checkouts buying the last item at the same moment, need a test that runs both requests in parallel (`Promise.all`) and checks that stock never goes below zero.

**Integrity queries to keep in your toolbox**

```sql
-- orphans: order items whose product no longer exists
SELECT i.* FROM order_items i LEFT JOIN products p ON p.id = i.product_id WHERE p.id IS NULL;
-- duplicates
SELECT sku, count(*) FROM products GROUP BY sku HAVING count(*) > 1;
-- totals that do not add up
SELECT o.id FROM orders o JOIN order_items i ON i.order_id = o.id
GROUP BY o.id, o.total HAVING o.total <> sum(i.qty * i.unit_price);
-- values outside business rules
SELECT id FROM products WHERE price < 0 OR stock < 0;
```

**Read-only connections.** When you only need to check, connect with a read-only user, or run checks inside `BEGIN READ ONLY; … ROLLBACK;` so a typo in a `DELETE` cannot damage shared data.

## Interview questions

<details><summary>When would you check the database in an automated test?</summary>

When the side effect matters and the UI or API does not show it fully: an order and its items saved, stock reduced, an audit row written, a soft delete instead of a hard delete. Also for data setup that has no API, and for integrity checks after migrations. If an API gives the same information, prefer the API: it is the contract, while table structures change more often.
</details>

<details><summary>What is a transaction and what are ACID properties?</summary>

A transaction groups statements so they succeed or fail together. ACID: Atomicity (all or nothing), Consistency (constraints hold before and after), Isolation (concurrent transactions do not see each other's partial work), Durability (committed data survives a crash).
</details>

<details><summary>How do you prevent SQL injection in test code?</summary>

Use parameterised queries (`$1` placeholders with a values array, or the ORM's query builder) and never concatenate data into SQL strings. It also stops test data with quotes from breaking queries.
</details>

<details><summary>INNER JOIN vs LEFT JOIN?</summary>

INNER JOIN returns rows that have a match in both tables. LEFT JOIN returns every row from the left table, with NULLs where the right table has no match. "Products that were never ordered" is a LEFT JOIN with `WHERE order_items.id IS NULL`.
</details>

<details><summary>How do you clean up test data in a shared database?</summary>

Mark test data (a prefix, a test-run ID column, a special user) and delete by marker in teardown or fixtures; wrap each test in a transaction and roll back, where the application and test share a connection; or give each run its own schema or a disposable database (a container). Never `DELETE` without a `WHERE` on a shared database.
</details>

<details><summary>Why can database checks make tests flaky?</summary>

Asynchronous processing: the API answers before a background job writes the row, or a replica lags behind the primary. Use `expect.poll` to wait for the row with a timeout, query the primary, and avoid depending on exact timestamps.
</details>

<details><summary>What is the difference between DELETE, TRUNCATE and DROP?</summary>

DELETE removes chosen rows (with WHERE), fires triggers and can be rolled back. TRUNCATE removes all rows quickly and resets storage. DROP removes the table itself. In tests use DELETE with a WHERE on markers; TRUNCATE only on a disposable database.
</details>

<details><summary>How would you test a data migration?</summary>

Take a snapshot (counts, checksums, sample rows) before, run the migration on a copy, then compare: row counts per table, no NULLs where new columns are required, foreign keys intact, transformed values correct for edge cases, and the application's API still returns the same data for known IDs. Also test the rollback script.
</details>

## Assessment

- [ ] I can write SELECT with WHERE, ORDER BY, GROUP BY/HAVING and both kinds of JOIN.
- [ ] I ran `db:sync` and `test:db` against my own PostgreSQL.
- [ ] I can explain the rollback test and why it matters for payments.
- [ ] I always use parameterised queries.
- [ ] I can describe three ways to clean up test data.
