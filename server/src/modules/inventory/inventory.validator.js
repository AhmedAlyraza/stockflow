
import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Invalid MongoDB ID.");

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

// Stock adjustments must be performed through a dedicated,
// permission-protected service that records a stock movement.
export const stockAdjustmentSchema = z
  .object({
    warehouseId: objectIdSchema,
    productId: objectIdSchema,
    quantityChange: z
      .number()
      .int()
      .safe()
      .refine((value) => value !== 0, {
        message: "Quantity change cannot be zero.",
      }),
    reason: z.string().trim().min(3).max(500),
  })
  .strict();
