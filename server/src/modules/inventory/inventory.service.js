
import mongoose from "mongoose";
import Inventory from "./inventory.model.js";
import StockMovement from "./stock-movement.model.js";
import Product from "../products/product.model.js";
import Warehouse from "../warehouses/warehouse.model.js";

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function validateQuantity(quantity) {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw httpError(400, "Quantity must be a positive whole number.");
  }
}

function validateObjectId(value, label) {
  if (!mongoose.isValidObjectId(value)) {
    throw httpError(400, `Invalid ${label}.`);
  }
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

async function getActiveProduct(session, organizationId, productId) {
  const product = await Product.findOne({
    _id: productId,
    organizationId,
    status: "active",
    productType: "physical",
  }).session(session);

  if (!product) {
    throw httpError(404, "Active physical product not found.");
  }

  return product;
}

async function getOrCreateInventory({
  session,
  organizationId,
  warehouseId,
  productId,
  userId,
}) {
  let inventory = await Inventory.findOne({
    organizationId,
    warehouseId,
    productId,
  }).session(session);

  if (!inventory) {
    [inventory] = await Inventory.create(
      [
        {
          organizationId,
          warehouseId,
          productId,
          quantityOnHand: 0,
          quantityReserved: 0,
          reorderLevel: 0,
          createdBy: userId,
          updatedBy: userId,
        },
      ],
      { session }
    );
  }

  return inventory;
}

function getMovementBalances(inventory) {
  return {
    quantityOnHand: inventory.quantityOnHand,
    quantityReserved: inventory.quantityReserved,
  };
}

async function writeMovement({
  session,
  organizationId,
  warehouseId,
  productId,
  type,
  quantity,
  before,
  after,
  referenceType,
  referenceId = null,
  reason = "",
  idempotencyKey,
  userId,
}) {
  const [movement] = await StockMovement.create(
    [
      {
        organizationId,
        warehouseId,
        productId,
        type,
        quantity,
        quantityBefore: before.quantityOnHand,
        quantityAfter: after.quantityOnHand,
        reservedBefore: before.quantityReserved,
        reservedAfter: after.quantityReserved,
        referenceType,
        referenceId,
        reason,
        idempotencyKey,
        performedBy: userId,
      },
    ],
    { session }
  );

  return movement;
}

async function runInventoryTransaction(callback) {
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

/**
 * Creates a stock-in or stock-out adjustment.
 *
 * direction: "in" | "out"
 *
 * Stock-out cannot consume quantities already reserved for orders.
 */
export async function adjustStock(req, data) {
  const { organizationId, user } = req;

  validateObjectId(organizationId, "organization context");
  validateObjectId(data.warehouseId, "warehouse ID");
  validateObjectId(data.productId, "product ID");
  validateQuantity(data.quantity);

  if (!["in", "out"].includes(data.direction)) {
    throw httpError(400, "Invalid adjustment direction.");
  }

  return runInventoryTransaction(async (session) => {
    await getActiveWarehouse(session, organizationId, data.warehouseId);
    await getActiveProduct(session, organizationId, data.productId);

    const inventory = await getOrCreateInventory({
      session,
      organizationId,
      warehouseId: data.warehouseId,
      productId: data.productId,
      userId: user._id,
    });

    const before = getMovementBalances(inventory);

    let filter;
    let update;
    let type;

    if (data.direction === "in") {
      filter = {
        _id: inventory._id,
        organizationId,
      };

      update = {
        $inc: { quantityOnHand: data.quantity },
        $set: { updatedBy: user._id },
      };

      type = "adjustment_in";
    } else {
      filter = {
        _id: inventory._id,
        organizationId,
        quantityOnHand: { $gte: data.quantity },
        $expr: {
          $gte: [
            { $subtract: ["$quantityOnHand", data.quantity] },
            "$quantityReserved",
          ],
        },
      };

      update = {
        $inc: { quantityOnHand: -data.quantity },
        $set: { updatedBy: user._id },
      };

      type = "adjustment_out";
    }

    const updated = await Inventory.findOneAndUpdate(
      filter,
      update,
      {
        returnDocument: "after",
        runValidators: true,
        session,
      }
    );

    if (!updated) {
      throw httpError(
        409,
        "Insufficient available stock for this adjustment."
      );
    }

    const after = getMovementBalances(updated);

    const movement = await writeMovement({
      session,
      organizationId,
      warehouseId: data.warehouseId,
      productId: data.productId,
      type,
      quantity: data.quantity,
      before,
      after,
      referenceType: "manual_adjustment",
      reason: data.reason,
      idempotencyKey: data.idempotencyKey,
      userId: user._id,
    });

    return { inventory: updated, movement };
  });
}

/**
 * Reserve available stock for a confirmed sales order.
 */
export async function reserveStock(req, data) {
  const { organizationId, user } = req;

  validateObjectId(organizationId, "organization context");
  validateObjectId(data.warehouseId, "warehouse ID");
  validateObjectId(data.productId, "product ID");
  validateQuantity(data.quantity);

  return runInventoryTransaction(async (session) => {
    await getActiveWarehouse(session, organizationId, data.warehouseId);
    await getActiveProduct(session, organizationId, data.productId);

    const inventory = await getOrCreateInventory({
      session,
      organizationId,
      warehouseId: data.warehouseId,
      productId: data.productId,
      userId: user._id,
    });

    const before = getMovementBalances(inventory);

    const updated = await Inventory.findOneAndUpdate(
      {
        _id: inventory._id,
        organizationId,
        $expr: {
          $gte: [
            { $subtract: ["$quantityOnHand", "$quantityReserved"] },
            data.quantity,
          ],
        },
      },
      {
        $inc: { quantityReserved: data.quantity },
        $set: { updatedBy: user._id },
      },
      {
        returnDocument: "after",
        runValidators: true,
        session,
      }
    );

    if (!updated) {
      throw httpError(409, "Not enough available stock to reserve.");
    }

    const after = getMovementBalances(updated);

    const movement = await writeMovement({
      session,
      organizationId,
      warehouseId: data.warehouseId,
      productId: data.productId,
      type: "reservation",
      quantity: data.quantity,
      before,
      after,
      referenceType: data.referenceType || "sales_order",
      referenceId: data.referenceId,
      reason: data.reason || "Stock reserved for sales order.",
      idempotencyKey: data.idempotencyKey,
      userId: user._id,
    });

    return { inventory: updated, movement };
  });
}

/**
 * Releases stock reserved by an order that was cancelled.
 */
export async function releaseReservedStock(req, data) {
  const { organizationId, user } = req;

  validateObjectId(organizationId, "organization context");
  validateObjectId(data.warehouseId, "warehouse ID");
  validateObjectId(data.productId, "product ID");
  validateQuantity(data.quantity);

  return runInventoryTransaction(async (session) => {
    const inventory = await Inventory.findOne({
      organizationId,
      warehouseId: data.warehouseId,
      productId: data.productId,
    }).session(session);

    if (!inventory) {
      throw httpError(404, "Inventory record not found.");
    }

    const before = getMovementBalances(inventory);

    const updated = await Inventory.findOneAndUpdate(
      {
        _id: inventory._id,
        organizationId,
        quantityReserved: { $gte: data.quantity },
      },
      {
        $inc: { quantityReserved: -data.quantity },
        $set: { updatedBy: user._id },
      },
      {
        returnDocument: "after",
        runValidators: true,
        session,
      }
    );

    if (!updated) {
      throw httpError(
        409,
        "Cannot release more stock than is currently reserved."
      );
    }

    const after = getMovementBalances(updated);

    const movement = await writeMovement({
      session,
      organizationId,
      warehouseId: data.warehouseId,
      productId: data.productId,
      type: "reservation_release",
      quantity: data.quantity,
      before,
      after,
      referenceType: data.referenceType || "sales_order",
      referenceId: data.referenceId,
      reason: data.reason || "Reserved stock released.",
      idempotencyKey: data.idempotencyKey,
      userId: user._id,
    });

    return { inventory: updated, movement };
  });
}

/**
 * Fulfills a reservation: physical stock and reserved stock both decrease.
 */
export async function fulfillReservedStock(req, data) {
  const { organizationId, user } = req;

  validateObjectId(organizationId, "organization context");
  validateObjectId(data.warehouseId, "warehouse ID");
  validateObjectId(data.productId, "product ID");
  validateQuantity(data.quantity);

  return runInventoryTransaction(async (session) => {
    const inventory = await Inventory.findOne({
      organizationId,
      warehouseId: data.warehouseId,
      productId: data.productId,
    }).session(session);

    if (!inventory) {
      throw httpError(404, "Inventory record not found.");
    }

    const before = getMovementBalances(inventory);

    const updated = await Inventory.findOneAndUpdate(
      {
        _id: inventory._id,
        organizationId,
        quantityOnHand: { $gte: data.quantity },
        quantityReserved: { $gte: data.quantity },
      },
      {
        $inc: {
          quantityOnHand: -data.quantity,
          quantityReserved: -data.quantity,
        },
        $set: { updatedBy: user._id },
      },
      {
        returnDocument: "after",
        runValidators: true,
        session,
      }
    );

    if (!updated) {
      throw httpError(
        409,
        "Insufficient reserved or physical stock to fulfill this order."
      );
    }

    const after = getMovementBalances(updated);

    const movement = await writeMovement({
      session,
      organizationId,
      warehouseId: data.warehouseId,
      productId: data.productId,
      type: "sale_fulfilled",
      quantity: data.quantity,
      before,
      after,
      referenceType: data.referenceType || "sales_order",
      referenceId: data.referenceId,
      reason: data.reason || "Reserved stock fulfilled.",
      idempotencyKey: data.idempotencyKey,
      userId: user._id,
    });

    return { inventory: updated, movement };
  });
}
