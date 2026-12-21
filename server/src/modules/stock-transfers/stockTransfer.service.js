import mongoose from "mongoose";

import StockTransfer from "./stockTransfer.model.js";
import StockTransferItem from "./stockTransferItem.model.js";

import Warehouse from "../warehouses/warehouse.model.js";
import Product from "../products/product.model.js";

import Inventory from "../inventory/inventory.model.js";
import StockMovement from "../inventory/stock-movement.model.js";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function validateObjectId(value, label) {
  if (!mongoose.isValidObjectId(value)) {
    throw httpError(400, `Invalid ${label}.`);
  }
}

function validateUser(req) {
  if (!req.user?._id) {
    throw httpError(401, "Authentication required.");
  }

  validateObjectId(req.organizationId, "organization context");
  validateObjectId(req.user._id, "user ID");
}

function validateQuantity(quantity) {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw httpError(400, "Quantity must be a positive whole number.");
  }
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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

function generateTransferNumber() {
  const date = new Date()
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "");

  const uniquePart = new mongoose.Types.ObjectId()
    .toString()
    .slice(-6)
    .toUpperCase();

  return `ST-${date}-${uniquePart}`;
}

// --------------------------------------------------
// ENTITY HELPERS
// --------------------------------------------------

async function getActiveWarehouse(
  session,
  organizationId,
  warehouseId
) {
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

async function getActiveProducts(
  session,
  organizationId,
  items
) {
  const productIds = items.map((item) => item.productId);

  const products = await Product.find({
    _id: { $in: productIds },
    organizationId,
    status: "active",
    productType: "physical",
  }).session(session);

  if (products.length !== productIds.length) {
    throw httpError(
      404,
      "One or more products are invalid, inactive, or unavailable."
    );
  }

  return new Map(
    products.map((product) => [
      String(product._id),
      product,
    ])
  );
}

async function getTransfer(
  session,
  organizationId,
  stockTransferId
) {
  const transfer = await StockTransfer.findOne({
    _id: stockTransferId,
    organizationId,
  }).session(session);

  if (!transfer) {
    throw httpError(404, "Stock transfer not found.");
  }

  return transfer;
}

async function getTransferItems(
  session,
  organizationId,
  stockTransferId
) {
  return StockTransferItem.find({
    organizationId,
    stockTransferId,
  }).session(session);
}

async function buildTransferItems({
  session,
  organizationId,
  stockTransferId,
  items,
}) {
  const products = await getActiveProducts(
    session,
    organizationId,
    items
  );

  return items.map((item) => {
    validateQuantity(item.quantity);

    const product = products.get(String(item.productId));

    return {
      organizationId,
      stockTransferId,
      productId: product._id,

      productSnapshot: {
        name: product.name,
        sku: product.sku,
        unit: product.unit,
      },

      quantity: item.quantity,
      dispatchedQuantity: 0,
      receivedQuantity: 0,
      notes: item.notes || "",
    };
  });
}

// --------------------------------------------------
// INVENTORY HELPERS
// --------------------------------------------------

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

async function writeMovement({
  session,
  organizationId,
  warehouseId,
  productId,
  type,
  quantity,
  quantityBefore,
  quantityAfter,
  reservedBefore,
  reservedAfter,
  transferId,
  reason,
  userId,
}) {
  await StockMovement.create(
    [
      {
        organizationId,
        warehouseId,
        productId,
        type,
        quantity,
        quantityBefore,
        quantityAfter,
        reservedBefore,
        reservedAfter,
        referenceType: "stock_transfer",
        referenceId: transferId,
        reason,
        performedBy: userId,
      },
    ],
    { session }
  );
}

// --------------------------------------------------
// CREATE TRANSFER
// --------------------------------------------------

export async function createStockTransfer(req, data) {
  validateUser(req);

  return runTransaction(async (session) => {
    if (
      String(data.sourceWarehouseId) ===
      String(data.destinationWarehouseId)
    ) {
      throw httpError(
        400,
        "Source and destination warehouses must be different."
      );
    }

    await getActiveWarehouse(
      session,
      req.organizationId,
      data.sourceWarehouseId
    );

    await getActiveWarehouse(
      session,
      req.organizationId,
      data.destinationWarehouseId
    );

    const transferNumber = generateTransferNumber();

    const [transfer] = await StockTransfer.create(
      [
        {
          organizationId: req.organizationId,
          transferNumber,
          sourceWarehouseId: data.sourceWarehouseId,
          destinationWarehouseId: data.destinationWarehouseId,
          status: "draft",
          notes: data.notes || "",
          createdBy: req.user._id,
          updatedBy: req.user._id,
        },
      ],
      { session }
    );

    const itemDocuments = await buildTransferItems({
      session,
      organizationId: req.organizationId,
      stockTransferId: transfer._id,
      items: data.items,
    });

    await StockTransferItem.insertMany(itemDocuments, {
      session,
    });

    const items = await getTransferItems(
      session,
      req.organizationId,
      transfer._id
    );

    return {
      stockTransfer: transfer,
      items,
    };
  });
}

// --------------------------------------------------
// LIST TRANSFERS
// --------------------------------------------------

export async function listStockTransfers(req, filters) {
  validateUser(req);

  const query = {
    organizationId: req.organizationId,
  };

  if (filters.status && filters.status !== "all") {
    query.status = filters.status;
  }

  if (filters.sourceWarehouseId) {
    query.sourceWarehouseId = filters.sourceWarehouseId;
  }

  if (filters.destinationWarehouseId) {
    query.destinationWarehouseId =
      filters.destinationWarehouseId;
  }

  if (filters.search) {
    query.transferNumber = {
      $regex: escapeRegex(filters.search),
      $options: "i",
    };
  }

  const page = filters.page || 1;
  const limit = filters.limit || 20;
  const sortBy = filters.sortBy || "createdAt";
  const sortOrder = filters.sortOrder === "asc" ? 1 : -1;

  const [stockTransfers, total] = await Promise.all([
    StockTransfer.find(query)
      .sort({ [sortBy]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("sourceWarehouseId", "name code")
      .populate("destinationWarehouseId", "name code"),

    StockTransfer.countDocuments(query),
  ]);

  return {
    stockTransfers,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

// --------------------------------------------------
// GET TRANSFER DETAILS
// --------------------------------------------------

export async function getStockTransferDetails(
  req,
  stockTransferId
) {
  validateUser(req);
  validateObjectId(stockTransferId, "stock transfer ID");

  const transfer = await StockTransfer.findOne({
    _id: stockTransferId,
    organizationId: req.organizationId,
  })
    .populate("sourceWarehouseId", "name code")
    .populate("destinationWarehouseId", "name code");

  if (!transfer) {
    throw httpError(404, "Stock transfer not found.");
  }

  const items = await StockTransferItem.find({
    organizationId: req.organizationId,
    stockTransferId: transfer._id,
  });

  return {
    stockTransfer: transfer,
    items,
  };
}

// --------------------------------------------------
// UPDATE DRAFT TRANSFER
// --------------------------------------------------

export async function updateStockTransfer(
  req,
  stockTransferId,
  data
) {
  validateUser(req);
  validateObjectId(stockTransferId, "stock transfer ID");

  return runTransaction(async (session) => {
    const transfer = await getTransfer(
      session,
      req.organizationId,
      stockTransferId
    );

    if (transfer.status !== "draft") {
      throw httpError(
        400,
        "Only draft stock transfers can be updated."
      );
    }

    if (data.notes !== undefined) {
      transfer.notes = data.notes;
    }

    if (data.items) {
      const itemDocuments = await buildTransferItems({
        session,
        organizationId: req.organizationId,
        stockTransferId: transfer._id,
        items: data.items,
      });

      await StockTransferItem.deleteMany({
        organizationId: req.organizationId,
        stockTransferId: transfer._id,
      }).session(session);

      await StockTransferItem.insertMany(itemDocuments, {
        session,
      });
    }

    transfer.updatedBy = req.user._id;
    await transfer.save({ session });

    const items = await getTransferItems(
      session,
      req.organizationId,
      transfer._id
    );

    return {
      stockTransfer: transfer,
      items,
    };
  });
}

// --------------------------------------------------
// DISPATCH TRANSFER
// --------------------------------------------------

export async function dispatchStockTransfer(
  req,
  stockTransferId
) {
  validateUser(req);
  validateObjectId(stockTransferId, "stock transfer ID");

  return runTransaction(async (session) => {
    const transfer = await getTransfer(
      session,
      req.organizationId,
      stockTransferId
    );

    if (transfer.status !== "draft") {
      throw httpError(
        400,
        "Only draft stock transfers can be dispatched."
      );
    }

    await getActiveWarehouse(
      session,
      req.organizationId,
      transfer.sourceWarehouseId
    );

    await getActiveWarehouse(
      session,
      req.organizationId,
      transfer.destinationWarehouseId
    );

    const items = await getTransferItems(
      session,
      req.organizationId,
      transfer._id
    );

    if (!items.length) {
      throw httpError(400, "This transfer has no items.");
    }

    for (const item of items) {
      const inventory = await Inventory.findOne({
        organizationId: req.organizationId,
        warehouseId: transfer.sourceWarehouseId,
        productId: item.productId,
      }).session(session);

      if (!inventory) {
        throw httpError(
          400,
          `Insufficient stock for ${item.productSnapshot.sku}.`
        );
      }

      const available =
        inventory.quantityOnHand - inventory.quantityReserved;

      if (available < item.quantity) {
        throw httpError(
          400,
          `Insufficient available stock for ${item.productSnapshot.sku}.`
        );
      }

      const quantityBefore = inventory.quantityOnHand;
      const reservedBefore = inventory.quantityReserved;

      inventory.quantityOnHand -= item.quantity;
      inventory.updatedBy = req.user._id;

      await inventory.save({ session });

      await writeMovement({
        session,
        organizationId: req.organizationId,
        warehouseId: transfer.sourceWarehouseId,
        productId: item.productId,
        type: "transfer_out",
        quantity: item.quantity,
        quantityBefore,
        quantityAfter: inventory.quantityOnHand,
        reservedBefore,
        reservedAfter: inventory.quantityReserved,
        transferId: transfer._id,
        reason: `Transfer ${transfer.transferNumber} dispatched.`,
        userId: req.user._id,
      });

      item.dispatchedQuantity = item.quantity;
      await item.save({ session });
    }

    transfer.status = "dispatched";
    transfer.dispatchedAt = new Date();
    transfer.updatedBy = req.user._id;

    await transfer.save({ session });

    return {
      stockTransfer: transfer,
      items,
    };
  });
}

// --------------------------------------------------
// RECEIVE TRANSFER
// --------------------------------------------------

export async function receiveStockTransfer(
  req,
  stockTransferId,
  data
) {
  validateUser(req);
  validateObjectId(stockTransferId, "stock transfer ID");

  return runTransaction(async (session) => {
    const transfer = await getTransfer(
      session,
      req.organizationId,
      stockTransferId
    );

    if (
      !["dispatched", "partially_received"].includes(
        transfer.status
      )
    ) {
      throw httpError(
        400,
        "Only dispatched transfers can be received."
      );
    }

    await getActiveWarehouse(
      session,
      req.organizationId,
      transfer.destinationWarehouseId
    );

    const items = await getTransferItems(
      session,
      req.organizationId,
      transfer._id
    );

    const itemsById = new Map(
      items.map((item) => [String(item._id), item])
    );

    for (const receivedItem of data.items) {
      validateQuantity(receivedItem.quantity);

      const item = itemsById.get(
        String(receivedItem.stockTransferItemId)
      );

      if (!item) {
        throw httpError(
          404,
          "Stock transfer item not found."
        );
      }

      const remaining =
        item.dispatchedQuantity - item.receivedQuantity;

      if (receivedItem.quantity > remaining) {
        throw httpError(
          400,
          `Cannot receive more than the remaining quantity for ${item.productSnapshot.sku}.`
        );
      }

      const inventory = await getOrCreateInventory({
        session,
        organizationId: req.organizationId,
        warehouseId: transfer.destinationWarehouseId,
        productId: item.productId,
        userId: req.user._id,
      });

      const quantityBefore = inventory.quantityOnHand;
      const reservedBefore = inventory.quantityReserved;

      const quantityAfter =
        quantityBefore + receivedItem.quantity;

      if (!Number.isSafeInteger(quantityAfter)) {
        throw httpError(
          400,
          "Destination inventory quantity is too large."
        );
      }

      inventory.quantityOnHand = quantityAfter;
      inventory.updatedBy = req.user._id;

      await inventory.save({ session });

      await writeMovement({
        session,
        organizationId: req.organizationId,
        warehouseId: transfer.destinationWarehouseId,
        productId: item.productId,
        type: "transfer_in",
        quantity: receivedItem.quantity,
        quantityBefore,
        quantityAfter,
        reservedBefore,
        reservedAfter: inventory.quantityReserved,
        transferId: transfer._id,
        reason: `Transfer ${transfer.transferNumber} received.`,
        userId: req.user._id,
      });

      item.receivedQuantity += receivedItem.quantity;

      if (receivedItem.notes) {
        item.notes = receivedItem.notes;
      }

      await item.save({ session });
    }

    const refreshedItems = await getTransferItems(
      session,
      req.organizationId,
      transfer._id
    );

    const fullyReceived = refreshedItems.every(
      (item) =>
        item.receivedQuantity === item.dispatchedQuantity
    );

    transfer.status = fullyReceived
      ? "received"
      : "partially_received";

    if (fullyReceived) {
      transfer.receivedAt = new Date();
    }

    transfer.updatedBy = req.user._id;
    await transfer.save({ session });

    return {
      stockTransfer: transfer,
      items: refreshedItems,
    };
  });
}

// --------------------------------------------------
// CANCEL DRAFT TRANSFER
// --------------------------------------------------

export async function cancelStockTransfer(
  req,
  stockTransferId,
  data
) {
  validateUser(req);
  validateObjectId(stockTransferId, "stock transfer ID");

  return runTransaction(async (session) => {
    const transfer = await getTransfer(
      session,
      req.organizationId,
      stockTransferId
    );

    if (transfer.status !== "draft") {
      throw httpError(
        400,
        "Only draft stock transfers can be cancelled. Dispatched transfers must be received or reconciled."
      );
    }

    transfer.status = "cancelled";
    transfer.cancelledAt = new Date();
    transfer.cancellationReason = data.cancellationReason;
    transfer.updatedBy = req.user._id;

    await transfer.save({ session });

    const items = await getTransferItems(
      session,
      req.organizationId,
      transfer._id
    );

    return {
      stockTransfer: transfer,
      items,
    };
  });
}
