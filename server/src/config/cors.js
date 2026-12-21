import cors from "cors";
import config from "./index.js";

const allowedOrigins = [new URL(config.app.clientUrl).origin];

export const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    const error = new Error("Origin not allowed by CORS");
    error.statusCode = 403;

    return callback(error);
  },

  credentials: true,

  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],

  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Organization-Id",
    "X-CSRF-Token",
    "Idempotency-Key",
  ],

  maxAge: 86400,
};

export default cors(corsOptions);
