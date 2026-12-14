
import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Invalid ID");

const moneySchema = z
  .number()
  .int()
  .min(0)
  .max(Number.MAX_SAFE_INTEGER);

const productFields = {
  name: z.string().trim().min(2).max(150),

  description: z.string().trim().max(2000).optional(),

  sku: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-zA-Z0-9_-]+$/, "SKU contains invalid characters")
    .transform((value) => value.toUpperCase()),

  barcode: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .nullable()
    .optional(),

  categoryId: objectIdSchema.nullable().optional(),

  unit: z.enum([
    "piece",
    "kg",
    "gram",
    "litre",
    "metre",
    "box",
    "pack",
  ]).optional(),

  productType: z.enum(["physical", "service"]).optional(),

  costPrice: moneySchema,

  sellingPrice: moneySchema,

  lowStockThreshold: z
    .number()
    .int()
    .min(0)
    .max(Number.MAX_SAFE_INTEGER)
    .optional(),

  imageUrl: z.string().trim().url().max(2048).nullable().optional(),
};

export const createProductSchema = z
  .object(productFields)
  .strict();

export const updateProductSchema = z
  .object({
    name: productFields.name.optional(),
    description: productFields.description,
    sku: productFields.sku.optional(),
    barcode: productFields.barcode,
    categoryId: productFields.categoryId,
    unit: productFields.unit,
    productType: productFields.productType,
    costPrice: productFields.costPrice.optional(),
    sellingPrice: productFields.sellingPrice.optional(),
    lowStockThreshold: productFields.lowStockThreshold,
    imageUrl: productFields.imageUrl,
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field must be provided"
  );

export const productIdParamSchema = z
  .object({
    productId: objectIdSchema,
  })
  .strict();

export const productListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().max(100).optional(),
    categoryId: objectIdSchema.optional(),
    status: z.enum(["active", "archived"]).optional(),
    sortBy: z
      .enum(["name", "createdAt", "updatedAt", "sellingPrice"])
      .default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  })
  .strict();
