
import mongoose from "mongoose";
import AppError from "./AppError.js";

export function throwNotFound(message = "Resource not found") {
  throw new AppError(message, 404);
}

export function throwBadRequest(message) {
  throw new AppError(message, 400);
}

export function throwConflict(message) {
  throw new AppError(message, 409);
}

export function ensureValidObjectId(id, message = "Invalid ID") {
  if (!mongoose.isValidObjectId(id)) {
    throwBadRequest(message);
  }
}

export function getPagination(page = 1, limit = 20) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));

  return {
    page: safePage,
    limit: safeLimit,
    skip: (safePage - 1) * safeLimit,
  };
}

export function getPaginationMeta(total, page, limit) {
  return {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    hasNextPage: page * limit < total,
    hasPreviousPage: page > 1,
  };
}

export function handleDuplicateKey(error, resource = "Resource") {
  if (error?.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0];

    const messages = {
      sku: "A product with this SKU already exists in your organization",
      barcode: "A product with this barcode already exists in your organization",
      slug: "A category with this name already exists in your organization",
    };

    throwConflict(
      messages[field] || `${resource} already exists`
    );
  }

  throw error;
}
