import mongoose from "mongoose";

import PurchaseOrder from "./purchaseOrder.model.js";
import PurchaseOrderItem from "./purchaseOrderItem.model.js";

import Supplier from "../suppliers/supplier.model.js";
import Warehouse from "../warehouses/warehouse.model.js";
import Product from "../products/product.model.js";

import Inventory from "../inventory/inventory.model.js";
import StockMovement from "../inventory/stock-movement.model.js";

// --------------------------------------------------
// ERROR AND VALIDATION HELPERS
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

// --------------------------------------------------
// ENTITY VALIDATION
// --------------------------------------------------

async function getActiveSupplier(session, organizationId, supplierId) {
  const supplier = await Supplier.findOne({
    _id: supplierId,
    organizationId,
    status: "active",
  }).session(session);

  if (!supplier) {
    throw httpError(404, "Active supplier not found.");
  }

  return supplier;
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

async function getActiveProducts(
  session,
  organizationId,
  items,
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

// --------------------------------------------------
// PURCHASE HELPERS
// --------------------------------------------------

function calculateTotals(items) {
  let subtotal = 0;

  for (const item of items) {
    const lineTotal = item.quantity * item.unitCost;

    if (!Number.isSafeInteger(lineTotal)) {
      throw httpError(400, "Purchase item total is too large.");
    }

    subtotal += lineTotal;

    if (!Number.isSafeInteger(subtotal)) {
      throw httpError(400, "Purchase subtotal is too large.");
    }
  }

  return {
    subtotal,
    taxAmount: 0,
    discountAmount: 0,
    totalAmount: subtotal,
  };
}

function generatePurchaseNumber() {
  const date = new Date()
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "");

  const uniquePart = new mongoose.Types.ObjectId()
    .toString()
    .slice(-6)
    .toUpperCase();

  return `PO-${date}-${uniquePart}`;
}

async function buildPurchaseItems({
  session,
  organizationId,
  purchaseOrderId,
  items,
}) {
  const products = await getActiveProducts(
    session,
    organizationId,
    items,
  );

  return items.map((item) => {
    const product = products.get(String(item.productId));

    const lineTotal = item.quantity * item.unitCost;

    if (!Number.isSafeInteger(lineTotal)) {
      throw httpError(400, "Purchase item total is too large.");
    }

    return {
      organizationId,
      purchaseOrderId,
      productId: product._id,

      productSnapshot: {
        name: product.name,
        sku: product.sku,
        unit: product.unit || "piece",
      },

      quantity: item.quantity,
      receivedQuantity: 0,
      unitCost: item.unitCost,
      lineTotal,
      notes: item.notes || "",
    };
  });
}

async function getPurchaseOrder(
  organizationId,
  purchaseOrderId,
  session,
) {
  const query = PurchaseOrder.findOne({
    _id: purchaseOrderId,
    organizationId,
  });

  if (session) {
    query.session(session);
  }

  const purchaseOrder = await query;

  if (!purchaseOrder) {
    throw httpError(404, "Purchase order not found.");
  }

  return purchaseOrder;
}

async function getPurchaseOrderItems(
  organizationId,
  purchaseOrderId,
  session,
) {
  return PurchaseOrderItem.find({
    organizationId,
    purchaseOrderId,
  }).session(session || null);
}

// --------------------------------------------------
// CREATE PURCHASE ORDER
// --------------------------------------------------

export async function createPurchaseOrder(req, data) {
  validateUser(req);

  const { organizationId, user } = req;

  return runTransaction(async (session) => {
    await getActiveSupplier(
      session,
      organizationId,
      data.supplierId,
    );

    await getActiveWarehouse(
      session,
      organizationId,
      data.warehouseId,
    );

    const purchaseOrderId = new mongoose.Types.ObjectId();

    const itemDocuments = await buildPurchaseItems({
      session,
      organizationId,
      purchaseOrderId,
      items: data.items,
    });

    const totals = calculateTotals(itemDocuments);

    const [purchaseOrder] = await PurchaseOrder.create(
      [
        {
          _id: purchaseOrderId,
          organizationId,
          purchaseNumber: generatePurchaseNumber(),
          supplierId: data.supplierId,
          warehouseId: data.warehouseId,
          status: "draft",
          expectedAt: data.expectedAt
            ? new Date(data.expectedAt)
            : null,
          currency: data.currency || "PKR",
          notes: data.notes || "",
          ...totals,
          createdBy: user._id,
          updatedBy: user._id,
        },
      ],
      { session },
    );

    await PurchaseOrderItem.insertMany(itemDocuments, {
      session,
    });

    const savedItems = await getPurchaseOrderItems(
      organizationId,
      purchaseOrder._id,
      session,
    );

    return {
      purchaseOrder,
      items: savedItems,
    };
  });
}

// --------------------------------------------------
// LIST PURCHASE ORDERS
// --------------------------------------------------

export async function listPurchaseOrders(req, filters) {
  validateUser(req);

  const { organizationId } = req;

  const {
    search,
    status,
    supplierId,
    warehouseId,
    page = 1,
    limit = 20,
    sortBy = "createdAt",
    sortOrder = "desc",
  } = filters;

  const query = { organizationId };

  if (status && status !== "all") {
    query.status = status;
  }

  if (supplierId) {
    query.supplierId = supplierId;
  }

  if (warehouseId) {
    query.warehouseId = warehouseId;
  }

  if (search) {
    query.purchaseNumber = {
      $regex: escapeRegex(search),
      $options: "i",
    };
  }

  const skip = (page - 1) * limit;

  const sort = {
    [sortBy]: sortOrder === "asc" ? 1 : -1,
  };

  const [purchaseOrders, total] = await Promise.all([
    PurchaseOrder.find(query)
      .populate("supplierId", "name email phone")
      .populate("warehouseId", "name code")
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),

    PurchaseOrder.countDocuments(query),
  ]);

  return {
    purchaseOrders,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

// --------------------------------------------------
// GET PURCHASE ORDER DETAILS
// --------------------------------------------------

export async function getPurchaseOrderDetails(
  req,
  purchaseOrderId,
) {
  validateUser(req);
  validateObjectId(purchaseOrderId, "purchase order ID");

  const purchaseOrder = await PurchaseOrder.findOne({
    _id: purchaseOrderId,
    organizationId: req.organizationId,
  })
    .populate("supplierId")
    .populate("warehouseId")
    .lean();

  if (!purchaseOrder) {
    throw httpError(404, "Purchase order not found.");
  }

  const items = await PurchaseOrderItem.find({
    organizationId: req.organizationId,
    purchaseOrderId,
  }).lean();

  return {
    purchaseOrder,
    items,
  };
}

// --------------------------------------------------
// UPDATE DRAFT PURCHASE ORDER
// --------------------------------------------------

export async function updatePurchaseOrder(
  req,
  purchaseOrderId,
  data,
) {
  validateUser(req);
  validateObjectId(purchaseOrderId, "purchase order ID");

  const { organizationId, user } = req;

  return runTransaction(async (session) => {
    const purchaseOrder = await getPurchaseOrder(
      organizationId,
      purchaseOrderId,
      session,
    );

    if (purchaseOrder.status !== "draft") {
      throw httpError(
        409,
        "Only draft purchase orders can be updated.",
      );
    }

    const supplierId = data.supplierId || purchaseOrder.supplierId;
    const warehouseId = data.warehouseId || purchaseOrder.warehouseId;

    await getActiveSupplier(
      session,
      organizationId,
      supplierId,
    );

    await getActiveWarehouse(
      session,
      organizationId,
      warehouseId,
    );

    if (data.items) {
      const itemDocuments = await buildPurchaseItems({
        session,
        organizationId,
        purchaseOrderId,
        items: data.items,
      });

      const totals = calculateTotals(itemDocuments);

      await PurchaseOrderItem.deleteMany(
        {
          organizationId,
          purchaseOrderId,
        },
        { session },
      );

      await PurchaseOrderItem.insertMany(itemDocuments, {
        session,
      });

      Object.assign(purchaseOrder, totals);
    }

    if (data.supplierId) {
      purchaseOrder.supplierId = data.supplierId;
    }

    if (data.warehouseId) {
      purchaseOrder.warehouseId = data.warehouseId;
    }

    if (data.expectedAt !== undefined) {
      purchaseOrder.expectedAt = data.expectedAt
        ? new Date(data.expectedAt)
        : null;
    }

    if (data.currency) {
      purchaseOrder.currency = data.currency;
    }

    if (data.notes !== undefined) {
      purchaseOrder.notes = data.notes;
    }

    purchaseOrder.updatedBy = user._id;

    await purchaseOrder.save({ session });

    const items = await getPurchaseOrderItems(
      organizationId,
      purchaseOrderId,
      session,
    );

    return {
      purchaseOrder,
      items,
    };
  });
}

// --------------------------------------------------
// MARK PURCHASE ORDER AS ORDERED
// --------------------------------------------------

export async function markPurchaseOrderAsOrdered(
  req,
  purchaseOrderId,
) {
  validateUser(req);
  validateObjectId(purchaseOrderId, "purchase order ID");

  const { organizationId, user } = req;

  return runTransaction(async (session) => {
    const purchaseOrder = await getPurchaseOrder(
      organizationId,
      purchaseOrderId,
      session,
    );

    if (purchaseOrder.status !== "draft") {
      throw httpError(
        409,
        "Only draft purchase orders can be marked as ordered.",
      );
    }

    await getActiveSupplier(
      session,
      organizationId,
      purchaseOrder.supplierId,
    );

    await getActiveWarehouse(
      session,
      organizationId,
      purchaseOrder.warehouseId,
    );

    const items = await getPurchaseOrderItems(
      organizationId,
      purchaseOrderId,
      session,
    );

    if (!items.length) {
      throw httpError(
        409,
        "A purchase order must contain at least one item.",
      );
    }

    purchaseOrder.status = "ordered";
    purchaseOrder.orderedAt = new Date();
    purchaseOrder.updatedBy = user._id;

    await purchaseOrder.save({ session });

    return { purchaseOrder, items };
  });
}

// --------------------------------------------------
// RECEIVE PURCHASE ORDER ITEMS
// --------------------------------------------------

export async function receivePurchaseOrder(
  req,
  purchaseOrderId,
  data,
) {
  validateUser(req);
  validateObjectId(purchaseOrderId, "purchase order ID");

  const { organizationId, user } = req;

  return runTransaction(async (session) => {
    const purchaseOrder = await getPurchaseOrder(
      organizationId,
      purchaseOrderId,
      session,
    );

    if (
      !["ordered", "partially_received"].includes(
        purchaseOrder.status,
      )
    ) {
      throw httpError(
        409,
        "Only ordered or partially received purchases can be received.",
      );
    }

    await getActiveWarehouse(
      session,
      organizationId,
      purchaseOrder.warehouseId,
    );

    for (const receivedItem of data.items) {
      const purchaseItem = await PurchaseOrderItem.findOne({
        _id: receivedItem.purchaseOrderItemId,
        organizationId,
        purchaseOrderId,
      }).session(session);

      if (!purchaseItem) {
        throw httpError(
          404,
          "Purchase order item not found.",
        );
      }

      const remainingQuantity =
        purchaseItem.quantity - purchaseItem.receivedQuantity;

      if (receivedItem.quantity > remainingQuantity) {
        throw httpError(
          409,
          `Cannot receive more than the remaining quantity for ${purchaseItem.productSnapshot.sku}.`,
        );
      }

      const product = await Product.findOne({
        _id: purchaseItem.productId,
        organizationId,
      }).session(session);

      if (!product) {
        throw httpError(
          404,
          "Purchase product no longer exists.",
        );
      }

      let inventory = await Inventory.findOne({
        organizationId,
        warehouseId: purchaseOrder.warehouseId,
        productId: purchaseItem.productId,
      }).session(session);

      if (!inventory) {
        [inventory] = await Inventory.create(
          [
            {
              organizationId,
              warehouseId: purchaseOrder.warehouseId,
              productId: purchaseItem.productId,
              quantityOnHand: 0,
              quantityReserved: 0,
              reorderLevel: 0,
              createdBy: user._id,
              updatedBy: user._id,
            },
          ],
          { session },
        );
      }

      const before = {
        quantityOnHand: inventory.quantityOnHand,
        quantityReserved: inventory.quantityReserved,
      };

      const updatedInventory = await Inventory.findOneAndUpdate(
        {
          _id: inventory._id,
          organizationId,
        },
        {
          $inc: {
            quantityOnHand: receivedItem.quantity,
          },
          $set: {
            updatedBy: user._id,
          },
        },
        {
          returnDocument: "after",
          runValidators: true,
          session,
        },
      );

      if (!updatedInventory) {
        throw httpError(
          409,
          "Unable to update inventory during receiving.",
        );
      }

      await StockMovement.create(
        [
          {
            organizationId,
            warehouseId: purchaseOrder.warehouseId,
            productId: purchaseItem.productId,
            type: "purchase_received",
            quantity: receivedItem.quantity,

            quantityBefore: before.quantityOnHand,
            quantityAfter: updatedInventory.quantityOnHand,

            reservedBefore: before.quantityReserved,
            reservedAfter: updatedInventory.quantityReserved,

            referenceType: "purchase_order",
            referenceId: purchaseOrder._id,

            reason:
              receivedItem.notes ||
              `Received against ${purchaseOrder.purchaseNumber}.`,

            performedBy: user._id,
          },
        ],
        { session },
      );

      purchaseItem.receivedQuantity += receivedItem.quantity;

      await purchaseItem.save({ session });
    }

    const allItems = await getPurchaseOrderItems(
      organizationId,
      purchaseOrderId,
      session,
    );

    const fullyReceived = allItems.every(
      (item) => item.receivedQuantity === item.quantity,
    );

    purchaseOrder.status = fullyReceived
      ? "received"
      : "partially_received";

    if (fullyReceived) {
      purchaseOrder.receivedAt = new Date();
    }

    purchaseOrder.updatedBy = user._id;

    await purchaseOrder.save({ session });

    return {
      purchaseOrder,
      items: allItems,
    };
  });
}

// --------------------------------------------------
// CANCEL PURCHASE ORDER
// --------------------------------------------------

export async function cancelPurchaseOrder(
  req,
  purchaseOrderId,
  data,
) {
  validateUser(req);
  validateObjectId(purchaseOrderId, "purchase order ID");

  const { organizationId, user } = req;

  return runTransaction(async (session) => {
    const purchaseOrder = await getPurchaseOrder(
      organizationId,
      purchaseOrderId,
      session,
    );

    if (
      !["draft", "ordered", "partially_received"].includes(
        purchaseOrder.status,
      )
    ) {
      throw httpError(
        409,
        "This purchase order cannot be cancelled.",
      );
    }

    purchaseOrder.status = "cancelled";
    purchaseOrder.cancellationReason =
      data.cancellationReason;

    purchaseOrder.updatedBy = user._id;

    await purchaseOrder.save({ session });

    const items = await getPurchaseOrderItems(
      organizationId,
      purchaseOrderId,
      session,
    );

    return {
      purchaseOrder,
      items,
    };
  });
}
