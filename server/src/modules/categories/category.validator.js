
import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Invalid ID");

const categoryFields = {
  name: z.string().trim().min(2).max(100),

  description: z.string().trim().max(1000).optional(),

  parentId: objectIdSchema.nullable().optional(),
};

export const createCategorySchema = z
  .object(categoryFields)
  .strict();

export const updateCategorySchema = z
  .object({
    name: categoryFields.name.optional(),
    description: categoryFields.description,
    parentId: categoryFields.parentId,
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field must be provided"
  );

export const categoryIdParamSchema = z
  .object({
    categoryId: objectIdSchema,
  })
  .strict();

export const categoryListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(50),
    search: z.string().trim().max(100).optional(),
    parentId: objectIdSchema.nullable().optional(),
    status: z.enum(["active", "archived"]).optional(),
  })
  .strict();
