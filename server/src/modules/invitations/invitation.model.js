import mongoose from "mongoose";

const invitationSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true, // <-- 1. Update: index: true add hua hai
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254, // <-- 2. Update: maxlength: 254 add hua hai
    },

    role: {
      type: String,
      enum: ["inventory_manager", "sales_staff"],
      required: true,
    },

    tokenHash: {
      type: String,
      required: true,
      select: false,
    },

    status: {
      type: String,
      enum: ["pending", "accepted", "expired", "revoked"],
      default: "pending",
      index: true, // <-- 3. Update: index: true add hua hai
    },

    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    acceptedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    acceptedAt: {
      type: Date,
      default: null,
    },

    revokedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Find invitations for an organization.
invitationSchema.index({
  organizationId: 1,
  status: 1,
  createdAt: -1,
});

// Find pending invitations by email.
invitationSchema.index({
  email: 1,
  status: 1,
});

// Automatically delete expired invitation records.
invitationSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

const Invitation = mongoose.model("Invitation", invitationSchema);

export default Invitation;
