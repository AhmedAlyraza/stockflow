
import mongoose from "mongoose";

const returnSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      immutable: true,
    },
    returnNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    salesOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SalesOrder",
      required: true,
      immutable: true,
    },
    warehouseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Warehouse",
      required: true,
      immutable: true,
    },
    status: {
      type: String,
      enum: ["completed"],
      default: "completed",
      required: true,
    },
    reason: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    refundAmount: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isSafeInteger,
    },
    refundMethod: {
      type: String,
      enum: [
        "none",
        "cash",
        "bank_transfer",
        "card",
        "store_credit",
      ],
      default: "none",
      required: true,
    },
    refundedAt: {
      type: Date,
      default: null,
    },
    currency: {
      type: String,
      uppercase: true,
      trim: true,
      minlength: 3,
      maxlength: 3,
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

returnSchema.index(
  { organizationId: 1, returnNumber: 1 },
  { unique: true },
);

returnSchema.index({
  organizationId: 1,
  salesOrderId: 1,
  createdAt: -1,
});

returnSchema.index({
  organizationId: 1,
  createdAt: -1,
});

const Return =
  mongoose.models.Return || mongoose.model("Return", returnSchema);

export default Return;
