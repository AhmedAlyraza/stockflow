
import mongoose from "mongoose";

const salesOrderItemSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      immutable: true,
    },
    salesOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SalesOrder",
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
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isSafeInteger,
    },
    lineTotal: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isSafeInteger,
    },
    notes: { type: String, trim: true, maxlength: 500, default: "" },
  },
  { timestamps: true, versionKey: false },
);

salesOrderItemSchema.index(
  { organizationId: 1, salesOrderId: 1, productId: 1 },
  { unique: true },
);

salesOrderItemSchema.index({
  organizationId: 1,
  productId: 1,
});

salesOrderItemSchema.pre("validate", function () {
  if (this.lineTotal !== this.quantity * this.unitPrice) {
    this.invalidate("lineTotal", "Line total is inconsistent.");
  }
});

const SalesOrderItem =
  mongoose.models.SalesOrderItem ||
  mongoose.model("SalesOrderItem", salesOrderItemSchema);

export default SalesOrderItem;
