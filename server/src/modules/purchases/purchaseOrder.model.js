
import mongoose from "mongoose";

const { Schema } = mongoose;

const purchaseOrderSchema = new Schema(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      immutable: true,
      index: true,
    },

    purchaseNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },

    supplierId: {
      type: Schema.Types.ObjectId,
      ref: "Supplier",
      required: true,
    },

    warehouseId: {
      type: Schema.Types.ObjectId,
      ref: "Warehouse",
      required: true,
    },

    status: {
      type: String,
      enum: [
        "draft",
        "ordered",
        "partially_received",
        "received",
        "cancelled",
      ],
      default: "draft",
      required: true,
    },

    orderedAt: {
      type: Date,
      default: null,
    },

    expectedAt: {
      type: Date,
      default: null,
    },

    receivedAt: {
      type: Date,
      default: null,
    },

    // All amounts are stored in integer minor units.
    subtotal: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    taxAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalAmount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    currency: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      default: "PKR",
      minlength: 3,
      maxlength: 3,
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
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// Purchase number must be unique within an organization.
purchaseOrderSchema.index(
  {
    organizationId: 1,
    purchaseNumber: 1,
  },
  {
    unique: true,
  },
);

purchaseOrderSchema.index({
  organizationId: 1,
  status: 1,
  createdAt: -1,
});

purchaseOrderSchema.index({
  organizationId: 1,
  supplierId: 1,
  createdAt: -1,
});

purchaseOrderSchema.index({
  organizationId: 1,
  warehouseId: 1,
});

purchaseOrderSchema.index({
  organizationId: 1,
  expectedAt: 1,
});

// Validate monetary values.
purchaseOrderSchema.pre("validate", function () {
  const amounts = [
    "subtotal",
    "taxAmount",
    "discountAmount",
    "totalAmount",
  ];

  for (const field of amounts) {
    const value = this[field];

    if (!Number.isSafeInteger(value) || value < 0) {
      this.invalidate(
        field,
        `${field} must be a non-negative safe integer.`,
      );
    }
  }

  const calculatedTotal =
    this.subtotal + this.taxAmount - this.discountAmount;

  if (
    Number.isSafeInteger(calculatedTotal) &&
    calculatedTotal >= 0 &&
    this.totalAmount !== calculatedTotal
  ) {
    this.invalidate(
      "totalAmount",
      "Total amount must equal subtotal plus tax minus discount.",
    );
  }
});

const PurchaseOrder = mongoose.model(
  "PurchaseOrder",
  purchaseOrderSchema,
);

export default PurchaseOrder;
