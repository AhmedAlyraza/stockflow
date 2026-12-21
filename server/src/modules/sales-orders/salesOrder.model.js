import mongoose from "mongoose";

const salesOrderSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      immutable: true,
    },
    orderNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },
    warehouseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Warehouse",
      required: true,
    },
    status: {
      type: String,
      enum: ["draft", "confirmed", "fulfilled", "cancelled"],
      default: "draft",
      required: true,
    },
    orderedAt: { type: Date, default: Date.now },
    expectedAt: {
      type: Date,
      default: null,
    },
    confirmedAt: { type: Date, default: null },
    fulfilledAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    subtotal: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    currency: {
      type: String,
      uppercase: true,
      trim: true,
      minlength: 3,
      maxlength: 3,
      default: "PKR",
    },
    notes: { type: String, trim: true, maxlength: 2000, default: "" },
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true, versionKey: false },
);

salesOrderSchema.index({ organizationId: 1, orderNumber: 1 }, { unique: true });

salesOrderSchema.index({
  organizationId: 1,
  status: 1,
  createdAt: -1,
});

salesOrderSchema.index({
  organizationId: 1,
  customerId: 1,
  createdAt: -1,
});

salesOrderSchema.index({
  organizationId: 1,
  warehouseId: 1,
});

salesOrderSchema.pre("validate", function () {
  for (const field of [
    "subtotal",
    "discountAmount",
    "taxAmount",
    "totalAmount",
  ]) {
    if (!Number.isSafeInteger(this[field]) || this[field] < 0) {
      this.invalidate(field, `${field} must be a non-negative safe integer.`);
    }
  }

  if (
    this.discountAmount > this.subtotal ||
    this.totalAmount !== this.subtotal - this.discountAmount + this.taxAmount
  ) {
    this.invalidate("totalAmount", "Sales order totals are inconsistent.");
  }
});

const SalesOrder =
  mongoose.models.SalesOrder || mongoose.model("SalesOrder", salesOrderSchema);

export default SalesOrder;
