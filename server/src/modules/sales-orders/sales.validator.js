
import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid ID.");

const safeMoney = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
const positiveQuantity = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);

const salesItemSchema = z.object({
  productId: objectId,
  quantity: positiveQuantity,
  unitPrice: safeMoney,
  notes: z.string().max(500).optional().default(""),
}).strict();

const uniqueProducts = (items) =>
  new Set(items.map((item) => item.productId)).size === items.length;

export const createSalesOrderSchema = z.object({
  customerId: objectId,
  warehouseId: objectId,
  currency: z.string().length(3).regex(/^[A-Za-z]{3}$/).optional().default("PKR"),
  discountAmount: safeMoney.optional().default(0),
  taxAmount: safeMoney.optional().default(0),
  notes: z.string().max(2000).optional().default(""),
  items: z.array(salesItemSchema).min(1).max(200).refine(
    uniqueProducts,
    "Duplicate products are not allowed.",
  ),
}).strict();

export const updateSalesOrderSchema = z.object({
  notes: z.string().max(2000).optional(),
  expectedAt: z.string().datetime().nullable().optional(),
  discountAmount: safeMoney.optional(),
  taxAmount: safeMoney.optional(),
  items: z.array(salesItemSchema).min(1).max(200).refine(
    uniqueProducts,
    "Duplicate products are not allowed.",
  ).optional(),
}).strict().refine(
  (data) => Object.keys(data).length > 0,
  "At least one field is required.",
);

export const listSalesOrdersSchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum(["all", "draft", "confirmed", "fulfilled", "cancelled"]).default("all"),
  customerId: objectId.optional(),
  warehouseId: objectId.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.enum(["createdAt", "updatedAt", "orderNumber", "totalAmount"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
}).strict();

export const salesOrderIdSchema = z.object({
  salesOrderId: objectId,
}).strict();

export const cancelSalesOrderSchema = z.object({
  cancellationReason: z.string().trim().min(3).max(500),
}).strict();

export const emptySalesBodySchema = z.object({}).strict();
