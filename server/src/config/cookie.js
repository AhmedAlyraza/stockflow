
import env from "./env.js";

const isProduction = env.NODE_ENV === "production";

export const refreshCookieName = isProduction
  ? "__Host-stockflow_refresh"
  : "stockflow_refresh";

export const refreshCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax",
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export const clearRefreshCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax",
  path: "/",
};
