import { Router } from "express";

import {
  salesReportController,
  purchaseReportController,
  inventoryReportController,
  stockMovementReportController,
  returnsReportController,
} from "./report.controller.js";

import {
  reportQuerySchema,
  inventoryReportQuerySchema,
  movementReportQuerySchema,
} from "./report.validator.js";

import { validate } from "../../middlewares/validate.middleware.js";
import { authenticate } from "../auth/auth.middleware.js";
import { requireOrganization } from "../../middlewares/organization.middleware.js";
import { requirePermission } from "../../middlewares/permission.middleware.js";

const router = Router();

router.use(authenticate);
router.use(requireOrganization);
router.use(requirePermission("reports:read"));

router.get(
  "/sales",
  validate({ query: reportQuerySchema }),
  salesReportController,
);

router.get(
  "/purchases",
  validate({ query: reportQuerySchema }),
  purchaseReportController,
);

router.get(
  "/inventory",
  validate({ query: inventoryReportQuerySchema }),
  inventoryReportController,
);

router.get(
  "/stock-movements",
  validate({ query: movementReportQuerySchema }),
  stockMovementReportController,
);

router.get(
  "/returns",
  validate({ query: reportQuerySchema }),
  returnsReportController,
);

export default router;
