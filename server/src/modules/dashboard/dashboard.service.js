import SalesOrder from "../sales-orders/salesOrder.model.js";
import PurchaseOrderItem from "../purchases/purchaseOrderItem.model.js";
import Inventory from "../inventory/inventory.model.js";
import Return from "../returns/return.model.js";

function getDateRange(filters) {
  const to = filters.to ? new Date(filters.to) : new Date();

  const from = filters.from
    ? new Date(filters.from)
    : new Date(to.getTime() - 29 * 24 * 60 * 60 * 1000);

  // Date-only filters include the entire selected end date.
  if (filters.to && /^\d{4}-\d{2}-\d{2}$/.test(filters.to)) {
    to.setUTCHours(23, 59, 59, 999);
  }

  return { from, to };
}

export async function getDashboardOverview(req, filters) {
  const organizationId = req.organizationId;
  const { from, to } = getDateRange(filters);

  const salesMatch = {
    organizationId,
    status: "fulfilled",
    fulfilledAt: { $gte: from, $lte: to },
  };

  const returnMatch = {
    organizationId,
    createdAt: { $gte: from, $lte: to },
  };

  const [sales, purchaseSpending, inventorySummary, returns, salesTrend] =
    await Promise.all([
      SalesOrder.aggregate([
        { $match: salesMatch },
        {
          $group: {
            _id: "$currency",
            orderCount: { $sum: 1 },
            revenue: { $sum: "$totalAmount" },
          },
        },
        {
          $project: {
            _id: 0,
            currency: "$_id",
            orderCount: 1,
            revenue: 1,
          },
        },
      ]),

      PurchaseOrderItem.aggregate([
        {
          $match: {
            organizationId,
            receivedQuantity: { $gt: 0 },
          },
        },
        {
          $lookup: {
            from: "purchaseorders",
            localField: "purchaseOrderId",
            foreignField: "_id",
            as: "order",
          },
        },
        { $unwind: "$order" },
        {
          $match: {
            "order.organizationId": organizationId,
            "order.status": { $in: ["received", "partially_received"] },
            "order.receivedAt": { $gte: from, $lte: to },
          },
        },
        {
          $group: {
            _id: "$order.currency",
            spending: {
              $sum: {
                $multiply: ["$receivedQuantity", "$unitCost"],
              },
            },
          },
        },
        {
          $project: {
            _id: 0,
            currency: "$_id",
            spending: 1,
          },
        },
      ]),

      Inventory.aggregate([
        {
          $match: { organizationId },
        },
        {
          $lookup: {
            from: "products",
            localField: "productId",
            foreignField: "_id",
            as: "product",
          },
        },
        { $unwind: "$product" },
        {
          $match: {
            "product.organizationId": organizationId,
            "product.status": "active",
          },
        },
        {
          $group: {
            _id: null,
            inventoryRecords: { $sum: 1 },
            quantityOnHand: { $sum: "$quantityOnHand" },
            quantityReserved: { $sum: "$quantityReserved" },
            quantityAvailable: {
              $sum: {
                $subtract: ["$quantityOnHand", "$quantityReserved"],
              },
            },
            inventoryValue: {
              $sum: {
                $multiply: ["$quantityOnHand", "$product.costPrice"],
              },
            },
            lowStockCount: {
              $sum: {
                $cond: [
                  {
                    $lte: [
                      {
                        $subtract: ["$quantityOnHand", "$quantityReserved"],
                      },
                      "$reorderLevel",
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
        { $project: { _id: 0 } },
      ]),

      Return.aggregate([
        { $match: returnMatch },
        {
          $group: {
            _id: "$currency",
            returnCount: { $sum: 1 },
            refundTotal: { $sum: "$refundAmount" },
          },
        },
        {
          $project: {
            _id: 0,
            currency: "$_id",
            returnCount: 1,
            refundTotal: 1,
          },
        },
      ]),

      SalesOrder.aggregate([
        { $match: salesMatch },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$fulfilledAt",
              },
            },
            orderCount: { $sum: 1 },
            revenue: { $sum: "$totalAmount" },
          },
        },
        { $sort: { _id: 1 } },
        {
          $project: {
            _id: 0,
            date: "$_id",
            orderCount: 1,
            revenue: 1,
          },
        },
      ]),
    ]);

  return {
    dateRange: { from, to },
    sales,
    purchaseSpending,
    inventory: inventorySummary[0] || {
      inventoryRecords: 0,
      quantityOnHand: 0,
      quantityReserved: 0,
      quantityAvailable: 0,
      inventoryValue: 0,
      lowStockCount: 0,
    },
    returns,
    salesTrend,
  };
}
