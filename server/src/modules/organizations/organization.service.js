import mongoose from "mongoose";
import Organization from "./organization.model.js";
import Membership from "../memberships/membership.model.js";

const createHttpError = (status, message) => {
  const error = new Error(message);
  error.statusCode = status;
  return error;
};

const generateSlugBase = (name) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "organization";

const generateUniqueSlug = async (name, session) => {
  const base = generateSlugBase(name);
  let slug = base;
  let counter = 1;

  while (
    await Organization.exists({ slug }).session(session)
  ) {
    slug = `${base}-${counter}`;
    counter += 1;
  }

  return slug;
};

export const createOrganization = async (userId, data) => {
  const session = await mongoose.startSession();

  try {
    let createdOrganization;

    await session.withTransaction(async () => {
      const slug = await generateUniqueSlug(data.name, session);

      const [organization] = await Organization.create(
        [
          {
            name: data.name,
            slug,
            industry: data.industry || "",
            size: data.size || "solo",
            timezone: data.timezone || "Asia/Karachi",
            currency: data.currency || "PKR",
            createdBy: userId,
          },
        ],
        { session },
      );

      await Membership.create(
        [
          {
            userId,
            organizationId: organization._id,
            role: "owner",
            permissions: [],
            status: "active",
            invitedBy: userId,
            joinedAt: new Date(),
          },
        ],
        { session },
      );

      createdOrganization = organization;
    });

    return createdOrganization;
  } catch (error) {
    if (error.code === 11000) {
      throw createHttpError(
        409,
        "An organization with this identifier already exists.",
      );
    }

    throw error;
  } finally {
    await session.endSession();
  }
};

export const getUserOrganizations = async (userId) => {
  const memberships = await Membership.find({
    userId,
    status: "active",
  })
    .populate({
      path: "organizationId",
      match: { status: "active" },
      select: "name slug industry size logoUrl timezone currency status",
    })
    .sort({ createdAt: -1 })
    .lean();

  return memberships
    .filter((membership) => membership.organizationId)
    .map((membership) => ({
      organization: membership.organizationId,
      membership: {
        _id: membership._id,
        role: membership.role,
        permissions: membership.permissions,
        joinedAt: membership.joinedAt,
      },
    }));
};

export const getOrganizationById = async (organizationId) => {
  const organization = await Organization.findOne({
    _id: organizationId,
    status: "active",
  }).lean();

  if (!organization) {
    throw createHttpError(404, "Organization not found.");
  }

  return organization;
};

export const updateOrganization = async (organizationId, data) => {
  const organization = await Organization.findOneAndUpdate(
    {
      _id: organizationId,
      status: "active",
    },
    {
      $set: data,
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!organization) {
    throw createHttpError(404, "Organization not found.");
  }

  return organization;
};
