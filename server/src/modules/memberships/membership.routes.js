import { Router } from "express";

import { authenticate } from "../auth/auth.middleware.js";
import { requireOrganization } from "../../middlewares/organization.middleware.js";
import { requireOrganizationOwner } from "../../middlewares/organization-owner.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";

import {
  changeMemberRoleSchema,
  updateMemberStatusSchema,
} from "../invitations/invitation.validator.js";

import {
  getMembersController,
  changeMemberRoleController,
  updateMemberStatusController,
  removeMemberController,
} from "./membership.controller.js";

const router = Router();

router.use(authenticate);
router.use(requireOrganization);
router.use(requireOrganizationOwner);

router.get("/", getMembersController);

router.patch(
  "/:membershipId/role",
  validate(changeMemberRoleSchema),
  changeMemberRoleController,
);

router.patch(
  "/:membershipId/status",
  validate(updateMemberStatusSchema),
  updateMemberStatusController,
);

router.delete(
  "/:membershipId",
  removeMemberController,
);

export default router;
