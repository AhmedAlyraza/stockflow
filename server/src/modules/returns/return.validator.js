
import mongoose from "mongoose";
import { z } from "zod";

const objectId = z.string().refine(
  (value) => mongoose.isValidObjectId(value),
  "Invalid ID.",
);

const returnItemSchema = z.object({
  salesOrderItemId: objectId,
  quantity: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  disposition: z.enum(["restock", "damaged"]),
  notes: z.string().trim().max(500).optional().default(""),
});

export const createReturnSchema = z.object({
  salesOrderId: objectId,
  reason: z.string().trim().max(1000).optional().default(""),
  refundAmount: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).optional(),
  refundMethod: z.enum([
    "none",
    "cash",
    "bank_transfer",
    "card",
    "store_credit",
  ]).optional().default("none"),
  items: z.array(returnItemSchema).min(1).max(100),
}).superRefine((data, ctx) => {
  const ids = data.items.map((item) => item.salesOrderItemId);

  if (new Set(ids).size !== ids.length) {
    ctx.addIssue({
      code: "custom",
      path: ["items"],
      message: "Duplicate sales order items are not allowed.",
    });
  }

  if (data.refundMethod === "none" && data.refundAmount > 0) {
    ctx.addIssue({
      code: "custom",
      path: ["refundMethod"],
      message: "A refund method is required for a positive refund.",
    });
  }
});

export const listReturnsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  salesOrderId: objectId.optional(),
});

export const returnIdSchema = z.object({
  returnId: objectId,
});
