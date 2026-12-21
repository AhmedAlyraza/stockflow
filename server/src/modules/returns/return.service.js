import mongoose from "mongoose";

import Return from "./return.model.js";
import ReturnItem from "./returnItem.model.js";

import SalesOrder from "../sales-orders/salesOrder.model.js";
import SalesOrderItem from "../sales-orders/salesOrderItem.model.js";

import Inventory from "../inventory/inventory.model.js";
import StockMovement from "../inventory/stock-movement.model.js";

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function runTransaction(callback) {
  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      result = await callback(session);
    });

    return result;
  } finally {
    await session.endSession();
  }
}

function generateReturnNumber() {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = new mongoose.Types.ObjectId()
    .toString()
    .slice(-8)
    .toUpperCase();

  return `RET-${date}-${suffix}`;
}

async function getOrder(session, organizationId, salesOrderId) {
  const order = await SalesOrder.findOne({
    _id: salesOrderId,
    organizationId,
  }).session(session);

  if (!order) {
    throw httpError(404, "Sales order not found.");
  }

  if (order.status !== "fulfilled") {
    throw httpError(409, "Only fulfilled sales orders can be returned.");
  }

  return order;
}

async function getOrderItems(session, organizationId, salesOrderId) {
  return SalesOrderItem.find({
    organizationId,
    salesOrderId,
  }).session(session);
}

async function getPreviouslyReturnedQuantity(
  session,
  organizationId,
  salesOrderItemId,
) {
  const result = await ReturnItem.aggregate([
    {
      $match: {
        organizationId: new mongoose.Types.ObjectId(organizationId),
        salesOrderItemId: new mongoose.Types.ObjectId(salesOrderItemId),
      },
    },
    {
      $group: {
        _id: null,
        total: { $sum: "$quantity" },
      },
    },
  ]).session(session);

  return result[0]?.total || 0;
}

async function addInventoryStock({
  session,
  organizationId,
  warehouseId,
  productId,
  quantity,
  userId,
  returnId,
  reason,
}) {
  let inventory = await Inventory.findOne({
    organizationId,
    warehouseId,
    productId,
  }).session(session);

  if (!inventory) {
    throw httpError(409, "Inventory record not found for returned product.");
  }

  const before = {
    quantityOnHand: inventory.quantityOnHand,
    quantityReserved: inventory.quantityReserved,
  };

  const updated = await Inventory.findOneAndUpdate(
    {
      _id: inventory._id,
      organizationId,
    },
    {
      $inc: { quantityOnHand: quantity },
      $set: { updatedBy: userId },
    },
    {
      returnDocument: "after",
      runValidators: true,
      session,
    },
  );

  if (!updated) {
    throw httpError(409, "Unable to update inventory for returned product.");
  }

  await StockMovement.create(
    [
      {
        organizationId,
        warehouseId,
        productId,
        type: "return_received",
        quantity,
        quantityBefore: before.quantityOnHand,
        quantityAfter: updated.quantityOnHand,
        reservedBefore: before.quantityReserved,
        reservedAfter: updated.quantityReserved,
        referenceType: "return",
        referenceId: returnId,
        reason,
        performedBy: userId,
      },
    ],
    { session },
  );

  return updated;
}

function returnResponse(returnRecord, items) {
  return {
    ...returnRecord.toObject(),
    items,
  };
}

export async function createReturn(req, data) {
  const { organizationId, user } = req;

  if (!mongoose.isValidObjectId(organizationId)) {
    throw httpError(400, "Invalid organization context.");
  }

  return runTransaction(async (session) => {
    const order = await getOrder(session, organizationId, data.salesOrderId);

    // Write to the order inside this transaction. This also serializes
    // concurrent returns against the same order.
    order.updatedBy = user._id;
    order.updatedAt = new Date();
    order.markModified("updatedAt");
    await order.save({ session });

    const orderItems = await getOrderItems(session, organizationId, order._id);

    const orderItemMap = new Map(
      orderItems.map((item) => [item._id.toString(), item]),
    );

    const preparedItems = [];
    let maximumRefund = 0;

    for (const requested of data.items) {
      const orderItem = orderItemMap.get(requested.salesOrderItemId);

      if (!orderItem) {
        throw httpError(404, "One or more sales order items were not found.");
      }

      const previouslyReturned = await getPreviouslyReturnedQuantity(
        session,
        organizationId,
        orderItem._id,
      );

      const remaining = orderItem.quantity - previouslyReturned;

      if (requested.quantity > remaining) {
        throw httpError(
          409,
          `Return quantity exceeds the remaining quantity for ${orderItem.productSnapshot.sku}.`,
        );
      }

      const unitPrice = orderItem.unitPrice;
      const refundValue = unitPrice * requested.quantity;

      if (!Number.isSafeInteger(refundValue)) {
        throw httpError(400, "Return refund value is too large.");
      }

      maximumRefund += refundValue;

      preparedItems.push({
        organizationId,
        salesOrderItemId: orderItem._id,
        productId: orderItem.productId,
        productSnapshot: {
          name: orderItem.productSnapshot.name,
          sku: orderItem.productSnapshot.sku,
          unit: orderItem.productSnapshot.unit,
        },
        quantity: requested.quantity,
        disposition: requested.disposition,
        refundValue,
        notes: requested.notes || "",
        orderItem,
      });
    }

    if (!Number.isSafeInteger(maximumRefund)) {
      throw httpError(400, "Return value is too large.");
    }

    const refundAmount = data.refundAmount ?? maximumRefund;

    if (refundAmount > maximumRefund) {
      throw httpError(
        400,
        "Refund amount cannot exceed the returned items' value.",
      );
    }

    if (refundAmount > 0 && data.refundMethod === "none") {
      throw httpError(400, "Select a refund method.");
    }

    const [returnRecord] = await Return.create(
      [
        {
          organizationId,
          returnNumber: generateReturnNumber(),
          salesOrderId: order._id,
          warehouseId: order.warehouseId,
          status: "completed",
          reason: data.reason || "",
          refundAmount,
          refundMethod: data.refundMethod || "none",
          refundedAt: refundAmount > 0 ? new Date() : null,
          currency: order.currency,
          createdBy: user._id,
        },
      ],
      { session },
    );

    const itemDocuments = preparedItems.map((item) => ({
      organizationId,
      returnId: returnRecord._id,
      salesOrderItemId: item.salesOrderItemId,
      productId: item.productId,
      productSnapshot: item.productSnapshot,
      quantity: item.quantity,
      disposition: item.disposition,
      refundValue: item.refundValue,
      notes: item.notes,
    }));

    const savedItems = await ReturnItem.create(itemDocuments, { session });

    for (const item of preparedItems) {
      if (item.disposition !== "restock") {
        continue;
      }

      await addInventoryStock({
        session,
        organizationId,
        warehouseId: order.warehouseId,
        productId: item.productId,
        quantity: item.quantity,
        userId: user._id,
        returnId: returnRecord._id,
        reason: `Return ${returnRecord.returnNumber}: ${item.orderItem.productSnapshot.sku} restocked.`,
      });
    }

    return returnResponse(returnRecord, savedItems);
  });
}

export async function listReturns(req, filters) {
  const { organizationId } = req;

  const query = { organizationId };

  if (filters.salesOrderId) {
    query.salesOrderId = filters.salesOrderId;
  }

  if (filters.search) {
    const escaped = filters.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    query.returnNumber = {
      $regex: escaped,
      $options: "i",
    };
  }

  const page = filters.page || 1;
  const limit = filters.limit || 20;

  const [returns, total] = await Promise.all([
    Return.find(query)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("salesOrderId", "orderNumber status")
      .populate("createdBy", "name email")
      .lean(),

    Return.countDocuments(query),
  ]);

  const returnIds = returns.map((item) => item._id);

  const items = await ReturnItem.find({
    organizationId,
    returnId: { $in: returnIds },
  }).lean();

  const itemsByReturn = new Map();

  for (const item of items) {
    const key = item.returnId.toString();

    if (!itemsByReturn.has(key)) {
      itemsByReturn.set(key, []);
    }

    itemsByReturn.get(key).push(item);
  }

  return {
    returns: returns.map((item) => ({
      ...item,
      items: itemsByReturn.get(item._id.toString()) || [],
    })),
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
}

export async function getReturnDetails(req, returnId) {
  const { organizationId } = req;

  const returnRecord = await Return.findOne({
    _id: returnId,
    organizationId,
  })
    .populate("salesOrderId", "orderNumber status customerId")
    .populate("warehouseId", "name code")
    .populate("createdBy", "name email");

  if (!returnRecord) {
    throw httpError(404, "Return not found.");
  }

  const items = await ReturnItem.find({
    organizationId,
    returnId: returnRecord._id,
  }).populate("productId", "name sku");

  return returnResponse(returnRecord, items);
}
