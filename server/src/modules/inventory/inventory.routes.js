import { Router } from "express";

import { adjustInventory } from "./inventory.controller.js";
import { stockAdjustmentSchema } from "./inventory.validator.js";

import { validate } from "../../middlewares/validate.middleware.js";
import { authenticate } from "../auth/auth.middleware.js";
import { requireOrganization } from "../../middlewares/organization.middleware.js";
import { requirePermission } from "../../middlewares/permission.middleware.js";

const router = Router();

router.use(authenticate);
router.use(requireOrganization);

router.post(
  "/adjustments",
  requirePermission("inventory:adjust"),
  validate(stockAdjustmentSchema),
  adjustInventory
);

export default router;
