import { Router } from "express";

import { dashboardOverviewController } from "./dashboard.controller.js";
import { dashboardQuerySchema } from "./dashboard.validator.js";

import { validate } from "../../middlewares/validate.middleware.js";
import { authenticate } from "../auth/auth.middleware.js";
import { requireOrganization } from "../../middlewares/organization.middleware.js";
import { requirePermission } from "../../middlewares/permission.middleware.js";

const router = Router();

router.use(authenticate);
router.use(requireOrganization);
router.use(requirePermission("dashboard:read"));

router.get(
  "/overview",
  validate({ query: dashboardQuerySchema }),
  dashboardOverviewController,
);

export default router;
