
import { Router } from "express";

import {
  createReturnController,
  listReturnsController,
  getReturnController,
} from "./return.controller.js";

import {
  createReturnSchema,
  listReturnsSchema,
  returnIdSchema,
} from "./return.validator.js";

import { validate } from "../../middlewares/validate.middleware.js";
import { authenticate } from "../auth/auth.middleware.js";
import { requireOrganization } from "../../middlewares/organization.middleware.js";
import { requirePermission } from "../../middlewares/permission.middleware.js";

const router = Router();

router.use(authenticate);
router.use(requireOrganization);

router.get(
  "/",
  requirePermission("salesOrders:read"),
  validate({ query: listReturnsSchema }),
  listReturnsController,
);

router.post(
  "/",
  requirePermission("salesOrders:fulfill"),
  validate({ body: createReturnSchema }),
  createReturnController,
);

router.get(
  "/:returnId",
  requirePermission("salesOrders:read"),
  validate({ params: returnIdSchema }),
  getReturnController,
);

export default router;
