import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import mongoose from "mongoose";

import env from "./config/env.js";
import apiRouter from "./routes/api.routes.js";
import supplierRoutes from "./modules/suppliers/supplier.routes.js";
import customerRoutes from "./modules/customers/customer.routes.js";
import notFound from "./middlewares/notFound.middleware.js";
import errorHandler from "./middlewares/error.middleware.js";

const app = express();

const allowedOrigins = [
  new URL(env.CLIENT_URL).origin,
];

app.disable("x-powered-by");

// Security headers
app.use(helmet());

// CORS
app.use(
  cors({
    origin(origin, callback) {
      // Requests without an Origin can include server-to-server
      // requests and local health checks. They are not browser CORS.
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-CSRF-Token",
      "X-Organization-Id",
    ],
  })
);

// Request parsers
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// Cookies
app.use(cookieParser());

// Development logging
if (env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// Liveness check
app.get("/api/v1/health/live", (req, res) => {
  res.status(200).json({
    success: true,
    message: "StockFlow API is running",
  });
});

// Database readiness check
app.get("/api/v1/health/ready", (req, res) => {
  const isConnected = mongoose.connection.readyState === 1;

  res.status(isConnected ? 200 : 503).json({
    success: isConnected,
    message: isConnected
      ? "StockFlow API and database are ready"
      : "Database connection is unavailable",
  });
});

// Versioned API
app.use("/api/v1/suppliers", supplierRoutes);
app.use("/api/v1/customers", customerRoutes);
app.use("/api/v1", apiRouter);

// Unknown routes
app.use(notFound);

// Global error handler - always last
app.use(errorHandler);

export default app;
