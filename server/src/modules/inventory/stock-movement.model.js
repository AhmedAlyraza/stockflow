
import mongoose from "mongoose";

const stockMovementSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      immutable: true,
    },

    warehouseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Warehouse",
      required: true,
      immutable: true,
    },

    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      immutable: true,
    },

    type: {
      type: String,
      enum: [
        "opening_stock",
        "purchase_received",
        "sale_fulfilled",
        "adjustment_in",
        "adjustment_out",
        "reservation",
        "reservation_release",
        "transfer_in",
        "transfer_out",
        "return_received",
      ],
      required: true,
      immutable: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
      immutable: true,
      validate: {
        validator: Number.isSafeInteger,
        message: "Movement quantity must be a safe integer.",
      },
    },

    quantityBefore: {
      type: Number,
      required: true,
      min: 0,
      immutable: true,
    },

    quantityAfter: {
      type: Number,
      required: true,
      min: 0,
      immutable: true,
    },

    reservedBefore: {
      type: Number,
      required: true,
      min: 0,
      immutable: true,
    },

    reservedAfter: {
      type: Number,
      required: true,
      min: 0,
      immutable: true,
    },

    referenceType: {
      type: String,
      enum: [
        "manual_adjustment",
        "purchase_order",
        "sales_order",
        "stock_transfer",
        "return",
        "opening_balance",
        "system",
      ],
      required: true,
      immutable: true,
    },

    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      immutable: true,
    },

    reason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
      immutable: true,
    },

    idempotencyKey: {
      type: String,
      trim: true,
      maxlength: 150,
      immutable: true,
    },

    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Organization-scoped inventory history.
stockMovementSchema.index({
  organizationId: 1,
  warehouseId: 1,
  createdAt: -1,
});

// Product movement history.
stockMovementSchema.index({
  organizationId: 1,
  productId: 1,
  createdAt: -1,
});

// Prevent duplicate processing when a caller supplies an idempotency key.
stockMovementSchema.index(
  { organizationId: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      idempotencyKey: { $type: "string" },
    },
  }
);

const StockMovement =
  mongoose.models.StockMovement ||
  mongoose.model("StockMovement", stockMovementSchema);

export default StockMovement;
