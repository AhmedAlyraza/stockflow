import mongoose from "mongoose";

import SalesOrder from "../sales-orders/salesOrder.model.js";
import SalesOrderItem from "../sales-orders/salesOrderItem.model.js";

import PurchaseOrder from "../purchases/purchaseOrder.model.js";
import PurchaseOrderItem from "../purchases/purchaseOrderItem.model.js";

import Inventory from "../inventory/inventory.model.js";

import StockMovement from "../inventory/stock-movement.model.js";

import Return from "../returns/return.model.js";
import ReturnItem from "../returns/returnItem.model.js";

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

function getPagination(filters) {
  const page = filters.page || 1;
  const limit = filters.limit || 20;

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

function paginationResult(page, limit, total) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}

function assertOrganizationId(organizationId) {
  if (!mongoose.isValidObjectId(organizationId)) {
    throw new Error("Invalid organization context.");
  }
}

export async function getSalesReport(req, filters) {
  const organizationId = req.organizationId;

  assertOrganizationId(organizationId);

  const { from, to } = getDateRange(filters);
  const { page, limit, skip } = getPagination(filters);

  const match = {
    organizationId,
    status: "fulfilled",
    fulfilledAt: { $gte: from, $lte: to },
  };

  const [summary, dailySales, topProducts, orders, total] = await Promise.all([
    SalesOrder.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$currency",
          orderCount: { $sum: 1 },
          revenue: { $sum: "$totalAmount" },
          subtotal: { $sum: "$subtotal" },
          tax: { $sum: "$taxAmount" },
          discounts: { $sum: "$discountAmount" },
        },
      },
      {
        $project: {
          _id: 0,
          currency: "$_id",
          orderCount: 1,
          revenue: 1,
          subtotal: 1,
          tax: 1,
          discounts: 1,
        },
      },
    ]),

    SalesOrder.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$fulfilledAt",
            },
          },
          orders: { $sum: 1 },
          revenue: { $sum: "$totalAmount" },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          date: "$_id",
          orders: 1,
          revenue: 1,
        },
      },
    ]),

    SalesOrderItem.aggregate([
      {
        $match: {
          organizationId,
        },
      },
      {
        $lookup: {
          from: "salesorders",
          localField: "salesOrderId",
          foreignField: "_id",
          as: "order",
        },
      },
      { $unwind: "$order" },
      {
        $match: {
          "order.organizationId": organizationId,
          "order.status": "fulfilled",
          "order.fulfilledAt": { $gte: from, $lte: to },
        },
      },
      {
        $group: {
          _id: "$productId",
          productName: { $first: "$productSnapshot.name" },
          sku: { $first: "$productSnapshot.sku" },
          quantitySold: { $sum: "$quantity" },
          revenue: { $sum: "$lineTotal" },
        },
      },
      { $sort: { quantitySold: -1 } },
      { $limit: 10 },
      {
        $project: {
          _id: 0,
          productId: "$_id",
          productName: 1,
          sku: 1,
          quantitySold: 1,
          revenue: 1,
        },
      },
    ]),

    SalesOrder.find(match)
      .sort({ fulfilledAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("customerId", "name")
      .populate("warehouseId", "name code")
      .lean(),

    SalesOrder.countDocuments(match),
  ]);

  return {
    dateRange: { from, to },
    summary,
    dailySales,
    topProducts,
    orders,
    pagination: paginationResult(page, limit, total),
  };
}

export async function getPurchaseReport(req, filters) {
  const organizationId = req.organizationId;

  assertOrganizationId(organizationId);

  const { from, to } = getDateRange(filters);
  const { page, limit, skip } = getPagination(filters);

  const match = {
    organizationId,
    status: { $in: ["received", "partially_received"] },
    receivedAt: { $gte: from, $lte: to },
  };

  const [orders, total, supplierSpending, dailyPurchases] = await Promise.all([
    PurchaseOrder.find(match)
      .sort({ receivedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("supplierId", "name email")
      .populate("warehouseId", "name code")
      .lean(),

    PurchaseOrder.countDocuments(match),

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
          _id: {
            supplierId: "$order.supplierId",
            currency: "$order.currency",
          },
          unitsReceived: { $sum: "$receivedQuantity" },
          spending: {
            $sum: {
              $multiply: ["$receivedQuantity", "$unitCost"],
            },
          },
        },
      },
      {
        $lookup: {
          from: "suppliers",
          localField: "_id.supplierId",
          foreignField: "_id",
          as: "supplier",
        },
      },
      {
        $unwind: {
          path: "$supplier",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: 0,
          supplierId: "$_id.supplierId",
          supplierName: "$supplier.name",
          currency: "$_id.currency",
          unitsReceived: 1,
          spending: 1,
        },
      },
      { $sort: { spending: -1 } },
    ]),

    PurchaseOrder.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            date: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$receivedAt",
              },
            },
            currency: "$currency",
          },
          orderCount: { $sum: 1 },
          orderValue: { $sum: "$totalAmount" },
        },
      },
      { $sort: { "_id.date": 1 } },
      {
        $project: {
          _id: 0,
          date: "$_id.date",
          currency: "$_id.currency",
          orderCount: 1,
          orderValue: 1,
        },
      },
    ]),
  ]);

  // Calculate actual spending from quantities received.
  const actualSpending = await PurchaseOrderItem.aggregate([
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
        amount: {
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
        amount: 1,
      },
    },
  ]);

  return {
    dateRange: { from, to },
    actualSpending,
    supplierSpending,
    dailyPurchases,
    orders,
    pagination: paginationResult(page, limit, total),
  };
}
export async function getInventoryReport(req, filters) {
  const organizationId = req.organizationId;

  assertOrganizationId(organizationId);

  const { page, limit, skip } = getPagination(filters);

  const match = { organizationId };

  if (filters.warehouseId) {
    match.warehouseId = new mongoose.Types.ObjectId(filters.warehouseId);
  }

  const pipeline = [
    { $match: match },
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
      $lookup: {
        from: "warehouses",
        localField: "warehouseId",
        foreignField: "_id",
        as: "warehouse",
      },
    },
    {
      $unwind: {
        path: "$warehouse",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $addFields: {
        quantityAvailable: {
          $subtract: ["$quantityOnHand", "$quantityReserved"],
        },
        inventoryValue: {
          $multiply: ["$quantityOnHand", "$product.costPrice"],
        },
        isLowStock: {
          $lte: [
            { $subtract: ["$quantityOnHand", "$quantityReserved"] },
            "$reorderLevel",
          ],
        },
      },
    },
  ];

  if (filters.lowStock === "true") {
    pipeline.push({ $match: { isLowStock: true } });
  } else if (filters.lowStock === "false") {
    pipeline.push({ $match: { isLowStock: false } });
  }

  const [result] = await Inventory.aggregate([
    ...pipeline,
    {
      $facet: {
        items: [
          { $sort: { "product.name": 1 } },
          { $skip: skip },
          { $limit: limit },
          {
            $project: {
              _id: 1,
              productId: 1,
              productName: "$product.name",
              sku: "$product.sku",
              unit: "$product.unit",
              costPrice: "$product.costPrice",
              warehouseId: 1,
              warehouseName: "$warehouse.name",
              quantityOnHand: 1,
              quantityReserved: 1,
              quantityAvailable: 1,
              reorderLevel: 1,
              inventoryValue: 1,
              isLowStock: 1,
            },
          },
        ],
        totals: [
          {
            $group: {
              _id: null,
              productRecords: { $sum: 1 },
              quantityOnHand: { $sum: "$quantityOnHand" },
              quantityReserved: { $sum: "$quantityReserved" },
              quantityAvailable: { $sum: "$quantityAvailable" },
              inventoryValue: { $sum: "$inventoryValue" },
              lowStockCount: {
                $sum: { $cond: ["$isLowStock", 1, 0] },
              },
            },
          },
        ],
        count: [{ $count: "total" }],
      },
    },
  ]);

  const total = result.count[0]?.total || 0;

  return {
    items: result.items,
    summary: result.totals[0] || {
      productRecords: 0,
      quantityOnHand: 0,
      quantityReserved: 0,
      quantityAvailable: 0,
      inventoryValue: 0,
      lowStockCount: 0,
    },
    pagination: paginationResult(page, limit, total),
  };
}

export async function getStockMovementReport(req, filters) {
  const organizationId = req.organizationId;

  assertOrganizationId(organizationId);

  const { from, to } = getDateRange(filters);
  const { page, limit, skip } = getPagination(filters);

  const query = {
    organizationId,
    createdAt: { $gte: from, $lte: to },
  };

  if (filters.warehouseId) query.warehouseId = filters.warehouseId;
  if (filters.productId) query.productId = filters.productId;
  if (filters.type) query.type = filters.type;

  const [movements, total] = await Promise.all([
    StockMovement.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("productId", "name sku unit")
      .populate("warehouseId", "name code")
      .populate("performedBy", "name email")
      .lean(),

    StockMovement.countDocuments(query),
  ]);

  return {
    dateRange: { from, to },
    movements,
    pagination: paginationResult(page, limit, total),
  };
}

export async function getReturnsReport(req, filters) {
  const organizationId = req.organizationId;

  assertOrganizationId(organizationId);

  const { from, to } = getDateRange(filters);
  const { page, limit, skip } = getPagination(filters);

  const match = {
    organizationId,
    createdAt: { $gte: from, $lte: to },
  };

  const [summary, byMethod, returns, returnedProducts] = await Promise.all([
    Return.aggregate([
      { $match: match },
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

    Return.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            method: "$refundMethod",
            currency: "$currency",
          },
          count: { $sum: 1 },
          refundTotal: { $sum: "$refundAmount" },
        },
      },
      {
        $project: {
          _id: 0,
          refundMethod: "$_id.method",
          currency: "$_id.currency",
          count: 1,
          refundTotal: 1,
        },
      },
    ]),

    Return.find(match)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("salesOrderId", "orderNumber")
      .populate("warehouseId", "name code")
      .lean(),

    ReturnItem.aggregate([
      { $match: { organizationId } },
      {
        $lookup: {
          from: "returns",
          localField: "returnId",
          foreignField: "_id",
          as: "return",
        },
      },
      { $unwind: "$return" },
      {
        $match: {
          "return.organizationId": organizationId,
          "return.createdAt": { $gte: from, $lte: to },
        },
      },
      {
        $group: {
          _id: {
            productId: "$productId",
            disposition: "$disposition",
          },
          productName: { $first: "$productSnapshot.name" },
          sku: { $first: "$productSnapshot.sku" },
          quantity: { $sum: "$quantity" },
          refundValue: { $sum: "$refundValue" },
        },
      },
      {
        $project: {
          _id: 0,
          productId: "$_id.productId",
          disposition: "$_id.disposition",
          productName: 1,
          sku: 1,
          quantity: 1,
          refundValue: 1,
        },
      },
      { $sort: { quantity: -1 } },
    ]),
  ]);

  const total = await Return.countDocuments(match);

  return {
    dateRange: { from, to },
    summary,
    byMethod,
    returnedProducts,
    returns,
    pagination: paginationResult(page, limit, total),
  };
}
