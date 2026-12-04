import cors from "cors";
import config from "./index.js";

const allowedOrigins = [
  config.app.clientUrl,
];

export const corsOptions = {
  origin(origin, callback) {
    // Allow requests without an Origin header, such as
    // server-to-server requests and local health checks.
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Origin not allowed by CORS"));
  },

  credentials: true,

  methods: [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "OPTIONS",
  ],

  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Organization-Id",
    "X-CSRF-Token",
    "Idempotency-Key",
  ],
};

export default cors(corsOptions);
