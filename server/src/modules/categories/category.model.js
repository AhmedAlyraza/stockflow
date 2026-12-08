
import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      immutable: true,
      index: true,
    },

    parentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 120,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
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

// Category slugs must be unique within each organization.
categorySchema.index(
  { organizationId: 1, slug: 1 },
  { unique: true, name: "unique_category_slug_per_organization" }
);

categorySchema.index({
  organizationId: 1,
  status: 1,
  createdAt: -1,
});

categorySchema.index({
  organizationId: 1,
  parentId: 1,
});

categorySchema.index({
  organizationId: 1,
  name: 1,
});

const Category =
  mongoose.models.Category ||
  mongoose.model("Category", categorySchema);

export default Category;
