import { Router } from "express";

import {
  createOrganizationController,
  getMyOrganizationsController,
  getCurrentOrganizationController,
  updateCurrentOrganizationController,
} from "./organization.controller.js";

import {
  createOrganizationSchema,
  updateOrganizationSchema,
} from "./organization.validator.js";

import { authenticate } from "../auth/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { requireOrganization } from "../../middlewares/organization.middleware.js";
import { requirePermission } from "../../middlewares/permission.middleware.js";

const router = Router();

router.use(authenticate);

// A user can list their own active organization memberships.
router.get("/", getMyOrganizationsController);

// Create an organization and become its Owner.
router.post(
  "/",
  validate(createOrganizationSchema),
  createOrganizationController,
);

// These routes require a verified active organization membership.
router.get(
  "/current",
  requireOrganization,
  getCurrentOrganizationController,
);

router.patch(
  "/current",
  requireOrganization,
  requirePermission("organization:update"),
  validate(updateOrganizationSchema),
  updateCurrentOrganizationController,
);

export default router;
