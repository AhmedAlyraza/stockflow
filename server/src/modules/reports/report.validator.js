
import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid ID.");

const dateInput = z.string().refine((value) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  }

  return !Number.isNaN(Date.parse(value));
}, "Invalid date.");

export const reportQuerySchema = z.object({
  from: dateInput.optional(),
  to: dateInput.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}).strict().refine(
  (data) =>
    !data.from ||
    !data.to ||
    new Date(data.from) <= new Date(data.to),
  {
    message: "Start date cannot be after end date.",
    path: ["from"],
  },
);

export const inventoryReportQuerySchema = reportQuerySchema.extend({
  warehouseId: objectId.optional(),
  lowStock: z.enum(["true", "false"]).optional(),
}).strict();

export const movementReportQuerySchema = reportQuerySchema.extend({
  warehouseId: objectId.optional(),
  productId: objectId.optional(),
  type: z.enum([
    "opening_stock",
    "purchase_received",
    "sale_fulfilled",
    "adjustment_in",
    "adjustment_out",
    "reservation",
    "reservation_release",
    "transfer_in",
    "transfer_out",
    "return_received",
  ]).optional(),
}).strict();
