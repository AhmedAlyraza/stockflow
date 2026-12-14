import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Invalid MongoDB ID.");

const idempotencyKeySchema = z
  .string()
  .trim()
  .min(8)
  .max(150);

export const listInventorySchema = z
  .object({
    warehouseId: objectIdSchema.optional(),
    productId: objectIdSchema.optional(),
    search: z.string().trim().max(100).optional(),
    lowStock: z.enum(["true", "false"]).optional(),
    page: z.coerce.number().int().min(1).max(100000).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();

export const stockAdjustmentSchema = z
  .object({
    warehouseId: objectIdSchema,
    productId: objectIdSchema,
    direction: z.enum(["in", "out"]),
    quantity: z.number().int().positive().safe(),
    reason: z.string().trim().min(3).max(500),
    idempotencyKey: idempotencyKeySchema,
  })
  .strict();
