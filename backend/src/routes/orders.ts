import { Router } from "express";
import { createOrderSchema } from "../schemas/order.js";
import { createOrder } from "../services/orderService.js";

export const ordersRouter = Router();

ordersRouter.post("/", async (req, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", details: parsed.error.issues });
    return;
  }
  const order = await createOrder(parsed.data);
  res.status(201).json(order);
});
