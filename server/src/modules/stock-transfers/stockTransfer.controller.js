import {
  createStockTransfer,
  listStockTransfers,
  getStockTransferDetails,
  updateStockTransfer,
  dispatchStockTransfer,
  receiveStockTransfer,
  cancelStockTransfer,
} from "./stockTransfer.service.js";

function sendSuccess(res, message, data, statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

export async function createTransfer(req, res, next) {
  try {
    const data = await createStockTransfer(
      req,
      req.validated.body
    );

    return sendSuccess(
      res,
      "Stock transfer created successfully.",
      data,
      201
    );
  } catch (error) {
    next(error);
  }
}

export async function listTransfers(req, res, next) {
  try {
    const data = await listStockTransfers(
      req,
      req.validated.query
    );

    return sendSuccess(
      res,
      "Stock transfers retrieved successfully.",
      data
    );
  } catch (error) {
    next(error);
  }
}

export async function getTransfer(req, res, next) {
  try {
    const data = await getStockTransferDetails(
      req,
      req.validated.params.stockTransferId
    );

    return sendSuccess(
      res,
      "Stock transfer retrieved successfully.",
      data
    );
  } catch (error) {
    next(error);
  }
}

export async function updateTransfer(req, res, next) {
  try {
    const data = await updateStockTransfer(
      req,
      req.validated.params.stockTransferId,
      req.validated.body
    );

    return sendSuccess(
      res,
      "Stock transfer updated successfully.",
      data
    );
  } catch (error) {
    next(error);
  }
}

export async function dispatchTransfer(req, res, next) {
  try {
    const data = await dispatchStockTransfer(
      req,
      req.validated.params.stockTransferId
    );

    return sendSuccess(
      res,
      "Stock transfer dispatched successfully.",
      data
    );
  } catch (error) {
    next(error);
  }
}

export async function receiveTransfer(req, res, next) {
  try {
    const data = await receiveStockTransfer(
      req,
      req.validated.params.stockTransferId,
      req.validated.body
    );

    return sendSuccess(
      res,
      "Stock transfer received successfully.",
      data
    );
  } catch (error) {
    next(error);
  }
}

export async function cancelTransfer(req, res, next) {
  try {
    const data = await cancelStockTransfer(
      req,
      req.validated.params.stockTransferId,
      req.validated.body
    );

    return sendSuccess(
      res,
      "Stock transfer cancelled successfully.",
      data
    );
  } catch (error) {
    next(error);
  }
}
