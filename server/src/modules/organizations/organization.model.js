import mongoose from "mongoose";

const organizationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      maxlength: 100,
    },

    industry: {
      type: String,
      trim: true,
      maxlength: 80,
      default: "",
    },

    size: {
      type: String,
      enum: ["solo", "2-10", "11-50", "51-200", "200+"],
      default: "solo",
    },

    logoUrl: {
      type: String,
      trim: true,
      default: null,
    },

    timezone: {
      type: String,
      default: "Asia/Karachi",
    },

    currency: {
      type: String,
      uppercase: true,
      trim: true,
      default: "PKR",
      minlength: 3,
      maxlength: 3,
    },

    status: {
      type: String,
      enum: ["active", "suspended", "deleted"],
      default: "active",
      index: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

const Organization = mongoose.model("Organization", organizationSchema);

export default Organization;
