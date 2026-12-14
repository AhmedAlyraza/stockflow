import mongoose from "mongoose";

const membershipSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },

    role: {
      type: String,
      enum: ["owner", "inventory_manager", "sales_staff"],
      required: true,
    },

    permissions: {
      type: [String],
      default: [],
    },

    status: {
      type: String,
      enum: ["active", "pending", "suspended", "revoked"],
      default: "pending",
    },

    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    joinedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

// A user can have only one membership per organization.
membershipSchema.index({ userId: 1, organizationId: 1 }, { unique: true });

// Useful for listing members of an organization.
membershipSchema.index({
  organizationId: 1,
  status: 1,
  createdAt: -1,
});

const Membership = mongoose.model("Membership", membershipSchema);

export default Membership;
