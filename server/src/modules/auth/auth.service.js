import User from "../users/user.model.js";
import Session from "./session.model.js";
import { comparePassword, hashPassword } from "../../utils/password.js";

// import { comparePassword } from "../../utils/password.js";
import { generateRefreshToken, hashToken } from "../../utils/token.js";
import { generateAccessToken } from "../../utils/jwt.js";

import config from "../../config/index.js";

const createHttpError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const getRefreshExpiry = () => {
  return new Date(
    Date.now() + config.auth.refreshTokenExpiresInDays * 24 * 60 * 60 * 1000,
  );
};

const createSession = async (user, req) => {
  const refreshToken = generateRefreshToken();

  const session = await Session.create({
    userId: user._id,
    refreshTokenHash: hashToken(refreshToken),
    deviceInfo: req.get("user-agent") || "Unknown device",
    ipAddress: req.ip || null,
    userAgent: req.get("user-agent") || null,
    expiresAt: getRefreshExpiry(),
    lastUsedAt: new Date(),
  });

  const accessToken = generateAccessToken({
    userId: user._id,
    sessionId: session._id,
  });

  return {
    session,
    accessToken,
    refreshToken,
  };
};

const getSafeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  avatarUrl: user.avatarUrl,
  platformRole: user.platformRole,
  isEmailVerified: user.isEmailVerified,
});

export const registerUser = async ({ name, email, password }, req) => {
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw createHttpError("Email is already registered", 409);
  }

  const passwordHash = await hashPassword(password);

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
  });

  const tokens = await createSession(user, req);

  return {
    user: getSafeUser(user),
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
};

export const loginUser = async ({ email, password }, req) => {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({
    email: normalizedEmail,
  }).select("+passwordHash");

  // Use the same response for unknown email and wrong password.
  if (!user) {
    throw createHttpError("Invalid email or password", 401);
  }

  const passwordMatches = await comparePassword(password, user.passwordHash);

  if (!passwordMatches) {
    throw createHttpError("Invalid email or password", 401);
  }

  if (user.status !== "active") {
    throw createHttpError("Account is unavailable", 403);
  }

  const tokens = await createSession(user, req);

  user.lastLoginAt = new Date();
  await user.save();

  return {
    user: getSafeUser(user),
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
};

export const refreshUserSession = async (refreshToken) => {
  if (!refreshToken) {
    throw createHttpError("Refresh token is required", 401);
  }

  const oldTokenHash = hashToken(refreshToken);
  const newRefreshToken = generateRefreshToken();
  const newTokenHash = hashToken(newRefreshToken);

  // Atomic rotation: only the session containing the current
  // valid token can be updated.
  const session = await Session.findOneAndUpdate(
    {
      refreshTokenHash: oldTokenHash,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    },
    {
      $set: {
        refreshTokenHash: newTokenHash,
        expiresAt: getRefreshExpiry(),
        lastUsedAt: new Date(),
      },
    },
    {
      returnDocument: "after",
    },
  );

  if (!session) {
    throw createHttpError(
      "Refresh session is invalid or expired. Please log in again.",
      401,
    );
  }

  const user = await User.findOne({
    _id: session.userId,
    status: "active",
  });

  if (!user) {
    await Session.updateOne(
      { _id: session._id },
      { $set: { revokedAt: new Date() } },
    );

    throw createHttpError("Account is unavailable", 401);
  }

  const accessToken = generateAccessToken({
    userId: user._id,
    sessionId: session._id,
  });

  return {
    accessToken,
    refreshToken: newRefreshToken,
  };
};

export const logoutUser = async (sessionId, userId) => {
  const session = await Session.findOneAndUpdate(
    {
      _id: sessionId,
      userId,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    },
    {
      returnDocument: "after",
    },
  );

  return Boolean(session);
};

export const logoutAllUserSessions = async (userId) => {
  const result = await Session.updateMany(
    {
      userId,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    },
  );

  return result.modifiedCount;
};

export const getUserSessions = async (userId) => {
  return Session.find({
    userId,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  })
    .select("deviceInfo ipAddress userAgent createdAt lastUsedAt expiresAt")
    .sort({ lastUsedAt: -1 })
    .lean();
};

export const revokeUserSession = async (sessionId, userId) => {
  const session = await Session.findOneAndUpdate(
    {
      _id: sessionId,
      userId,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    },
    {
      returnDocument: "after",
    },
  );

  if (!session) {
    throw createHttpError("Session not found", 404);
  }

  return true;
};
