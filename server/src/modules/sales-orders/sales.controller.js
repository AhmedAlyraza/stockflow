
import {
  createSalesOrder,
  listSalesOrders,
  getSalesOrderDetails,
  updateSalesOrder,
  confirmSalesOrder,
  fulfillSalesOrder,
  cancelSalesOrder,
} from "./sales.service.js";

function sendSuccess(res, message, data, statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

export async function createSales(req, res, next) {
  try {
    const data = await createSalesOrder(req, req.validated.body);
    return sendSuccess(res, "Sales order created successfully.", data, 201);
  } catch (error) {
    next(error);
  }
}

export async function listSales(req, res, next) {
  try {
    const data = await listSalesOrders(req, req.validated.query);
    return sendSuccess(res, "Sales orders retrieved successfully.", data);
  } catch (error) {
    next(error);
  }
}

export async function getSales(req, res, next) {
  try {
    const data = await getSalesOrderDetails(
      req,
      req.validated.params.salesOrderId,
    );
    return sendSuccess(res, "Sales order retrieved successfully.", data);
  } catch (error) {
    next(error);
  }
}

export async function updateSales(req, res, next) {
  try {
    const data = await updateSalesOrder(
      req,
      req.validated.params.salesOrderId,
      req.validated.body,
    );
    return sendSuccess(res, "Sales order updated successfully.", data);
  } catch (error) {
    next(error);
  }
}

export async function confirmSales(req, res, next) {
  try {
    const data = await confirmSalesOrder(
      req,
      req.validated.params.salesOrderId,
    );
    return sendSuccess(res, "Sales order confirmed and stock reserved.", data);
  } catch (error) {
    next(error);
  }
}

export async function fulfillSales(req, res, next) {
  try {
    const data = await fulfillSalesOrder(
      req,
      req.validated.params.salesOrderId,
    );
    return sendSuccess(res, "Sales order fulfilled successfully.", data);
  } catch (error) {
    next(error);
  }
}

export async function cancelSales(req, res, next) {
  try {
    const data = await cancelSalesOrder(
      req,
      req.validated.params.salesOrderId,
      req.validated.body,
    );
    return sendSuccess(res, "Sales order cancelled successfully.", data);
  } catch (error) {
    next(error);
  }
}
