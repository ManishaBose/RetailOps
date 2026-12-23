CREATE TABLE IF NOT EXISTS products (
  id             TEXT PRIMARY KEY,
  sku            TEXT NOT NULL UNIQUE,
  name           TEXT NOT NULL,
  price_in_paise INTEGER NOT NULL CHECK (price_in_paise >= 0),
  stock          INTEGER NOT NULL CHECK (stock >= 0),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Named "orders" because ORDER is a reserved word.
CREATE TABLE IF NOT EXISTS orders (
  id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  status         TEXT NOT NULL DEFAULT 'confirmed',
  total_in_paise INTEGER NOT NULL CHECK (total_in_paise >= 0),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  id                  INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id            INTEGER NOT NULL REFERENCES orders(id),
  product_id          TEXT NOT NULL REFERENCES products(id),
  quantity            INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_in_paise INTEGER NOT NULL CHECK (unit_price_in_paise >= 0),
  line_total_in_paise INTEGER NOT NULL CHECK (line_total_in_paise >= 0)
);