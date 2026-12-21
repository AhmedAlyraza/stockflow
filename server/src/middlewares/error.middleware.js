import env from "../config/env.js";
import logger from "../utils/logger.js";

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = Number.isInteger(err.statusCode)
    ? err.statusCode
    : Number.isInteger(err.status)
      ? err.status
      : 500;

  let message = err.message || "Something went wrong.";
  let errors = Array.isArray(err.errors) ? err.errors : [];

  // Malformed JSON request body.
  if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON request body.";
  }

  // Request body exceeds configured limit.
  if (err.type === "entity.too.large") {
    statusCode = 413;
    message = "Request payload is too large.";
  }

  // CORS rejection.
  if (err.message === "Origin not allowed by CORS") {
    statusCode = 403;
    message = "This origin is not allowed.";
  }

  // Mongoose validation.
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed.";

    errors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
  }

  // Invalid MongoDB ObjectId.
  if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid resource identifier.";
  }

  // Duplicate MongoDB record.
  if (err.code === 11000) {
    statusCode = 409;
    message = "A record with this information already exists.";
  }

  const isUnexpectedServerError = statusCode >= 500;

  if (isUnexpectedServerError) {
    logger.error(
      {
        err,
        requestId: req.id,
        method: req.method,
        path: req.originalUrl,
        statusCode,
      },
      "Unexpected server error",
    );

    statusCode = 500;
    message = "Internal server error.";
    errors = [];
  }

  return res.status(statusCode).json({
    success: false,
    message,

    ...(errors.length > 0 ? { errors } : {}),

    ...(env.NODE_ENV === "development" && !isUnexpectedServerError
      ? { stack: err.stack }
      : {}),
  });
};

export default errorHandler;
