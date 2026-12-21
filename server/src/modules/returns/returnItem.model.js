
import mongoose from "mongoose";

const returnItemSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      immutable: true,
    },
    returnId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Return",
      required: true,
      immutable: true,
    },
    salesOrderItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SalesOrderItem",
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
      name: { type: String, required: true },
      sku: { type: String, required: true },
      unit: { type: String, required: true },
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isSafeInteger,
    },
    disposition: {
      type: String,
      enum: ["restock", "damaged"],
      required: true,
    },
    refundValue: {
      type: Number,
      required: true,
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
  },
);

returnItemSchema.index({
  organizationId: 1,
  returnId: 1,
});

returnItemSchema.index({
  organizationId: 1,
  salesOrderItemId: 1,
});

const ReturnItem =
  mongoose.models.ReturnItem ||
  mongoose.model("ReturnItem", returnItemSchema);

export default ReturnItem;
