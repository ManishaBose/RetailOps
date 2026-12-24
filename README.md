# RetailOps

A full-stack app for managing retail inventory and processing orders without overselling.

## Live demo

| Part     | URL                                                                             |
| -------- | ------------------------------------------------------------------------------- |
| Frontend | [retail-ops-three.vercel.app](https://retail-ops-three.vercel.app)              |
| API      | [retailops-api-ten.vercel.app](https://retailops-api-ten.vercel.app/api/health) |
| Database | [Neon console (products table)](https://console.neon.tech/app/projects/wandering-water-76024865/branches/br-bold-block-bi0owq0l/tables?database=neondb&schema=public&tab=data&table=products) |

Both apps are deployed on Vercel, and the database is PostgreSQL on Neon. The Neon console link only works for members of the Neon project. In production, the API's `FRONTEND_URL` is set to the frontend URL (for CORS), and the frontend's `VITE_API_URL` is set to the API URL.

## The problem

Two customers try to buy the last keyboard at the same moment. If the app checks the stock first and updates it later, both can pass the check, and the shop sells an item it does not have.

RetailOps is built so that **only one of those orders can succeed**.

```mermaid
flowchart TD
    A[Customer A wants 1 keyboard] --> DB[(PostgreSQL: stock = 1)]
    B[Customer B wants 1 keyboard] --> DB
    DB --> S[One order succeeds: 201, stock = 0]
    DB --> F[Other order is rejected: 409]
```

## Features (version 1)

- View products and their current stock
- Add products to a cart and place an order
- View past orders and their details
- Stock is updated safely, even with concurrent requests

## Tech stack

| Layer           | Technology                            |
| --------------- | ------------------------------------- |
| Frontend        | React, Vite, TypeScript, Tailwind CSS |
| Backend         | Node.js, Express, TypeScript          |
| Database        | PostgreSQL (hosted on Neon)           |
| Database access | `pg` (node-postgres) with plain SQL   |
| Validation      | Zod                                   |
| Deployment      | Vercel                                |

## How order processing works

Every order runs inside **one database transaction**:

1. Validate the request (products and quantities).
2. `BEGIN` the transaction.
3. For each product, reduce the stock **only if enough is available**, and read its price from the database.
4. Calculate the total on the backend.
5. Save the order and its items.
6. `COMMIT`.

If any step fails, everything is rolled back. There are no partial orders.

The key query:

```sql
UPDATE products
SET stock = stock - $1, updated_at = now()
WHERE id = $2 AND stock >= $1
RETURNING price_in_paise;
```

The check and the update happen in one statement. PostgreSQL locks the row, so a second request waits for the first one to finish and then checks the stock again. If no row is updated, the product is missing (404) or out of stock (409).

## Database design

```
products  1 ──── many  order_items  many ──── 1  orders
```

| Table         | Columns                                                                      |
| ------------- | ---------------------------------------------------------------------------- |
| `products`    | id, sku (unique), name, price_in_paise, stock, created_at, updated_at        |
| `orders`      | id, status, total_in_paise, created_at                                       |
| `order_items` | id, order_id, product_id, quantity, unit_price_in_paise, line_total_in_paise |

## Design decisions

- **Price is saved on each order item.** Product prices change, but old orders must show what the customer actually paid.
- **Money is stored in paise, as integers.** This avoids floating-point rounding errors.
- **The backend decides prices and totals.** The frontend only sends product IDs and quantities.
- **Plain SQL instead of an ORM.** The transaction and locking behaviour stay visible.

## API

| Method | Endpoint          | Purpose                       |
| ------ | ----------------- | ----------------------------- |
| GET    | `/api/health`     | Check that the app is running |
| GET    | `/api/products`   | List products and stock       |
| POST   | `/api/orders`     | Place an order                |
| GET    | `/api/orders`     | List past orders              |
| GET    | `/api/orders/:id` | Get one order                 |

### Example: place an order

`POST /api/orders`

```json
{
  "items": [
    { "productId": "product-001", "quantity": 2 },
    { "productId": "product-002", "quantity": 1 }
  ]
}
```

| Situation                   | Status |
| --------------------------- | ------ |
| Order created               | 201    |
| Invalid request or quantity | 400    |
| Product not found           | 404    |
| Not enough stock            | 409    |
| Unexpected error            | 500    |

## Getting started

You need Node.js (a current LTS version) and a [Neon](https://neon.tech) database.

**1. Set up the database**

In the Neon SQL Editor, run `backend/db/schema.sql`, then `backend/db/seed.sql`.

**2. Start the backend**

```bash
cd backend
npm install
```

Create `backend/.env`:

```
DATABASE_URL=your-neon-connection-string
PORT=3000
FRONTEND_URL=http://localhost:5173
```

```bash
npm run dev
```

**3. Start the frontend**

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```
VITE_API_URL=http://localhost:3000
```

```bash
npm run dev
```

Open http://localhost:5173.

## Testing

Automated tests are planned. For now, check these scenarios by hand:

- A valid order is created and stock goes down.
- An order larger than the stock returns 409.
- Two simultaneous orders for the last item give exactly one 201 and one 409.
- If one item in an order fails, no stock changes and no order is saved.

## Planned features

- Automated tests (Vitest, Supertest)
- Product management (create, edit, restock)
- Order cancellation with stock restored
- Idempotent order creation (no duplicate orders on retry)
- Login and user roles
- Multiple store locations
- Low-stock alerts
- Event-driven order processing (SQS or Kafka)
- Sales dashboard
- Docker and CI/CD with GitHub Actions
