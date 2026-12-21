
import { Router } from "express";

import {
  createSales,
  listSales,
  getSales,
  updateSales,
  confirmSales,
  fulfillSales,
  cancelSales,
} from "./sales.controller.js";

import {
  createSalesOrderSchema,
  updateSalesOrderSchema,
  listSalesOrdersSchema,
  salesOrderIdSchema,
  cancelSalesOrderSchema,
  emptySalesBodySchema,
} from "./sales.validator.js";

import { validate } from "../../middlewares/validate.middleware.js";
import { authenticate } from "../auth/auth.middleware.js";
import { requireOrganization } from "../../middlewares/organization.middleware.js";
import { requirePermission } from "../../middlewares/permission.middleware.js";

const router = Router();

router.use(authenticate);
router.use(requireOrganization);

router.get(
  "/",
  requirePermission("salesOrders:read"),
  validate({ query: listSalesOrdersSchema }),
  listSales,
);

router.post(
  "/",
  requirePermission("salesOrders:create"),
  validate({ body: createSalesOrderSchema }),
  createSales,
);

router.get(
  "/:salesOrderId",
  requirePermission("salesOrders:read"),
  validate({ params: salesOrderIdSchema }),
  getSales,
);

router.patch(
  "/:salesOrderId",
  requirePermission("salesOrders:update"),
  validate({
    params: salesOrderIdSchema,
    body: updateSalesOrderSchema,
  }),
  updateSales,
);

router.post(
  "/:salesOrderId/confirm",
  requirePermission("salesOrders:confirm"),
  validate({
    params: salesOrderIdSchema,
    body: emptySalesBodySchema,
  }),
  confirmSales,
);

router.post(
  "/:salesOrderId/fulfill",
  requirePermission("salesOrders:fulfill"),
  validate({
    params: salesOrderIdSchema,
    body: emptySalesBodySchema,
  }),
  fulfillSales,
);

router.post(
  "/:salesOrderId/cancel",
  requirePermission("salesOrders:cancel"),
  validate({
    params: salesOrderIdSchema,
    body: cancelSalesOrderSchema,
  }),
  cancelSales,
);

export default router;
