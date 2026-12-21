
import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Invalid MongoDB ID.");

const currencySchema = z
  .string()
  .trim()
  .length(3)
  .transform((value) => value.toUpperCase());

const purchaseStatuses = [
  "draft",
  "ordered",
  "partially_received",
  "received",
  "cancelled",
];

const purchaseItemSchema = z
  .object({
    productId: objectIdSchema,

    quantity: z
      .number()
      .int()
      .positive()
      .max(Number.MAX_SAFE_INTEGER),

    unitCost: z
      .number()
      .int()
      .nonnegative()
      .max(Number.MAX_SAFE_INTEGER),

    notes: z.string().trim().max(500).optional().default(""),
  })
  .strict();

const uniqueProducts = (items) =>
  new Set(items.map((item) => item.productId)).size === items.length;

// CREATE PURCHASE ORDER
export const createPurchaseOrderSchema = z
  .object({
    supplierId: objectIdSchema,
    warehouseId: objectIdSchema,

    expectedAt: z
      .string()
      .datetime()
      .nullable()
      .optional(),

    currency: currencySchema.optional().default("PKR"),

    notes: z.string().trim().max(2000).optional().default(""),

    items: z
      .array(purchaseItemSchema)
      .min(1, "At least one purchase item is required.")
      .max(200, "A purchase order cannot exceed 200 items.")
      .refine(uniqueProducts, {
        message: "A product can only appear once in a purchase order.",
      }),
  })
  .strict();

// UPDATE DRAFT PURCHASE ORDER
export const updatePurchaseOrderSchema = z
  .object({
    supplierId: objectIdSchema.optional(),
    warehouseId: objectIdSchema.optional(),

    expectedAt: z
      .string()
      .datetime()
      .nullable()
      .optional(),

    currency: currencySchema.optional(),

    notes: z.string().trim().max(2000).optional(),

    items: z
      .array(purchaseItemSchema)
      .min(1)
      .max(200)
      .refine(uniqueProducts, {
        message: "A product can only appear once in a purchase order.",
      })
      .optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for updating.",
  });

// LIST AND FILTER PURCHASE ORDERS
export const listPurchaseOrdersSchema = z
  .object({
    search: z.string().trim().max(100).optional(),

    status: z
      .enum([...purchaseStatuses, "all"])
      .optional()
      .default("all"),

    supplierId: objectIdSchema.optional(),
    warehouseId: objectIdSchema.optional(),

    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(20),

    sortBy: z
      .enum(["createdAt", "updatedAt", "expectedAt", "purchaseNumber"])
      .default("createdAt"),

    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  })
  .strict();

// RECEIVE STOCK
export const receivePurchaseOrderSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            purchaseOrderItemId: objectIdSchema,

            quantity: z
              .number()
              .int()
              .positive()
              .max(Number.MAX_SAFE_INTEGER),

            notes: z.string().trim().max(500).optional().default(""),
          })
          .strict(),
      )
      .min(1, "At least one item must be received.")
      .max(200)
      .refine(
        (items) =>
          new Set(items.map((item) => item.purchaseOrderItemId)).size ===
          items.length,
        {
          message: "A purchase order item can only appear once per receipt.",
        },
      ),
  })
  .strict();

// CANCEL PURCHASE ORDER
export const cancelPurchaseOrderSchema = z
  .object({
    cancellationReason: z
      .string()
      .trim()
      .min(3, "Please provide a cancellation reason.")
      .max(500),
  })
  .strict();

// ROUTE PARAMETERS
export const purchaseOrderIdSchema = z
  .object({
    purchaseOrderId: objectIdSchema,
  })
  .strict();

export const purchaseOrderItemIdSchema = z
  .object({
    purchaseOrderId: objectIdSchema,
    itemId: objectIdSchema,
  })
  .strict();

// EMPTY BODY FOR ACTIONS THAT REQUIRE NO BODY
export const emptyPurchaseBodySchema = z.object({}).strict();
