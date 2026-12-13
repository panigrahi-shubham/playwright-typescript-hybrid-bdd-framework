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
