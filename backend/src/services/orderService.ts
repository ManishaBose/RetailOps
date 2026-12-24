import { pool } from "../db.js";
import { AppError } from "../errors.js";
import type { CreateOrderInput } from "../schemas/order.js";

export async function listOrders() {
  const { rows } = await pool.query<{
    id: number;
    status: string;
    totalInPaise: number;
    createdAt: Date;
    itemCount: number;
  }>(
    `SELECT o.id, o.status,
            o.total_in_paise AS "totalInPaise",
            o.created_at AS "createdAt",
            COALESCE(SUM(oi.quantity), 0)::int AS "itemCount"
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.id
     GROUP BY o.id
     ORDER BY o.created_at DESC, o.id DESC`,
  );
  return rows;
}

export async function getOrder(id: number) {
  const orderResult = await pool.query<{
    id: number;
    status: string;
    totalInPaise: number;
    createdAt: Date;
  }>(
    `SELECT id, status,
            total_in_paise AS "totalInPaise",
            created_at AS "createdAt"
     FROM orders
     WHERE id = $1`,
    [id],
  );
  const order = orderResult.rows[0];
  if (!order) {
    throw new AppError(404, `Order ${id} not found`);
  }

  const itemsResult = await pool.query(
    `SELECT oi.product_id AS "productId",
            p.name AS "productName",
            oi.quantity,
            oi.unit_price_in_paise AS "unitPriceInPaise",
            oi.line_total_in_paise AS "lineTotalInPaise"
     FROM order_items oi
     JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id = $1
     ORDER BY oi.id`,
    [id],
  );
  return { ...order, items: itemsResult.rows };
}

export async function createOrder(input: CreateOrderInput) {
  // Merge duplicate products, then sort so concurrent orders lock rows
  // in the same sequence (prevents deadlocks).
  const quantities = new Map<string, number>();
  //merge duplicate products
  for (const { productId, quantity } of input.items) {
    quantities.set(productId, (quantities.get(productId) ?? 0) + quantity);
  } 
  //sort by productId, same order everywhere, so no deadlock
  //e.g when 2 customers both buy a keyboard and a mouse, but add them to the cart in a different order, deadlock can occur
  //sol: sort by product id. so the order stays the same.
  const items = [...quantities.entries()]
    .map(([productId, quantity]) => ({ productId, quantity }))
    .sort((a, b) => (a.productId < b.productId ? -1 : a.productId > b.productId ? 1 : 0));

  if (items.some((i) => i.quantity > 1000)) {
    throw new AppError(400, "Quantity per product cannot exceed 1000");
  }

  //a transaction lives on one connection
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const lines: {
      productId: string;
      quantity: number;
      unitPriceInPaise: number;
      lineTotalInPaise: number;
    }[] = [];

    for (const { productId, quantity } of items) {
      // checks stock, reduces it and reads the price
      const updated = await client.query<{ price_in_paise: number }>(
        `UPDATE products
         SET stock = stock - $1, updated_at = now()
         WHERE id = $2 AND stock >= $1
         RETURNING price_in_paise`,
        [quantity, productId],
      );
      const row = updated.rows[0];
      // If no row, then, SELECT.	Tells 404 (missing) from 409 (not enough)
      if (!row) {
        const exists = await client.query("SELECT 1 FROM products WHERE id = $1", [productId]);
        if (exists.rowCount === 0) {
          throw new AppError(404, `Product ${productId} not found`);
        }
        throw new AppError(409, `Not enough stock for ${productId}`);
      }
      lines.push({
        productId,
        quantity,
        unitPriceInPaise: row.price_in_paise,
        lineTotalInPaise: row.price_in_paise * quantity,
      });
    }

    const totalInPaise = lines.reduce((sum, l) => sum + l.lineTotalInPaise, 0);

    //Insert order, then items
    const orderResult = await client.query<{ id: number; status: string; createdAt: Date }>(
      `INSERT INTO orders (total_in_paise) VALUES ($1)
       RETURNING id, status, created_at AS "createdAt"`,
      [totalInPaise],
    );
    const order = orderResult.rows[0]!;

    for (const l of lines) {
      await client.query(
        `INSERT INTO order_items
           (order_id, product_id, quantity, unit_price_in_paise, line_total_in_paise)
         VALUES ($1, $2, $3, $4, $5)`,
        [order.id, l.productId, l.quantity, l.unitPriceInPaise, l.lineTotalInPaise],
      );
    }

    await client.query("COMMIT");
    return { ...order, totalInPaise, items: lines };
  } catch (err) {
    await client.query("ROLLBACK"); //Keep everything else, nothing
    throw err;
  } finally {
    client.release(); //Without it the pool runs out of connections, 10 by default
  }
}
