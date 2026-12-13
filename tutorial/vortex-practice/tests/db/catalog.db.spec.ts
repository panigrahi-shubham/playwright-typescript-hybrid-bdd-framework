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
