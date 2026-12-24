import { Router } from "express";
import { createOrderSchema, orderIdSchema } from "../schemas/order.js";
import { createOrder, getOrder, listOrders } from "../services/orderService.js";

export const ordersRouter = Router();

ordersRouter.get("/", async (_req, res) => {
  res.json(await listOrders());
});

ordersRouter.get("/:id", async (req, res) => {
  const parsed = orderIdSchema.safeParse(req.params.id);
  if (!parsed.success) {
    res.status(400).json({ error: "Order ID must be a positive integer" });
    return;
  }
  res.json(await getOrder(parsed.data));
});

ordersRouter.post("/", async (req, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", details: parsed.error.issues });
    return;
  }
  const order = await createOrder(parsed.data);
  res.status(201).json(order);
});
