
import mongoose from "mongoose";

import User from "../users/user.model.js";
import Session from "./session.model.js";
import PasswordResetToken from "./password-reset-token.model.js";
import EmailVerificationToken from "./email-verification-token.model.js";

import { hashPassword, comparePassword } from "../../utils/password.js";
import { generateRandomToken, hashToken } from "../../utils/token.js";

import {
  sendPasswordResetEmail,
  sendEmailVerificationEmail,
} from "./email.service.js";

const createHttpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const PASSWORD_RESET_EXPIRY_MINUTES = 15;
const EMAIL_VERIFICATION_EXPIRY_HOURS = 24;

const getExpiryDate = (amount, unit) => {
  const date = new Date();

  if (unit === "minutes") {
    date.setMinutes(date.getMinutes() + amount);
  } else {
    date.setHours(date.getHours() + amount);
  }

  return date;
};

// --------------------------------------------------
// FORGOT PASSWORD
// --------------------------------------------------

export const requestPasswordReset = async (email) => {
  const normalizedEmail = email.toLowerCase().trim();

  const genericResponse = {
    message:
      "If an account exists with this email, password reset instructions will be sent.",
  };

  const user = await User.findOne({
    email: normalizedEmail,
    status: "active",
  });

  // Do not reveal whether an email is registered.
  if (!user) {
    return genericResponse;
  }

  const rawToken = generateRandomToken(32);
  const tokenHash = hashToken(rawToken);

  const expiresAt = getExpiryDate(
    PASSWORD_RESET_EXPIRY_MINUTES,
    "minutes"
  );

  await PasswordResetToken.updateMany(
    {
      userId: user._id,
      usedAt: null,
    },
    {
      $set: { usedAt: new Date() },
    }
  );

  await PasswordResetToken.create({
    userId: user._id,
    tokenHash,
    expiresAt,
  });

  await sendPasswordResetEmail({
    email: user.email,
    token: rawToken,
  });

  return genericResponse;
};

// --------------------------------------------------
// RESET PASSWORD
// --------------------------------------------------

export const resetPassword = async ({
  token,
  newPassword,
}) => {
  const tokenHash = hashToken(token);
  const passwordHash = await hashPassword(newPassword);

  const mongoSession = await mongoose.startSession();

  try {
    await mongoSession.withTransaction(async () => {
      const resetToken = await PasswordResetToken.findOneAndUpdate(
        {
          tokenHash,
          usedAt: null,
          expiresAt: { $gt: new Date() },
        },
        {
          $set: { usedAt: new Date() },
        },
        {
          returnDocument: "after",
          session: mongoSession,
        }
      );

      if (!resetToken) {
        throw createHttpError(
          400,
          "This password reset link is invalid or expired."
        );
      }

      const user = await User.findOneAndUpdate(
        {
          _id: resetToken.userId,
          status: "active",
        },
        {
          $set: {
            passwordHash,
            passwordChangedAt: new Date(),
          },
        },
        {
          returnDocument: "after",
          session: mongoSession,
        }
      );

      if (!user) {
        throw createHttpError(
          400,
          "This password reset link is invalid or expired."
        );
      }

      // Revoke every existing login session.
      await Session.updateMany(
        {
          userId: user._id,
          revokedAt: null,
        },
        {
          $set: { revokedAt: new Date() },
        },
        {
          session: mongoSession,
        }
      );

      // Invalidate any other outstanding reset links.
      await PasswordResetToken.updateMany(
        {
          userId: user._id,
          usedAt: null,
        },
        {
          $set: { usedAt: new Date() },
        },
        {
          session: mongoSession,
        }
      );
    });
  } finally {
    await mongoSession.endSession();
  }

  return {
    message: "Password has been reset successfully. Please log in again.",
  };
};

// --------------------------------------------------
// CHANGE PASSWORD
// --------------------------------------------------

export const changePassword = async ({
  userId,
  currentSessionId,
  currentPassword,
  newPassword,
}) => {
  const user = await User.findOne({
    _id: userId,
    status: "active",
  }).select("+passwordHash");

  if (!user) {
    throw createHttpError(404, "User account not found.");
  }

  const isPasswordCorrect = await comparePassword(
    currentPassword,
    user.passwordHash
  );

  if (!isPasswordCorrect) {
    throw createHttpError(400, "Current password is incorrect.");
  }

  const passwordHash = await hashPassword(newPassword);
  const now = new Date();

  const mongoSession = await mongoose.startSession();

  try {
    await mongoSession.withTransaction(async () => {
      const updateResult = await User.updateOne(
        {
          _id: userId,
          status: "active",
        },
        {
          $set: {
            passwordHash,
            passwordChangedAt: now,
          },
        },
        {
          session: mongoSession,
        }
      );

      if (updateResult.matchedCount !== 1) {
        throw createHttpError(404, "User account not found.");
      }

      // Keep the current session active, revoke all other sessions.
      await Session.updateMany(
        {
          userId,
          _id: { $ne: currentSessionId },
          revokedAt: null,
        },
        {
          $set: { revokedAt: now },
        },
        {
          session: mongoSession,
        }
      );
    });
  } finally {
    await mongoSession.endSession();
  }

  return {
    message: "Password changed successfully. Other sessions were logged out.",
  };
};

// --------------------------------------------------
// SEND EMAIL VERIFICATION
// --------------------------------------------------

export const sendEmailVerification = async (userId) => {
  const user = await User.findOne({
    _id: userId,
    status: "active",
  });

  if (!user) {
    throw createHttpError(404, "User account not found.");
  }

  if (user.isEmailVerified) {
    return {
      message: "Your email address is already verified.",
    };
  }

  const rawToken = generateRandomToken(32);
  const tokenHash = hashToken(rawToken);

  const expiresAt = getExpiryDate(
    EMAIL_VERIFICATION_EXPIRY_HOURS,
    "hours"
  );

  await EmailVerificationToken.updateMany(
    {
      userId: user._id,
      usedAt: null,
    },
    {
      $set: { usedAt: new Date() },
    }
  );

  await EmailVerificationToken.create({
    userId: user._id,
    tokenHash,
    expiresAt,
  });

  await sendEmailVerificationEmail({
    email: user.email,
    token: rawToken,
  });

  return {
    message: "If verification is needed, a verification email will be sent.",
  };
};

// --------------------------------------------------
// VERIFY EMAIL
// --------------------------------------------------

export const verifyEmail = async (token) => {
  const tokenHash = hashToken(token);
  const mongoSession = await mongoose.startSession();

  try {
    await mongoSession.withTransaction(async () => {
      const verificationToken =
        await EmailVerificationToken.findOneAndUpdate(
          {
            tokenHash,
            usedAt: null,
            expiresAt: { $gt: new Date() },
          },
          {
            $set: { usedAt: new Date() },
          },
          {
            returnDocument: "after",
            session: mongoSession,
          }
        );

      if (!verificationToken) {
        throw createHttpError(
          400,
          "This verification link is invalid or expired."
        );
      }

      const user = await User.findOneAndUpdate(
        {
          _id: verificationToken.userId,
          status: "active",
        },
        {
          $set: { isEmailVerified: true },
        },
        {
          returnDocument: "after",
          session: mongoSession,
        }
      );

      if (!user) {
        throw createHttpError(
          400,
          "This verification link is invalid or expired."
        );
      }

      await EmailVerificationToken.updateMany(
        {
          userId: user._id,
          usedAt: null,
        },
        {
          $set: { usedAt: new Date() },
        },
        {
          session: mongoSession,
        }
      );
    });
  } finally {
    await mongoSession.endSession();
  }

  return {
    message: "Email address verified successfully.",
  };
};
