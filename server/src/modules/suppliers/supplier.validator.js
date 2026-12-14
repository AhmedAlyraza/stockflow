
import { z } from "zod";

const addressSchema = z
  .object({
    street: z.string().trim().max(200).optional().default(""),
    city: z.string().trim().max(100).optional().default(""),
    state: z.string().trim().max(100).optional().default(""),
    postalCode: z.string().trim().max(20).optional().default(""),
    country: z.string().trim().max(100).optional().default(""),
  })
  .strict();

const optionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .refine(
    (value) => value === "" || z.email().safeParse(value).success,
    "Enter a valid email address.",
  )
  .optional()
  .default("");

export const createSupplierSchema = z
  .object({
    name: z.string().trim().min(2).max(150),
    contactPerson: z.string().trim().max(100).optional().default(""),
    email: optionalEmail,
    phone: z.string().trim().max(30).optional().default(""),
    website: z.string().trim().max(255).optional().default(""),
    taxNumber: z.string().trim().max(100).optional().default(""),
    address: addressSchema.optional().default({}),
    notes: z.string().trim().max(2000).optional().default(""),
  })
  .strict();

export const updateSupplierSchema = z
  .object({
    name: z.string().trim().min(2).max(150).optional(),
    contactPerson: z.string().trim().max(100).optional(),
    email: optionalEmail.optional(),
    phone: z.string().trim().max(30).optional(),
    website: z.string().trim().max(255).optional(),
    taxNumber: z.string().trim().max(100).optional(),
    address: addressSchema.optional(),
    notes: z.string().trim().max(2000).optional(),
    status: z.enum(["active", "inactive"]).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update.",
  });

export const listSuppliersSchema = z
  .object({
    search: z.string().trim().max(100).optional(),
    status: z.enum(["active", "inactive", "archived", "all"]).default("active"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    sortBy: z
      .enum(["name", "createdAt", "updatedAt"])
      .default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  })
  .strict();

export const supplierIdSchema = z
  .object({
    supplierId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid supplier ID."),
  })
  .strict();
