import { z } from "zod";

export const createOrganizationSchema = z
  .object({
    name: z.string().trim().min(2).max(100),

    industry: z.string().trim().max(80).optional(),

    size: z
      .enum(["solo", "2-10", "11-50", "51-200", "200+"])
      .optional(),

    timezone: z.string().trim().min(1).max(80).optional(),

    currency: z
      .string()
      .trim()
      .length(3)
      .transform((value) => value.toUpperCase())
      .optional(),
  })
  .strict();

export const updateOrganizationSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),

    industry: z.string().trim().max(80).optional(),

    size: z.enum(["solo", "2-10", "11-50", "51-200", "200+"]).optional(),

    timezone: z.string().trim().min(1).max(80).optional(),

    currency: z
      .string()
      .trim()
      .length(3)
      .transform((value) => value.toUpperCase())
      .optional(),

    logoUrl: z.string().url().nullable().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required.",
  });
