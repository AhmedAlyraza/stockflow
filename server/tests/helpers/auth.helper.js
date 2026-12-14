import User from "../../src/modules/users/user.model.js";
import Organization from "../../src/modules/organizations/organization.model.js";
import Membership from "../../src/modules/memberships/membership.model.js";
import Session from "../../src/modules/auth/session.model.js";

import { hashPassword } from "../../src/utils/password.js";
import {
  generateRefreshToken,
  hashToken,
} from "../../src/utils/token.js";

import { generateAccessToken } from "../../src/utils/jwt.js";

export const createTestUser = async ({
  name = "Test User",
  email = `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`,
  status = "active",
  platformRole = "user",
} = {}) => {
  const passwordHash = await hashPassword("TestPassword123!");

  return User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    status,
    platformRole,
    isEmailVerified: true,
  });
};

export const createTestOrganization = async ({
  name = "Test Organization",
  slug = `test-org-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  createdBy,
  status = "active",
} = {}) => {
  return Organization.create({
    name,
    slug,
    status,
    createdBy,
    industry: "Retail",
    size: "2-10",
    timezone: "Asia/Karachi",
    currency: "PKR",
  });
};

export const createTestMembership = async ({
  userId,
  organizationId,
  role = "owner",
  status = "active",
  permissions = [],
  invitedBy = userId,
} = {}) => {
  return Membership.create({
    userId,
    organizationId,
    role,
    status,
    permissions,
    invitedBy,
    joinedAt: new Date(),
  });
};

export const createAuthenticatedUser = async (userOptions = {}) => {
  const user = await createTestUser(userOptions);

  const refreshToken = generateRefreshToken();

  const session = await Session.create({
    userId: user._id,
    refreshTokenHash: hashToken(refreshToken),
    deviceInfo: "Automated test",
    ipAddress: "127.0.0.1",
    userAgent: "StockFlow Vitest",
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    lastUsedAt: new Date(),
  });

  const accessToken = generateAccessToken({
    userId: user._id,
    sessionId: session._id,
  });

  return {
    user,
    session,
    accessToken,
    authorization: `Bearer ${accessToken}`,
  };
};

export const createOrganizationForUser = async ({
  userId,
  name,
  slug,
  role = "owner",
  membershipStatus = "active",
  organizationStatus = "active",
} = {}) => {
  const organization = await createTestOrganization({
    name,
    slug,
    createdBy: userId,
    status: organizationStatus,
  });

  const membership = await createTestMembership({
    userId,
    organizationId: organization._id,
    role,
    status: membershipStatus,
  });

  return {
    organization,
    membership,
  };
};
