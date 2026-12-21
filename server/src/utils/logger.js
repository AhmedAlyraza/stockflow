import pino from "pino";

const isDevelopment = process.env.NODE_ENV === "development";

const logger = pino({
  level: process.env.LOG_LEVEL || (isDevelopment ? "debug" : "info"),

  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "res.headers.set-cookie",
      "password",
      "currentPassword",
      "newPassword",
      "token",
      "accessToken",
      "refreshToken",
      "secret",
    ],
    censor: "[REDACTED]",
  },

  base: {
    service: "stockflow-api",
    environment: process.env.NODE_ENV || "development",
  },

  timestamp: pino.stdTimeFunctions.isoTime,
});

export default logger;
