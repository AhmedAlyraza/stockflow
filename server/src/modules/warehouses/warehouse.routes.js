import { Router } from "express";

import {
  createWarehouse,
  listWarehouses,
  getWarehouse,
  updateWarehouse,
  archiveWarehouse,
  setDefaultWarehouse,
} from "./warehouse.controller.js";

import {
  createWarehouseSchema,
  updateWarehouseSchema,
  listWarehousesSchema,
} from "./warehouse.validator.js";

import { validate } from "../../middlewares/validate.middleware.js";
import { authenticate } from "../auth/auth.middleware.js";
import { requireOrganization } from "../../middlewares/organization.middleware.js";
import { requirePermission } from "../../middlewares/permission.middleware.js";

const router = Router();

router.use(authenticate);
router.use(requireOrganization);

router.get(
  "/",
  requirePermission("warehouses:read"),
  validate(listWarehousesSchema, "query"),
  listWarehouses
);

router.post(
  "/",
  requirePermission("warehouses:create"),
  validate(createWarehouseSchema),
  createWarehouse
);

router.get(
  "/:warehouseId",
  requirePermission("warehouses:read"),
  getWarehouse
);

router.patch(
  "/:warehouseId",
  requirePermission("warehouses:update"),
  validate(updateWarehouseSchema),
  updateWarehouse
);

router.patch(
  "/:warehouseId/default",
  requirePermission("warehouses:update"),
  setDefaultWarehouse
);

router.delete(
  "/:warehouseId",
  requirePermission("warehouses:archive"),
  archiveWarehouse
);

export default router;
