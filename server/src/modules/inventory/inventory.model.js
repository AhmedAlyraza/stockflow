import mongoose from "mongoose";

const inventorySchema = new mongoose.Schema(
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

    quantityOnHand: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Quantity on hand must be a safe integer.",
      },
    },

    quantityReserved: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Reserved quantity must be a safe integer.",
      },
    },

    reorderLevel: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Reorder level must be a safe integer.",
      },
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

// One inventory record per product per warehouse per organization.
inventorySchema.index(
  { organizationId: 1, warehouseId: 1, productId: 1 },
  { unique: true }
);

// Find all inventory records for an organization and warehouse.
inventorySchema.index({
  organizationId: 1,
  warehouseId: 1,
  updatedAt: -1,
});

// Find inventory records for a particular product across warehouses.
inventorySchema.index({
  organizationId: 1,
  productId: 1,
});

// Virtual quantity available for sale.
inventorySchema.virtual("quantityAvailable").get(function () {
  return this.quantityOnHand - this.quantityReserved;
});

// Virtual low-stock indicator.
inventorySchema.virtual("isLowStock").get(function () {
  return (
    this.quantityOnHand - this.quantityReserved <= this.reorderLevel
  );
});

// Include virtual fields in serialized responses.
inventorySchema.set("toJSON", { virtuals: true });
inventorySchema.set("toObject", { virtuals: true });

// Inventory consistency check before validation.
inventorySchema.pre("validate", function () {
  if (this.quantityReserved > this.quantityOnHand) {
    this.invalidate(
      "quantityReserved",
      "Reserved quantity cannot exceed quantity on hand."
    );
  }
});

const Inventory =
  mongoose.models.Inventory ||
  mongoose.model("Inventory", inventorySchema);

export default Inventory;
