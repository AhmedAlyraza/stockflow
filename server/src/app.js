import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import mongoose from "mongoose";

import config from "./config/index.js";
import apiRouter from "./routes/api.routes.js";
import notFound from "./middlewares/notFound.middleware.js";
import errorHandler from "./middlewares/error.middleware.js";

const app = express();

// Security headers
app.use(helmet());

// CORS
app.use(
  cors({
    origin: config.app.clientUrl,
    credentials: true,
  }),
);

// Request parsers
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true }));

// Cookies
app.use(cookieParser());

// Development logging
if (config.app.isDevelopment) {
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
app.use("/api/v1", apiRouter);

// Unknown routes
app.use(notFound);

// Global error handler - always last
app.use(errorHandler);

export default app;
