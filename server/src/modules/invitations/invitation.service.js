import crypto from "crypto";
import mongoose from "mongoose";

import Invitation from "./invitation.model.js";
import Membership from "../memberships/membership.model.js";
import Organization from "../organizations/organization.model.js";
import User from "../users/user.model.js";

import {
  generateRandomToken,
  hashToken,
} from "../../utils/token.js";

import { sendInvitationEmail } from "../auth/email.service.js";

const createHttpError = (status, message) => {
  const error = new Error(message);
  error.statusCode = status;
  return error;
};

const normalizeEmail = (email) => email.trim().toLowerCase();

const INVITATION_EXPIRY_DAYS = 7;

const getInvitationExpiry = () => {
  const expiresAt = new Date();
  expiresAt.setDate(
    expiresAt.getDate() + INVITATION_EXPIRY_DAYS,
  );

  return expiresAt;
};

const getFrontendUrl = () => {
  const url = process.env.CLIENT_URL;

  if (!url) {
    throw createHttpError(
      500,
      "Frontend URL is not configured.",
    );
  }

  return url.replace(/\/$/, "");
};

export const createInvitation = async ({
  organizationId,
  invitedBy,
  email,
  role,
}) => {
  const normalizedEmail = normalizeEmail(email);

  const [organization, inviter] = await Promise.all([
    Organization.findOne({
      _id: organizationId,
      status: "active",
    }),

    User.findById(invitedBy).select("name email status"),
  ]);

  if (!organization) {
    throw createHttpError(404, "Organization not found.");
  }

  if (!inviter || inviter.status !== "active") {
    throw createHttpError(401, "Inviter account is unavailable.");
  }

  const existingUser = await User.findOne({
    email: normalizedEmail,
  }).select("_id");

  if (existingUser) {
    const existingMembership = await Membership.findOne({
      userId: existingUser._id,
      organizationId,
      status: "active",
    });

    if (existingMembership) {
      throw createHttpError(
        409,
        "This user is already an active member.",
      );
    }
  }

  const pendingInvitation = await Invitation.findOne({
    organizationId,
    email: normalizedEmail,
    status: "pending",
    expiresAt: { $gt: new Date() },
  });

  if (pendingInvitation) {
    throw createHttpError(
      409,
      "A pending invitation already exists for this email.",
    );
  }

  const rawToken = generateRandomToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = getInvitationExpiry();

  const invitation = await Invitation.create({
    organizationId,
    email: normalizedEmail,
    role,
    tokenHash,
    status: "pending",
    invitedBy,
    expiresAt,
  });

  const invitationUrl =
    `${getFrontendUrl()}/accept-invitation?token=` +
    encodeURIComponent(rawToken);

  try {
    await sendInvitationEmail({
      email: normalizedEmail,
      organizationName: organization.name,
      inviterName: inviter.name,
      invitationUrl,
      expiresAt,
    });
  } catch (error) {
    await Invitation.updateOne(
      {
        _id: invitation._id,
        status: "pending",
      },
      {
        $set: {
          status: "revoked",
          revokedAt: new Date(),
        },
      },
    );

    throw error;
  }

  return {
    _id: invitation._id,
    email: invitation.email,
    role: invitation.role,
    status: invitation.status,
    expiresAt: invitation.expiresAt,
  };
};

export const getOrganizationInvitations = async (
  organizationId,
) => {
  return Invitation.find({
    organizationId,
    status: "pending",
    expiresAt: { $gt: new Date() },
  })
    .populate("invitedBy", "name email")
    .select("-tokenHash")
    .sort({ createdAt: -1 })
    .lean();
};

export const acceptInvitation = async ({
  token,
  userId,
}) => {
  const tokenHash = hashToken(token);
  const session = await mongoose.startSession();

  try {
    let acceptedMembership;

    await session.withTransaction(async () => {
      const invitation = await Invitation.findOne({
        tokenHash,
        status: "pending",
        expiresAt: { $gt: new Date() },
      })
        .select("+tokenHash")
        .session(session);

      if (!invitation) {
        throw createHttpError(
          400,
          "Invitation is invalid, expired, or already used.",
        );
      }

      const user = await User.findById(userId)
        .select("email status")
        .session(session);

      if (!user || user.status !== "active") {
        throw createHttpError(401, "Your account is unavailable.");
      }

      if (normalizeEmail(user.email) !== invitation.email) {
        throw createHttpError(
          403,
          "This invitation belongs to a different email address.",
        );
      }

      const organization = await Organization.findOne({
        _id: invitation.organizationId,
        status: "active",
      }).session(session);

      if (!organization) {
        throw createHttpError(
          404,
          "The invited organization is unavailable.",
        );
      }

      const existingMembership = await Membership.findOne({
        userId,
        organizationId: invitation.organizationId,
      }).session(session);

      if (existingMembership?.status === "active") {
        throw createHttpError(
          409,
          "You are already an active member of this organization.",
        );
      }

      if (existingMembership) {
        existingMembership.role = invitation.role;
        existingMembership.permissions = [];
        existingMembership.status = "active";
        existingMembership.invitedBy = invitation.invitedBy;
        existingMembership.joinedAt = new Date();

        await existingMembership.save({ session });

        acceptedMembership = existingMembership;
      } else {
        const [membership] = await Membership.create(
          [
            {
              userId,
              organizationId: invitation.organizationId,
              role: invitation.role,
              permissions: [],
              status: "active",
              invitedBy: invitation.invitedBy,
              joinedAt: new Date(),
            },
          ],
          { session },
        );

        acceptedMembership = membership;
      }

      const updateResult = await Invitation.updateOne(
        {
          _id: invitation._id,
          status: "pending",
          expiresAt: { $gt: new Date() },
        },
        {
          $set: {
            status: "accepted",
            acceptedBy: userId,
            acceptedAt: new Date(),
          },
        },
        { session },
      );

      if (updateResult.modifiedCount !== 1) {
        throw createHttpError(
          409,
          "This invitation has already been used.",
        );
      }
    });

    return acceptedMembership;
  } finally {
    await session.endSession();
  }
};

export const revokeInvitation = async ({
  invitationId,
  organizationId,
}) => {
  const invitation = await Invitation.findOneAndUpdate(
    {
      _id: invitationId,
      organizationId,
      status: "pending",
    },
    {
      $set: {
        status: "revoked",
        revokedAt: new Date(),
      },
    },
    { new: true },
  ).select("-tokenHash");

  if (!invitation) {
    throw createHttpError(
      404,
      "Pending invitation not found.",
    );
  }

  return invitation;
};
