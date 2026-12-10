import { Router } from "express";

import authRoutes from "../modules/auth/auth.routes.js";
import organizationRoutes from "../modules/organizations/organization.routes.js";
import invitationRoutes from "../modules/invitations/invitation.routes.js";
import membershipRoutes from "../modules/memberships/membership.routes.js";
import productRoutes from "../modules/products/product.routes.js";
import categoryRoutes from "../modules/categories/category.routes.js";
import warehouseRoutes from "../modules/warehouses/warehouse.routes.js";

const router = Router();

router.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "StockFlow API v1",
  });
});
router.use("/warehouses", warehouseRoutes);
router.use("/auth", authRoutes);
router.use("/organizations", organizationRoutes);
router.use("/invitations", invitationRoutes);
router.use("/members", membershipRoutes);
router.use("/products", productRoutes);
router.use("/categories", categoryRoutes);

export default router;
