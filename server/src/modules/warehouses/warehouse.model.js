
import mongoose from "mongoose";

const warehouseSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      immutable: true,
      index: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      minlength: 2,
      maxlength: 30,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    address: {
      street: { type: String, trim: true, maxlength: 150, default: "" },
      city: { type: String, trim: true, maxlength: 100, default: "" },
      state: { type: String, trim: true, maxlength: 100, default: "" },
      postalCode: { type: String, trim: true, maxlength: 30, default: "" },
      country: { type: String, trim: true, maxlength: 100, default: "" },
    },

    contactName: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    contactPhone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: "",
    },

    status: {
      type: String,
      enum: ["active", "inactive", "archived"],
      default: "active",
      index: true,
    },

    isDefault: {
      type: Boolean,
      default: false,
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

// Warehouse codes must be unique within an organization.
warehouseSchema.index(
  { organizationId: 1, code: 1 },
  { unique: true }
);

// Useful for warehouse listings.
warehouseSchema.index({
  organizationId: 1,
  status: 1,
  createdAt: -1,
});

// Only one default warehouse per organization.
warehouseSchema.index(
  { organizationId: 1, isDefault: 1 },
  {
    unique: true,
    partialFilterExpression: { isDefault: true },
  }
);

const Warehouse =
  mongoose.models.Warehouse ||
  mongoose.model("Warehouse", warehouseSchema);

export default Warehouse;
