import { Router } from "express";

import { authenticate } from "../auth/auth.middleware.js";
import { requireOrganization } from "../../middlewares/organization.middleware.js";
import { requireOrganizationOwner } from "../../middlewares/organization-owner.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";

import {
  createInvitationSchema,
  acceptInvitationSchema,
} from "./invitation.validator.js";

import {
  createInvitationController,
  getInvitationsController,
  acceptInvitationController,
  revokeInvitationController,
} from "./invitation.controller.js";

const router = Router();

// All invitation endpoints require an authenticated account.
router.use(authenticate);

// Accepting an invitation does not require an active organization
// header because the invitation token identifies the organization.
router.post(
  "/accept",
  validate(acceptInvitationSchema),
  acceptInvitationController,
);

// All remaining routes are organization-owner operations.
router.use(requireOrganization);
router.use(requireOrganizationOwner);

router.get("/", getInvitationsController);

router.post(
  "/",
  validate(createInvitationSchema),
  createInvitationController,
);

router.delete(
  "/:invitationId",
  revokeInvitationController,
);

export default router;
