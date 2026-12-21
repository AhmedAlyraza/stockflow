import { Router } from "express";

import {
  createTransfer,
  listTransfers,
  getTransfer,
  updateTransfer,
  dispatchTransfer,
  receiveTransfer,
  cancelTransfer,
} from "./stockTransfer.controller.js";

import {
  createStockTransferSchema,
  updateStockTransferSchema,
  listStockTransfersSchema,
  receiveStockTransferSchema,
  cancelStockTransferSchema,
  stockTransferIdSchema,
  emptyStockTransferBodySchema,
} from "./stockTransfer.validator.js";

import { validate } from "../../middlewares/validate.middleware.js";
import { authenticate } from "../auth/auth.middleware.js";
import { requireOrganization } from "../../middlewares/organization.middleware.js";
import { requirePermission } from "../../middlewares/permission.middleware.js";

const router = Router();

router.use(authenticate);
router.use(requireOrganization);

router.get(
  "/",
  requirePermission("inventory:read"),
  validate({ query: listStockTransfersSchema }),
  listTransfers
);

router.post(
  "/",
  requirePermission("inventory:transfer"),
  validate({ body: createStockTransferSchema }),
  createTransfer
);

router.get(
  "/:stockTransferId",
  requirePermission("inventory:read"),
  validate({ params: stockTransferIdSchema }),
  getTransfer
);

router.patch(
  "/:stockTransferId",
  requirePermission("inventory:transfer"),
  validate({
    params: stockTransferIdSchema,
    body: updateStockTransferSchema,
  }),
  updateTransfer
);

router.post(
  "/:stockTransferId/dispatch",
  requirePermission("inventory:transfer"),
  validate({
    params: stockTransferIdSchema,
    body: emptyStockTransferBodySchema,
  }),
  dispatchTransfer
);

router.post(
  "/:stockTransferId/receive",
  requirePermission("inventory:transfer"),
  validate({
    params: stockTransferIdSchema,
    body: receiveStockTransferSchema,
  }),
  receiveTransfer
);

router.post(
  "/:stockTransferId/cancel",
  requirePermission("inventory:transfer"),
  validate({
    params: stockTransferIdSchema,
    body: cancelStockTransferSchema,
  }),
  cancelTransfer
);

export default router;
