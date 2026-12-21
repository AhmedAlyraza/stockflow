
import mongoose from "mongoose";

const { Schema } = mongoose;

const purchaseOrderItemSchema = new Schema(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      immutable: true,
    },

    purchaseOrderId: {
      type: Schema.Types.ObjectId,
      ref: "PurchaseOrder",
      required: true,
    },

    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },

    // Snapshot of product information at purchase time.
    productSnapshot: {
      name: {
        type: String,
        required: true,
        trim: true,
      },
      sku: {
        type: String,
        required: true,
        trim: true,
      },
      unit: {
        type: String,
        default: "piece",
        trim: true,
      },
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Quantity must be a safe integer.",
      },
    },

    receivedQuantity: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Received quantity must be a safe integer.",
      },
    },

    // All monetary amounts are stored in minor units.
    unitCost: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Unit cost must be a safe integer.",
      },
    },

    lineTotal: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Line total must be a safe integer.",
      },
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

// Each product can appear only once per purchase order.
purchaseOrderItemSchema.index(
  {
    organizationId: 1,
    purchaseOrderId: 1,
    productId: 1,
  },
  {
    unique: true,
  },
);

purchaseOrderItemSchema.index({
  organizationId: 1,
  productId: 1,
});

purchaseOrderItemSchema.pre("validate", function () {
  if (this.receivedQuantity > this.quantity) {
    this.invalidate(
      "receivedQuantity",
      "Received quantity cannot exceed ordered quantity.",
    );
  }

  const expectedTotal = this.quantity * this.unitCost;

  if (
    !Number.isSafeInteger(expectedTotal) ||
    this.lineTotal !== expectedTotal
  ) {
    this.invalidate(
      "lineTotal",
      "Line total must equal quantity multiplied by unit cost.",
    );
  }
});

const PurchaseOrderItem = mongoose.model(
  "PurchaseOrderItem",
  purchaseOrderItemSchema,
);

export default PurchaseOrderItem;
