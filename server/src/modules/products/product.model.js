
import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      immutable: true,
      index: true,
    },

    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    sku: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 64,
    },

    barcode: {
      type: String,
      trim: true,
      default: null,
      maxlength: 100,
    },

    unit: {
      type: String,
      enum: [
        "piece",
        "kg",
        "gram",
        "litre",
        "metre",
        "box",
        "pack",
      ],
      default: "piece",
      required: true,
    },

    productType: {
      type: String,
      enum: ["physical", "service"],
      default: "physical",
      required: true,
    },

    // Store money in integer minor units.
    // Example: PKR 1,250.50 = 125050 paisa.
    costPrice: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isSafeInteger,
    },

    sellingPrice: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isSafeInteger,
    },

    lowStockThreshold: {
      type: Number,
      default: 5,
      min: 0,
      validate: Number.isSafeInteger,
    },

    imageUrl: {
      type: String,
      trim: true,
      default: null,
      maxlength: 2048,
    },

    status: {
      type: String,
      enum: ["active", "archived"],
      default: "active",
      required: true,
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
  {
    timestamps: true,
    versionKey: false,
  }
);

// A SKU is unique inside an organization, not globally.
productSchema.index(
  { organizationId: 1, sku: 1 },
  { unique: true, name: "unique_product_sku_per_organization" }
);

// A barcode, when supplied, must also be unique per organization.
productSchema.index(
  { organizationId: 1, barcode: 1 },
  {
    unique: true,
    name: "unique_product_barcode_per_organization",
    partialFilterExpression: {
      barcode: { $type: "string" },
    },
  }
);

productSchema.index({
  organizationId: 1,
  status: 1,
  createdAt: -1,
});

productSchema.index({
  organizationId: 1,
  categoryId: 1,
});

productSchema.index({
  organizationId: 1,
  name: 1,
});

productSchema.index({
  organizationId: 1,
  updatedAt: -1,
});

const Product =
  mongoose.models.Product ||
  mongoose.model("Product", productSchema);

export default Product;
