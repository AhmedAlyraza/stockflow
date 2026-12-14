
import mongoose from "mongoose";
import Supplier from "./supplier.model.js";

const httpError = (statusCode, message) =>
  Object.assign(new Error(message), { statusCode });

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const ensureObjectId = (id) => mongoose.isValidObjectId(id);

export const createSupplier = async (req, data) => {
  const supplier = await Supplier.create({
    ...data,
    organizationId: req.organizationId,
    createdBy: req.user._id,
  });

  return supplier;
};

export const listSuppliers = async (req, filters) => {
  const {
    search,
    status = "active",
    page = 1,
    limit = 10,
    sortBy = "createdAt",
    sortOrder = "desc",
  } = filters;

  const query = {
    organizationId: req.organizationId,
  };

  if (status !== "all") {
    query.status = status;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    query.$or = [
      { name: regex },
      { contactPerson: regex },
      { email: regex },
      { phone: regex },
      { taxNumber: regex },
    ];
  }

  const skip = (page - 1) * limit;
  const sort = { [sortBy]: sortOrder === "asc" ? 1 : -1 };

  const [suppliers, total] = await Promise.all([
    Supplier.find(query).sort(sort).skip(skip).limit(limit).lean(),
    Supplier.countDocuments(query),
  ]);

  return {
    suppliers,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
};

export const getSupplierById = async (req, supplierId) => {
  if (!ensureObjectId(supplierId)) {
    throw httpError(404, "Supplier not found.");
  }

  const supplier = await Supplier.findOne({
    _id: supplierId,
    organizationId: req.organizationId,
  });

  if (!supplier) {
    throw httpError(404, "Supplier not found.");
  }

  return supplier;
};

export const updateSupplier = async (req, supplierId, data) => {
  if (!ensureObjectId(supplierId)) {
    throw httpError(404, "Supplier not found.");
  }

  const supplier = await Supplier.findOne({
    _id: supplierId,
    organizationId: req.organizationId,
  });

  if (!supplier) {
    throw httpError(404, "Supplier not found.");
  }

  if (supplier.status === "archived") {
    throw httpError(409, "Archived suppliers cannot be updated.");
  }

  Object.assign(supplier, data);
  supplier.updatedBy = req.user._id;

  await supplier.save();

  return supplier;
};

export const archiveSupplier = async (req, supplierId) => {
  if (!ensureObjectId(supplierId)) {
    throw httpError(404, "Supplier not found.");
  }

  const supplier = await Supplier.findOne({
    _id: supplierId,
    organizationId: req.organizationId,
  });

  if (!supplier) {
    throw httpError(404, "Supplier not found.");
  }

  if (supplier.status === "archived") {
    return supplier;
  }

  supplier.status = "archived";
  supplier.updatedBy = req.user._id;

  await supplier.save();

  return supplier;
};
