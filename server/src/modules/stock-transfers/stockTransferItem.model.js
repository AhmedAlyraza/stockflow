import mongoose from "mongoose";

const stockTransferItemSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      immutable: true,
    },

    stockTransferId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StockTransfer",
      required: true,
      immutable: true,
    },

    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      immutable: true,
    },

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
        required: true,
      },
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isSafeInteger,
    },

    dispatchedQuantity: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },

    receivedQuantity: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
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
    versionKey: false,
  }
);

stockTransferItemSchema.index(
  { organizationId: 1, stockTransferId: 1, productId: 1 },
  { unique: true }
);

stockTransferItemSchema.index({
  organizationId: 1,
  productId: 1,
});

const StockTransferItem =
  mongoose.models.StockTransferItem ||
  mongoose.model("StockTransferItem", stockTransferItemSchema);

export default StockTransferItem;
