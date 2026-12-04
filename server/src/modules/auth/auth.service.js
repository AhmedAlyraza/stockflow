
import crypto from "node:crypto";

import User from "../users/user.model.js";
import Session from "./session.model.js";

import { hashPassword } from "../../utils/password.js";
import {
  generateRefreshToken,
  hashToken,
} from "../../utils/token.js";
import { generateAccessToken } from "../../utils/jwt.js";

import config from "../../config/index.js";

const createSession = async ({ user, req }) => {
  const refreshToken = generateRefreshToken();
  const refreshTokenHash = hashToken(refreshToken);

  const session = await Session.create({
    userId: user._id,
    refreshTokenHash,
    deviceInfo: req.get("user-agent") || "Unknown device",
    ipAddress: req.ip || null,
    userAgent: req.get("user-agent") || null,
    expiresAt: new Date(
      Date.now() +
        config.auth.refreshTokenExpiresInDays * 24 * 60 * 60 * 1000
    ),
    lastUsedAt: new Date(),
  });

  const accessToken = generateAccessToken({
    userId: user._id,
    sessionId: session._id,
  });

  return {
    accessToken,
    refreshToken,
    session,
  };
};

export const registerUser = async (data, req) => {
  const { name, email, password } = data;

  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await User.exists({
    email: normalizedEmail,
  });

  if (existingUser) {
    const error = new Error("An account with this email already exists");
    error.statusCode = 409;
    throw error;
  }

  const passwordHash = await hashPassword(password);

  try {
    const user = await User.create({
      name,
      email: normalizedEmail,
      passwordHash,
    });

    const tokens = await createSession({
      user,
      req,
    });

    return {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        platformRole: user.platformRole,
        isEmailVerified: user.isEmailVerified,
      },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  } catch (error) {
    // Protect against duplicate registration requests arriving
    // at nearly the same time.
    if (error.code === 11000) {
      const duplicateError = new Error(
        "An account with this email already exists"
      );
      duplicateError.statusCode = 409;
      throw duplicateError;
    }

    throw error;
  }
};
