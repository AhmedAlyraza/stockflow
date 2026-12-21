import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Invalid MongoDB ID.");

const transferItemSchema = z
  .object({
    productId: objectIdSchema,

    quantity: z
      .number()
      .int()
      .positive()
      .max(Number.MAX_SAFE_INTEGER),

    notes: z.string().trim().max(500).optional().default(""),
  })
  .strict();

function hasUniqueProducts(items) {
  return (
    new Set(items.map((item) => item.productId)).size === items.length
  );
}

function hasUniqueReceivedItems(items) {
  return (
    new Set(items.map((item) => item.stockTransferItemId)).size ===
    items.length
  );
}

export const createStockTransferSchema = z
  .object({
    sourceWarehouseId: objectIdSchema,

    destinationWarehouseId: objectIdSchema,

    notes: z.string().trim().max(2000).optional().default(""),

    items: z
      .array(transferItemSchema)
      .min(1, "At least one product is required.")
      .max(200, "A transfer cannot exceed 200 products.")
      .refine(hasUniqueProducts, {
        message: "A product can only appear once in a transfer.",
      }),
  })
  .strict()
  .refine(
    (data) =>
      data.sourceWarehouseId !== data.destinationWarehouseId,
    {
      message: "Source and destination warehouses must be different.",
      path: ["destinationWarehouseId"],
    }
  );

export const updateStockTransferSchema = z
  .object({
    notes: z.string().trim().max(2000).optional(),

    items: z
      .array(transferItemSchema)
      .min(1)
      .max(200)
      .refine(hasUniqueProducts, {
        message: "A product can only appear once in a transfer.",
      })
      .optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for updating.",
  });

export const listStockTransfersSchema = z
  .object({
    search: z.string().trim().max(100).optional(),

    status: z
      .enum([
        "draft",
        "dispatched",
        "partially_received",
        "received",
        "cancelled",
        "all",
      ])
      .optional()
      .default("all"),

    sourceWarehouseId: objectIdSchema.optional(),

    destinationWarehouseId: objectIdSchema.optional(),

    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(20),

    sortBy: z
      .enum(["createdAt", "updatedAt", "transferNumber"])
      .default("createdAt"),

    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  })
  .strict();

export const receiveStockTransferSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            stockTransferItemId: objectIdSchema,

            quantity: z
              .number()
              .int()
              .positive()
              .max(Number.MAX_SAFE_INTEGER),

            notes: z.string().trim().max(500).optional().default(""),
          })
          .strict()
      )
      .min(1, "At least one item must be received.")
      .max(200)
      .refine(hasUniqueReceivedItems, {
        message: "A transfer item can only appear once per receipt.",
      }),
  })
  .strict();

export const cancelStockTransferSchema = z
  .object({
    cancellationReason: z
      .string()
      .trim()
      .min(3, "Please provide a cancellation reason.")
      .max(500),
  })
  .strict();

export const stockTransferIdSchema = z
  .object({
    stockTransferId: objectIdSchema,
  })
  .strict();

export const emptyStockTransferBodySchema = z.object({}).strict();
