import { Router } from "express";

import { authenticate } from "../auth/auth.middleware.js";
import { requireOrganization } from "../../middlewares/organization.middleware.js";
import { requirePermission } from "../../middlewares/permission.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";

import {
  createSupplierSchema,
  updateSupplierSchema,
  listSuppliersSchema,
  supplierIdSchema,
} from "./supplier.validator.js";

import {
  createSupplierController,
  listSuppliersController,
  getSupplierController,
  updateSupplierController,
  archiveSupplierController,
} from "./supplier.controller.js";

const router = Router();

router.use(authenticate, requireOrganization);

router.get(
  "/",
  requirePermission("supplier:read"),
  validate({ query: listSuppliersSchema }),
  listSuppliersController,
);

router.post(
  "/",
  requirePermission("supplier:create"),
  validate({ body: createSupplierSchema }),
  createSupplierController,
);

router.get(
  "/:supplierId",
  requirePermission("supplier:read"),
  validate({ params: supplierIdSchema }),
  getSupplierController,
);

router.patch(
  "/:supplierId",
  requirePermission("supplier:update"),
  validate({ params: supplierIdSchema, body: updateSupplierSchema }),
  updateSupplierController,
);

router.delete(
  "/:supplierId",
  requirePermission("supplier:archive"),
  validate({ params: supplierIdSchema }),
  archiveSupplierController,
);

export default router;
