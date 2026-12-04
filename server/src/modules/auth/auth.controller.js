
import { registerUser } from "./auth.service.js";
import config from "../../config/index.js";

const setAuthCookies = (res, refreshToken) => {
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: config.app.isProduction,
    sameSite: "lax",
    path: "/api/v1/auth",
    maxAge:
      config.auth.refreshTokenExpiresInDays *
      24 *
      60 *
      60 *
      1000,
  });
};

export const register = async (req, res, next) => {
  try {
    const result = await registerUser(req.validated.body, req);

    setAuthCookies(res, result.refreshToken);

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
