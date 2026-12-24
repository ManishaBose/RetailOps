import { z } from "zod";

export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().positive().max(1000),
      }),
    )
    .min(1),
});

// Digits only, and within Postgres INTEGER range so the query can't fail with a 500
export const orderIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .pipe(z.number().max(2147483647));

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
