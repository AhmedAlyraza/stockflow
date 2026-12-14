import env from "../config/env.js";

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = err.statusCode || 500;
  let message = err.message || "Something went wrong.";
  let errors = err.errors || [];

  // Mongoose validation errors
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed.";

    errors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
  }

  // Invalid MongoDB ObjectId
  if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid resource identifier.";
  }

  // MongoDB duplicate key errors
  if (err.code === 11000) {
    statusCode = 409;
    message = "A record with this information already exists.";
  }

  const isUnexpectedServerError = statusCode >= 500;

  if (isUnexpectedServerError) {
    console.error("Unexpected server error:", err);
    message = "Internal server error.";
  }

  return res.status(statusCode).json({
    success: false,
    message,
    ...(errors.length > 0 && !isUnexpectedServerError ? { errors } : {}),
    ...(env.NODE_ENV === "development" && !isUnexpectedServerError
      ? { stack: err.stack }
      : {}),
  });
};

export default errorHandler;
