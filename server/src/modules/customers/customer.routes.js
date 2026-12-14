import { Router } from "express";

import { authenticate } from "../auth/auth.middleware.js";
import { requireOrganization } from "../../middlewares/organization.middleware.js";
import { requirePermission } from "../../middlewares/permission.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";

import {
  createCustomerSchema,
  updateCustomerSchema,
  listCustomersSchema,
  customerIdSchema,
} from "./customer.validator.js";

import {
  createCustomerController,
  listCustomersController,
  getCustomerController,
  updateCustomerController,
  archiveCustomerController,
} from "./customer.controller.js";

const router = Router();

router.use(authenticate, requireOrganization);

router.get(
  "/",
  requirePermission("customer:read"),
  validate({ query: listCustomersSchema }),
  listCustomersController,
);

router.post(
  "/",
  requirePermission("customer:create"),
  validate({ body: createCustomerSchema }),
  createCustomerController,
);

router.get(
  "/:customerId",
  requirePermission("customer:read"),
  validate({ params: customerIdSchema }),
  getCustomerController,
);

router.patch(
  "/:customerId",
  requirePermission("customer:update"),
  validate({ params: customerIdSchema, body: updateCustomerSchema }),
  updateCustomerController,
);

router.delete(
  "/:customerId",
  requirePermission("customer:archive"),
  validate({ params: customerIdSchema }),
  archiveCustomerController,
);

export default router;
