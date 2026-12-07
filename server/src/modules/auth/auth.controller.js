
import {
  loginUser,
  refreshUserSession,
  logoutUser,
  logoutAllUserSessions,
  getUserSessions,
  revokeUserSession,
} from "./auth.service.js";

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
    const { registerUser } = await import("./auth.service.js");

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
    await logoutUser(req.session._id, req.user.id);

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
