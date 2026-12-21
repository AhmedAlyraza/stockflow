import {
  getSalesReport,
  getPurchaseReport,
  getInventoryReport,
  getStockMovementReport,
  getReturnsReport,
} from "./report.service.js";

const handleReport = (service) => async (req, res, next) => {
  try {
    const result = await service(req, req.validated.query);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const salesReportController = handleReport(getSalesReport);
export const purchaseReportController = handleReport(getPurchaseReport);
export const inventoryReportController = handleReport(getInventoryReport);
export const stockMovementReportController = handleReport(getStockMovementReport);
export const returnsReportController = handleReport(getReturnsReport);
