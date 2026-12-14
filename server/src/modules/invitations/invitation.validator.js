import { z } from "zod";

export const createInvitationSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email()
      .max(254)
      .transform((value) => value.toLowerCase()),

    role: z.enum(["inventory_manager", "sales_staff"]),
  })
  .strict();

export const acceptInvitationSchema = z
  .object({
    token: z.string().min(32).max(500),
  })
  .strict();

export const changeMemberRoleSchema = z
  .object({
    role: z.enum(["inventory_manager", "sales_staff"]),
  })
  .strict();

export const updateMemberStatusSchema = z
  .object({
    status: z.enum(["active", "suspended"]),
  })
  .strict();
