import express from 'express'
import cors from "cors";
import "dotenv/config";
import { pool } from './db.js';
import { errorHandler } from './errors.js';
import { ordersRouter } from './routes/orders.js';

export const app = express()

app.use(cors({ origin: process.env.FRONTEND_URL }));
app.use(express.json())

app.get("/api/health", (_req, res)=>{
    res.status(200).json({message: "All good"})
})

app.get("/api/products", async (req, res) =>{
    const {rows} = await pool.query(
        `SELECT id, sku, name,
            price_in_paise AS "priceInPaise",
            stock
        FROM products
        ORDER BY name`
    )
    res.json(rows)
})

app.use("/api/orders", ordersRouter)

app.use(errorHandler)

export default app;
