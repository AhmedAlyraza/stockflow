import Membership from "./membership.model.js";

const createHttpError = (status, message) => {
  const error = new Error(message);
  error.statusCode = status;
  return error;
};

const findTargetMember = async (membershipId, organizationId) => {
  const membership = await Membership.findOne({
    _id: membershipId,
    organizationId,
  });

  if (!membership) {
    throw createHttpError(404, "Team member not found.");
  }

  return membership;
};

const preventOwnerManagement = (membership) => {
  if (membership.role === "owner") {
    throw createHttpError(
      403,
      "Owner accounts cannot be modified through ordinary team management.",
    );
  }
};

export const getOrganizationMembers = async (organizationId) => {
  return Membership.find({
    organizationId,
    status: { $in: ["active", "suspended"] },
  })
    .populate("userId", "name email avatarUrl status")
    .sort({ role: 1, createdAt: 1 })
    .lean();
};

export const changeMemberRole = async ({
  membershipId,
  organizationId,
  role,
}) => {
  const membership = await findTargetMember(
    membershipId,
    organizationId,
  );

  preventOwnerManagement(membership);

  if (membership.status === "revoked") {
    throw createHttpError(
      409,
      "Revoked membership cannot be changed.",
    );
  }

  membership.role = role;

  // Clear old custom grants when changing roles.
  // This prevents permissions from the previous role carrying over.
  membership.permissions = [];

  await membership.save();

  return membership;
};

export const updateMemberStatus = async ({
  membershipId,
  organizationId,
  status,
}) => {
  const membership = await findTargetMember(
    membershipId,
    organizationId,
  );

  preventOwnerManagement(membership);

  if (membership.status === "revoked") {
    throw createHttpError(
      409,
      "Revoked membership cannot be reactivated here. Send a new invitation.",
    );
  }

  membership.status = status;

  await membership.save();

  return membership;
};

export const removeMember = async ({
  membershipId,
  organizationId,
}) => {
  const membership = await findTargetMember(
    membershipId,
    organizationId,
  );

  preventOwnerManagement(membership);

  if (membership.status === "revoked") {
    throw createHttpError(
      409,
      "This member has already been removed.",
    );
  }

  membership.status = "revoked";
  membership.permissions = [];

  await membership.save();

  return membership;
};
