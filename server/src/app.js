import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import swaggerUi from "swagger-ui-express";

import config from "./config/index.js";
import corsMiddleware from "./config/cors.js";
import swaggerSpec from "./config/swagger.js";

import apiRouter from "./routes/api.routes.js";

import supplierRoutes from "./modules/suppliers/supplier.routes.js";
import customerRoutes from "./modules/customers/customer.routes.js";
import purchaseRoutes from "./modules/purchases/purchase.routes.js";
import salesRoutes from "./modules/sales-orders/sales.routes.js";
import stockTransferRoutes from "./modules/stock-transfers/stockTransfer.routes.js";
import returnRoutes from "./modules/returns/return.routes.js";
import dashboardRoutes from "./modules/dashboard/dashboard.routes.js";
import reportRoutes from "./modules/reports/report.routes.js";

import { apiRateLimiter } from "./middlewares/rate-limit.middleware.js";
import requestLogger from "./middlewares/request-logger.middleware.js";
import notFound from "./middlewares/notFound.middleware.js";
import errorHandler from "./middlewares/error.middleware.js";

const app = express();

// Trust only the configured deployment proxy.
app.set("trust proxy", config.app.trustProxy ? 1 : false);

// Hide Express fingerprint.
app.disable("x-powered-by");

// Security headers.
app.use(helmet());

// CORS.
app.use(corsMiddleware);

// HTTP request logging.
app.use(requestLogger);

// Request parsers with size limits.
app.use(express.json({ limit: "1mb" }));

app.use(
  express.urlencoded({
    extended: true,
    limit: "1mb",
    parameterLimit: 100,
  }),
);

// Cookie parser.
app.use(cookieParser());

// Liveness check.
app.get("/api/v1/health/live", (req, res) => {
  res.status(200).json({
    success: true,
    message: "StockFlow API is running",
  });
});

// Database readiness check.
app.get("/api/v1/health/ready", (req, res) => {
  const isConnected = mongoose.connection.readyState === 1;

  res.status(isConnected ? 200 : 503).json({
    success: isConnected,
    message: isConnected
      ? "StockFlow API and database are ready"
      : "Database connection is unavailable",
  });
});

// Apply general rate limiting to versioned API routes.
app.use("/api/v1", apiRateLimiter);

// Module routes.
app.use("/api/v1/suppliers", supplierRoutes);
app.use("/api/v1/customers", customerRoutes);
app.use("/api/v1/purchases", purchaseRoutes);
app.use("/api/v1/sales-orders", salesRoutes);
app.use("/api/v1/stock-transfers", stockTransferRoutes);
app.use("/api/v1/returns", returnRoutes);
app.use("/api/v1/dashboard", dashboardRoutes);
app.use("/api/v1/reports", reportRoutes);

// Core API routes.
app.use("/api/v1", apiRouter);

// OpenAPI JSON.
app.get("/api-docs.json", (req, res) => {
  res.json(swaggerSpec);
});

// Swagger UI.
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    explorer: true,
    customSiteTitle: "StockFlow API Documentation",
    swaggerOptions: {
      persistAuthorization: true,
    },
  }),
);

// Unknown routes.
app.use(notFound);

// Centralized error handler must remain last.
app.use(errorHandler);

export default app;
