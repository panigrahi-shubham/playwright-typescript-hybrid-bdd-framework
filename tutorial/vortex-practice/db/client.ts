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
