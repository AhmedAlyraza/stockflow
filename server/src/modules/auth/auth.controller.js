import {
  registerUser,
  loginUser,
  refreshUserSession,
  logoutUser,
  logoutAllUserSessions,
  getUserSessions,
  revokeUserSession,
} from "./auth.service.js";

import {
  requestPasswordReset,
  resetPassword,
  changePassword,
  sendEmailVerification,
  verifyEmail,
} from "./account-security.service.js";

import config from "../../config/index.js";

const cookieOptions = {
  httpOnly: true,
  secure: config.app.isProduction,
  sameSite: "lax",
  path: "/api/v1/auth",
};

const setRefreshCookie = (res, refreshToken) => {
  res.cookie("refreshToken", refreshToken, {
    ...cookieOptions,
    maxAge:
      config.auth.refreshTokenExpiresInDays *
      24 *
      60 *
      60 *
      1000,
  });
};

const clearRefreshCookie = (res) => {
  res.clearCookie("refreshToken", cookieOptions);
};

export const register = async (req, res, next) => {
  try {
    const result = await registerUser(req.validated.body, req);

    setRefreshCookie(res, result.refreshToken);

    return res.status(201).json({
      success: true,
      message: "Account created successfully",
      data: {
        user: result.user,
        accessToken: result.accessToken,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const result = await loginUser(req.validated.body, req);

    setRefreshCookie(res, result.refreshToken);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        user: result.user,
        accessToken: result.accessToken,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const refresh = async (req, res, next) => {
  try {
    const result = await refreshUserSession(
      req.cookies?.refreshToken
    );

    setRefreshCookie(res, result.refreshToken);

    return res.status(200).json({
      success: true,
      message: "Session refreshed successfully",
      data: {
        accessToken: result.accessToken,
      },
    });
  } catch (error) {
    clearRefreshCookie(res);
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    await logoutUser(req.session.id, req.user.id);

    clearRefreshCookie(res);

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    next(error);
  }
};

export const logoutAll = async (req, res, next) => {
  try {
    await logoutAllUserSessions(req.user.id);

    clearRefreshCookie(res);

    return res.status(200).json({
      success: true,
      message: "All sessions have been logged out",
    });
  } catch (error) {
    next(error);
  }
};

export const getSessions = async (req, res, next) => {
  try {
    const sessions = await getUserSessions(req.user.id);

    return res.status(200).json({
      success: true,
      message: "Sessions retrieved successfully",
      data: {
        sessions,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const revokeSession = async (req, res, next) => {
  try {
    await revokeUserSession(
      req.params.sessionId,
      req.user.id
    );

    return res.status(200).json({
      success: true,
      message: "Session revoked successfully",
    });
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const result = await requestPasswordReset(
      req.validated.body.email
    );

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const resetPasswordController = async (req, res, next) => {
  try {
    const result = await resetPassword(req.validated.body);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const changePasswordController = async (req, res, next) => {
  try {
    const result = await changePassword({
      ...req.validated.body,
      userId: req.user.id,
      currentSessionId: req.session.id,
    });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const resendVerificationEmail = async (req, res, next) => {
  try {
    const result = await sendEmailVerification(req.user.id);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const verifyEmailController = async (req, res, next) => {
  try {
    const result = await verifyEmail(req.validated.body.token);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};
