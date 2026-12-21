import mongoose from "mongoose";

const stockTransferSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      immutable: true,
    },

    transferNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },

    sourceWarehouseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Warehouse",
      required: true,
      immutable: true,
    },

    destinationWarehouseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Warehouse",
      required: true,
      immutable: true,
    },

    status: {
      type: String,
      enum: [
        "draft",
        "dispatched",
        "partially_received",
        "received",
        "cancelled",
      ],
      default: "draft",
      required: true,
    },

    dispatchedAt: {
      type: Date,
      default: null,
    },

    receivedAt: {
      type: Date,
      default: null,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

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
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

stockTransferSchema.index(
  { organizationId: 1, transferNumber: 1 },
  { unique: true }
);

stockTransferSchema.index({
  organizationId: 1,
  status: 1,
  createdAt: -1,
});

stockTransferSchema.index({
  organizationId: 1,
  sourceWarehouseId: 1,
  createdAt: -1,
});

stockTransferSchema.index({
  organizationId: 1,
  destinationWarehouseId: 1,
  createdAt: -1,
});

const StockTransfer =
  mongoose.models.StockTransfer ||
  mongoose.model("StockTransfer", stockTransferSchema);

export default StockTransfer;
