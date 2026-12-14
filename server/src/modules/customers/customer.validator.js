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

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .refine(
    (value) => value === "" || z.email().safeParse(value).success,
    "Enter a valid email address.",
  );

const optionalEmail = emailField.optional().default("");

export const createCustomerSchema = z
  .object({
    name: z.string().trim().min(2).max(150),
    contactPerson: z.string().trim().max(100).optional().default(""),
    email: optionalEmail,
    phone: z.string().trim().max(30).optional().default(""),
    taxNumber: z.string().trim().max(100).optional().default(""),
    billingAddress: addressSchema.optional().default({}),
    shippingAddress: addressSchema.optional().default({}),
    creditLimit: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).optional().default(0),
    paymentTermsDays: z.number().int().min(0).max(365).optional().default(0),
    notes: z.string().trim().max(2000).optional().default(""),
  })
  .strict();

export const updateCustomerSchema = z
  .object({
    name: z.string().trim().min(2).max(150).optional(),
    contactPerson: z.string().trim().max(100).optional(),
    email: emailField.optional(),
    phone: z.string().trim().max(30).optional(),
    taxNumber: z.string().trim().max(100).optional(),
    billingAddress: addressSchema.optional(),
    shippingAddress: addressSchema.optional(),
    creditLimit: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).optional(),
    paymentTermsDays: z.number().int().min(0).max(365).optional(),
    notes: z.string().trim().max(2000).optional(),
    status: z.enum(["active", "inactive"]).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update.",
  });

export const listCustomersSchema = z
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

export const customerIdSchema = z
  .object({
    customerId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid customer ID."),
  })
  .strict();
