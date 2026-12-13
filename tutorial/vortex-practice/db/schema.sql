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
