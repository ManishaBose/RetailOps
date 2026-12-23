INSERT INTO products (id, sku, name, price_in_paise, stock) VALUES
  ('product-001', 'KB-MECH-001', 'Mechanical Keyboard', 349900, 1),
  ('product-002', 'MS-WL-002', 'Wireless Mouse', 99900, 25),
  ('product-003', 'HUB-USBC-003', 'USB-C Hub', 249900, 10)
ON CONFLICT (id) DO NOTHING;
