import {
  createPurchaseOrder,
  listPurchaseOrders,
  getPurchaseOrderDetails,
  updatePurchaseOrder,
  markPurchaseOrderAsOrdered,
  receivePurchaseOrder,
  cancelPurchaseOrder,
} from "./purchase.service.js";

export async function createPurchase(req, res, next) {
  try {
    const result = await createPurchaseOrder(req, req.validated.body);

    res.status(201).json({
      success: true,
      message: "Purchase order created successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function listPurchases(req, res, next) {
  try {
    const result = await listPurchaseOrders(req, req.validated.query);

    res.status(200).json({
      success: true,
      message: "Purchase orders retrieved successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getPurchase(req, res, next) {
  try {
    const { purchaseOrderId } = req.validated.params;

    const result = await getPurchaseOrderDetails(req, purchaseOrderId);

    res.status(200).json({
      success: true,
      message: "Purchase order retrieved successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function updatePurchase(req, res, next) {
  try {
    const { purchaseOrderId } = req.validated.params;

    const result = await updatePurchaseOrder(
      req,
      purchaseOrderId,
      req.validated.body,
    );

    res.status(200).json({
      success: true,
      message: "Purchase order updated successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function orderPurchase(req, res, next) {
  try {
    const { purchaseOrderId } = req.validated.params;

    const result = await markPurchaseOrderAsOrdered(req, purchaseOrderId);

    res.status(200).json({
      success: true,
      message: "Purchase order marked as ordered.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function receivePurchase(req, res, next) {
  try {
    const { purchaseOrderId } = req.validated.params;

    const result = await receivePurchaseOrder(
      req,
      purchaseOrderId,
      req.validated.body,
    );

    res.status(200).json({
      success: true,
      message: "Purchase order items received successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function cancelPurchase(req, res, next) {
  try {
    const { purchaseOrderId } = req.validated.params;

    const result = await cancelPurchaseOrder(
      req,
      purchaseOrderId,
      req.validated.body,
    );

    res.status(200).json({
      success: true,
      message: "Purchase order cancelled successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
