import crypto from "node:crypto";
import env from "../../config/env.js";

export const csrfCookieName = "stockflow_csrf";

const isProduction = env.NODE_ENV === "production";

export const csrfCookieOptions = {
  httpOnly: false,
  secure: isProduction,
  sameSite: "lax",
  path: "/api/v1/auth",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export const generateCsrfToken = () =>
  crypto.randomBytes(32).toString("hex");

export const csrfMiddleware = (req, res, next) => {
  const cookieToken = req.cookies?.[csrfCookieName];
  const headerToken = req.get("X-CSRF-Token");

  if (
    typeof cookieToken !== "string" ||
    typeof headerToken !== "string" ||
    cookieToken.length !== 64 ||
    headerToken.length !== 64
  ) {
    return res.status(403).json({
      success: false,
      message: "CSRF validation failed.",
    });
  }

  const cookieBuffer = Buffer.from(cookieToken, "hex");
  const headerBuffer = Buffer.from(headerToken, "hex");

  if (
    cookieBuffer.length !== 32 ||
    headerBuffer.length !== 32 ||
    !crypto.timingSafeEqual(cookieBuffer, headerBuffer)
  ) {
    return res.status(403).json({
      success: false,
      message: "CSRF validation failed.",
    });
  }

  const allowedOrigin = new URL(env.CLIENT_URL).origin;
  const requestOrigin = req.get("Origin");

  if (requestOrigin !== allowedOrigin) {
    return res.status(403).json({
      success: false,
      message: "Request origin is not allowed.",
    });
  }

  next();
};
