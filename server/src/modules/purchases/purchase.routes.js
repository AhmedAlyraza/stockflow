
import { Router } from "express";

import {
  createPurchase,
  listPurchases,
  getPurchase,
  updatePurchase,
  orderPurchase,
  receivePurchase,
  cancelPurchase,
} from "./purchase.controller.js";

import {
  createPurchaseOrderSchema,
  updatePurchaseOrderSchema,
  listPurchaseOrdersSchema,
  receivePurchaseOrderSchema,
  cancelPurchaseOrderSchema,
  purchaseOrderIdSchema,
  emptyPurchaseBodySchema,
} from "./purchase.validator.js";

import { validate } from "../../middlewares/validate.middleware.js";
import { authenticate } from "../auth/auth.middleware.js";
import { requireOrganization } from "../../middlewares/organization.middleware.js";
import { requirePermission } from "../../middlewares/permission.middleware.js";

const router = Router();

router.use(authenticate);
router.use(requireOrganization);

// List purchase orders
router.get(
  "/",
  requirePermission("purchaseOrders:read"),
  validate({ query: listPurchaseOrdersSchema }),
  listPurchases,
);

// Create purchase order
router.post(
  "/",
  requirePermission("purchaseOrders:create"),
  validate({ body: createPurchaseOrderSchema }),
  createPurchase,
);

// Get purchase order details
router.get(
  "/:purchaseOrderId",
  requirePermission("purchaseOrders:read"),
  validate({ params: purchaseOrderIdSchema }),
  getPurchase,
);

// Update purchase order
router.patch(
  "/:purchaseOrderId",
  requirePermission("purchaseOrders:update"),
  validate({
    params: purchaseOrderIdSchema,
    body: updatePurchaseOrderSchema,
  }),
  updatePurchase,
);

// Mark purchase order as ordered
router.post(
  "/:purchaseOrderId/order",
  requirePermission("purchaseOrders:order"),
  validate({
    params: purchaseOrderIdSchema,
    body: emptyPurchaseBodySchema,
  }),
  orderPurchase,
);

// Receive purchase order items
router.post(
  "/:purchaseOrderId/receive",
  requirePermission("purchaseOrders:receive"),
  validate({
    params: purchaseOrderIdSchema,
    body: receivePurchaseOrderSchema,
  }),
  receivePurchase,
);

// Cancel purchase order
router.post(
  "/:purchaseOrderId/cancel",
  requirePermission("purchaseOrders:cancel"),
  validate({
    params: purchaseOrderIdSchema,
    body: cancelPurchaseOrderSchema,
  }),
  cancelPurchase,
);

export default router;
