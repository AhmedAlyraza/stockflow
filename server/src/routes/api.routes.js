import { Router } from "express";

import authRoutes from "../modules/auth/auth.routes.js";
import organizationRoutes from "../modules/organizations/organization.routes.js";
import invitationRoutes from "../modules/invitations/invitation.routes.js";
import membershipRoutes from "../modules/memberships/membership.routes.js";

const router = Router();

router.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "StockFlow API v1",
  });
});

router.use("/auth", authRoutes);
router.use("/organizations", organizationRoutes);
router.use("/invitations", invitationRoutes);
router.use("/members", membershipRoutes);

export default router;
