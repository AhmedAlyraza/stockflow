
import mongoose from "mongoose";

import SalesOrder from "./salesOrder.model.js";
import SalesOrderItem from "./salesOrderItem.model.js";
import Customer from "../customers/customer.model.js";
import Product from "../products/product.model.js";
import Warehouse from "../warehouses/warehouse.model.js";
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

function calculateTotals(items, discountAmount = 0, taxAmount = 0) {
  const subtotal = items.reduce((sum, item) => {
    const lineTotal = item.quantity * item.unitPrice;

    if (!Number.isSafeInteger(lineTotal) ||
        !Number.isSafeInteger(sum + lineTotal)) {
      throw httpError(400, "Sales order total exceeds the safe integer limit.");
    }

    return sum + lineTotal;
  }, 0);

  if (discountAmount > subtotal) {
    throw httpError(400, "Discount cannot exceed the subtotal.");
  }

  const totalAmount = subtotal - discountAmount + taxAmount;

  if (!Number.isSafeInteger(totalAmount)) {
    throw httpError(400, "Total amount exceeds the safe integer limit.");
  }

  return { subtotal, discountAmount, taxAmount, totalAmount };
}

async function getActiveCustomer(session, organizationId, customerId) {
  const customer = await Customer.findOne({
    _id: customerId,
    organizationId,
    status: "active",
  }).session(session);

  if (!customer) {
    throw httpError(404, "Active customer not found.");
  }

  return customer;
}

async function getActiveWarehouse(session, organizationId, warehouseId) {
  const warehouse = await Warehouse.findOne({
    _id: warehouseId,
    organizationId,
    status: "active",
  }).session(session);

  if (!warehouse) {
    throw httpError(404, "Active warehouse not found.");
  }

  return warehouse;
}

async function getActiveProducts(session, organizationId, items) {
  const ids = items.map((item) => item.productId);

  const products = await Product.find({
    _id: { $in: ids },
    organizationId,
    status: "active",
    productType: "physical",
  }).session(session);

  if (products.length !== ids.length) {
    throw httpError(404, "One or more active physical products were not found.");
  }

  return new Map(products.map((product) => [product._id.toString(), product]));
}

async function createOrderItems({
  session,
  organizationId,
  salesOrderId,
  items,
  products,
}) {
  const documents = items.map((item) => {
    const product = products.get(item.productId.toString());

    return {
      organizationId,
      salesOrderId,
      productId: product._id,
      productSnapshot: {
        name: product.name,
        sku: product.sku,
        unit: product.unit,
      },
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.quantity * item.unitPrice,
      notes: item.notes || "",
    };
  });

  return SalesOrderItem.create(documents, { session });
}

async function getOrderOrFail(session, organizationId, salesOrderId) {
  const order = await SalesOrder.findOne({
    _id: salesOrderId,
    organizationId,
  }).session(session);

  if (!order) {
    throw httpError(404, "Sales order not found.");
  }

  return order;
}

async function getOrderItems(session, organizationId, salesOrderId) {
  return SalesOrderItem.find({
    organizationId,
    salesOrderId,
  }).session(session);
}

async function writeStockMovement({
  session,
  organizationId,
  warehouseId,
  productId,
  type,
  quantity,
  before,
  after,
  orderId,
  userId,
  reason,
}) {
  await StockMovement.create(
    [{
      organizationId,
      warehouseId,
      productId,
      type,
      quantity,
      quantityBefore: before.quantityOnHand,
      quantityAfter: after.quantityOnHand,
      reservedBefore: before.quantityReserved,
      reservedAfter: after.quantityReserved,
      referenceType: "sales_order",
      referenceId: orderId,
      reason,
      performedBy: userId,
    }],
    { session },
  );
}

function orderResponse(order, items) {
  return { salesOrder: order, items };
}

export async function createSalesOrder(req, data) {
  const { organizationId, user } = req;

  return runTransaction(async (session) => {
    await getActiveCustomer(session, organizationId, data.customerId);
    await getActiveWarehouse(session, organizationId, data.warehouseId);

    const products = await getActiveProducts(
      session,
      organizationId,
      data.items,
    );

    const totals = calculateTotals(
      data.items,
      data.discountAmount,
      data.taxAmount,
    );

    const orderNumber = `SO-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${new mongoose.Types.ObjectId().toString().slice(-6)}`;

    const [order] = await SalesOrder.create(
      [{
        organizationId,
        orderNumber,
        customerId: data.customerId,
        warehouseId: data.warehouseId,
        status: "draft",
        ...totals,
        currency: data.currency || "PKR",
        notes: data.notes || "",
        createdBy: user._id,
        updatedBy: user._id,
      }],
      { session },
    );

    const items = await createOrderItems({
      session,
      organizationId,
      salesOrderId: order._id,
      items: data.items,
      products,
    });

    return orderResponse(order, items);
  });
}

export async function listSalesOrders(req, filters) {
  const { organizationId } = req;

  const query = { organizationId };

  if (filters.status !== "all") query.status = filters.status;
  if (filters.customerId) query.customerId = filters.customerId;
  if (filters.warehouseId) query.warehouseId = filters.warehouseId;

  if (filters.search) {
    query.orderNumber = { $regex: filters.search, $options: "i" };
  }

  const skip = (filters.page - 1) * filters.limit;
  const sort = {
    [filters.sortBy]: filters.sortOrder === "asc" ? 1 : -1,
  };

  const [salesOrders, total] = await Promise.all([
    SalesOrder.find(query)
      .sort(sort)
      .skip(skip)
      .limit(filters.limit)
      .populate("customerId", "name email phone")
      .populate("warehouseId", "name code"),
    SalesOrder.countDocuments(query),
  ]);

  return {
    salesOrders,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
    },
  };
}

export async function getSalesOrderDetails(req, salesOrderId) {
  const { organizationId } = req;

  const order = await SalesOrder.findOne({
    _id: salesOrderId,
    organizationId,
  })
    .populate("customerId", "name email phone")
    .populate("warehouseId", "name code");

  if (!order) throw httpError(404, "Sales order not found.");

  const items = await SalesOrderItem.find({
    organizationId,
    salesOrderId: order._id,
  }).populate("productId", "name sku unit");

  return orderResponse(order, items);
}

export async function updateSalesOrder(req, salesOrderId, data) {
  const { organizationId, user } = req;

  return runTransaction(async (session) => {
    const order = await getOrderOrFail(session, organizationId, salesOrderId);

    if (order.status !== "draft") {
      throw httpError(409, "Only draft sales orders can be updated.");
    }

    const currentItems = data.items
      ? await getOrderItems(session, organizationId, order._id)
      : null;

    let totals = {
      subtotal: order.subtotal,
      discountAmount: order.discountAmount,
      taxAmount: order.taxAmount,
      totalAmount: order.totalAmount,
    };

    if (data.items) {
      const products = await getActiveProducts(
        session,
        organizationId,
        data.items,
      );

      totals = calculateTotals(
        data.items,
        data.discountAmount ?? order.discountAmount,
        data.taxAmount ?? order.taxAmount,
      );

      await SalesOrderItem.deleteMany(
        { organizationId, salesOrderId: order._id },
        { session },
      );

      await createOrderItems({
        session,
        organizationId,
        salesOrderId: order._id,
        items: data.items,
        products,
      });
    } else if (
      data.discountAmount !== undefined ||
      data.taxAmount !== undefined
    ) {
      totals = calculateTotals(
        currentItems.map((item) => ({
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
        data.discountAmount ?? order.discountAmount,
        data.taxAmount ?? order.taxAmount,
      );
    }

    if (data.notes !== undefined) order.notes = data.notes;
    if (data.expectedAt !== undefined) {
      order.expectedAt = data.expectedAt;
    }

    Object.assign(order, totals);
    order.updatedBy = user._id;

    await order.save({ session });

    const items = await getOrderItems(session, organizationId, order._id);
    return orderResponse(order, items);
  });
}

export async function confirmSalesOrder(req, salesOrderId) {
  const { organizationId, user } = req;

  return runTransaction(async (session) => {
    const order = await getOrderOrFail(session, organizationId, salesOrderId);

    if (order.status !== "draft") {
      throw httpError(409, "Only draft orders can be confirmed.");
    }

    await getActiveWarehouse(session, organizationId, order.warehouseId);

    const items = await getOrderItems(session, organizationId, order._id);

    if (!items.length) {
      throw httpError(400, "Sales order has no items.");
    }

    for (const item of items) {
      const inventory = await Inventory.findOne({
        organizationId,
        warehouseId: order.warehouseId,
        productId: item.productId,
      }).session(session);

      if (!inventory) {
        throw httpError(409, `No inventory found for ${item.productSnapshot.sku}.`);
      }

      const before = {
        quantityOnHand: inventory.quantityOnHand,
        quantityReserved: inventory.quantityReserved,
      };

      const updated = await Inventory.findOneAndUpdate(
        {
          _id: inventory._id,
          organizationId,
          $expr: {
            $gte: [
              { $subtract: ["$quantityOnHand", "$quantityReserved"] },
              item.quantity,
            ],
          },
        },
        {
          $inc: { quantityReserved: item.quantity },
          $set: { updatedBy: user._id },
        },
        { returnDocument: "after", session, runValidators: true },
      );

      if (!updated) {
        throw httpError(409, `Insufficient available stock for ${item.productSnapshot.sku}.`);
      }

      await writeStockMovement({
        session,
        organizationId,
        warehouseId: order.warehouseId,
        productId: item.productId,
        type: "reservation",
        quantity: item.quantity,
        before,
        after: {
          quantityOnHand: updated.quantityOnHand,
          quantityReserved: updated.quantityReserved,
        },
        orderId: order._id,
        userId: user._id,
        reason: `Stock reserved for ${order.orderNumber}.`,
      });
    }

    order.status = "confirmed";
    order.confirmedAt = new Date();
    order.updatedBy = user._id;
    await order.save({ session });

    return orderResponse(order, items);
  });
}

export async function fulfillSalesOrder(req, salesOrderId) {
  const { organizationId, user } = req;

  return runTransaction(async (session) => {
    const order = await getOrderOrFail(session, organizationId, salesOrderId);

    if (order.status !== "confirmed") {
      throw httpError(409, "Only confirmed orders can be fulfilled.");
    }

    const items = await getOrderItems(session, organizationId, order._id);

    for (const item of items) {
      const inventory = await Inventory.findOne({
        organizationId,
        warehouseId: order.warehouseId,
        productId: item.productId,
      }).session(session);

      if (!inventory || inventory.quantityReserved < item.quantity) {
        throw httpError(409, `Reserved stock is insufficient for ${item.productSnapshot.sku}.`);
      }

      const before = {
        quantityOnHand: inventory.quantityOnHand,
        quantityReserved: inventory.quantityReserved,
      };

      const updated = await Inventory.findOneAndUpdate(
        {
          _id: inventory._id,
          organizationId,
          quantityOnHand: { $gte: item.quantity },
          quantityReserved: { $gte: item.quantity },
        },
        {
          $inc: {
            quantityOnHand: -item.quantity,
            quantityReserved: -item.quantity,
          },
          $set: { updatedBy: user._id },
        },
        { returnDocument: "after", session, runValidators: true },
      );

      if (!updated) {
        throw httpError(409, `Unable to fulfill ${item.productSnapshot.sku}.`);
      }

      await writeStockMovement({
        session,
        organizationId,
        warehouseId: order.warehouseId,
        productId: item.productId,
        type: "sale_fulfilled",
        quantity: item.quantity,
        before,
        after: {
          quantityOnHand: updated.quantityOnHand,
          quantityReserved: updated.quantityReserved,
        },
        orderId: order._id,
        userId: user._id,
        reason: `Sales order ${order.orderNumber} fulfilled.`,
      });
    }

    order.status = "fulfilled";
    order.fulfilledAt = new Date();
    order.updatedBy = user._id;
    await order.save({ session });

    return orderResponse(order, items);
  });
}

export async function cancelSalesOrder(req, salesOrderId, data) {
  const { organizationId, user } = req;

  return runTransaction(async (session) => {
    const order = await getOrderOrFail(session, organizationId, salesOrderId);

    if (!["draft", "confirmed"].includes(order.status)) {
      throw httpError(409, "Only draft or confirmed orders can be cancelled.");
    }

    const items = await getOrderItems(session, organizationId, order._id);

    if (order.status === "confirmed") {
      for (const item of items) {
        const inventory = await Inventory.findOne({
          organizationId,
          warehouseId: order.warehouseId,
          productId: item.productId,
        }).session(session);

        if (!inventory || inventory.quantityReserved < item.quantity) {
          throw httpError(409, `Reserved stock is insufficient for ${item.productSnapshot.sku}.`);
        }

        const before = {
          quantityOnHand: inventory.quantityOnHand,
          quantityReserved: inventory.quantityReserved,
        };

        const updated = await Inventory.findOneAndUpdate(
          {
            _id: inventory._id,
            organizationId,
            quantityReserved: { $gte: item.quantity },
          },
          {
            $inc: { quantityReserved: -item.quantity },
            $set: { updatedBy: user._id },
          },
          { returnDocument: "after", session, runValidators: true },
        );

        if (!updated) {
          throw httpError(409, `Unable to release reservation for ${item.productSnapshot.sku}.`);
        }

        await writeStockMovement({
          session,
          organizationId,
          warehouseId: order.warehouseId,
          productId: item.productId,
          type: "reservation_release",
          quantity: item.quantity,
          before,
          after: {
            quantityOnHand: updated.quantityOnHand,
            quantityReserved: updated.quantityReserved,
          },
          orderId: order._id,
          userId: user._id,
          reason: `Reservation released for cancelled order ${order.orderNumber}.`,
        });
      }
    }

    order.status = "cancelled";
    order.cancelledAt = new Date();
    order.cancellationReason = data.cancellationReason;
    order.updatedBy = user._id;
    await order.save({ session });

    return orderResponse(order, items);
  });
}
