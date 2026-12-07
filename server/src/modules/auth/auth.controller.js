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

import {
  csrfCookieName,
  csrfCookieOptions,
  generateCsrfToken,
} from "./csrf.js";

import {
  refreshCookieName,
  refreshCookieOptions,
  clearRefreshCookieOptions,
} from "../../config/cookie.js";

const setRefreshCookie = (res, token) => {
  res.cookie(
    refreshCookieName,
    token,
    refreshCookieOptions
  );
};

const clearRefreshCookie = (res) => {
  res.clearCookie(
    refreshCookieName,
    clearRefreshCookieOptions
  );
};

const clearCsrfCookie = (res) => {
  res.clearCookie(csrfCookieName, {
    ...csrfCookieOptions,
    maxAge: undefined,
  });
};

export const getCsrfToken = (req, res) => {
  const token = generateCsrfToken();

  res.cookie(csrfCookieName, token, csrfCookieOptions);

  return res.status(200).json({
    success: true,
    csrfToken: token,
  });
};

export const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      avatarUrl: req.user.avatarUrl,
      platformRole: req.user.platformRole,
      isEmailVerified: req.user.isEmailVerified,
      status: req.user.status,
    },
  });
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
    const refreshToken = req.cookies?.[refreshCookieName];

    const result = await refreshUserSession(refreshToken);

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
    await logoutUser(req.session._id, req.user.id);

    clearRefreshCookie(res);
    clearCsrfCookie(res);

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
    clearCsrfCookie(res);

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

    clearRefreshCookie(res);
    clearCsrfCookie(res);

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
      userId: req.user._id,
      currentSessionId: req.session._id,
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
    const result = await sendEmailVerification(req.user._id);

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
