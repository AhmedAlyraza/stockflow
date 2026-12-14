
import mongoose from "mongoose";
import Customer from "./customer.model.js";

const httpError = (statusCode, message) =>
  Object.assign(new Error(message), { statusCode });

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const ensureObjectId = (id) => mongoose.isValidObjectId(id);

export const createCustomer = async (req, data) => {
  const customer = await Customer.create({
    ...data,
    organizationId: req.organizationId,
    createdBy: req.user._id,
  });

  return customer;
};

export const listCustomers = async (req, filters) => {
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

  const [customers, total] = await Promise.all([
    Customer.find(query).sort(sort).skip(skip).limit(limit).lean(),
    Customer.countDocuments(query),
  ]);

  return {
    customers,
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

export const getCustomerById = async (req, customerId) => {
  if (!ensureObjectId(customerId)) {
    throw httpError(404, "Customer not found.");
  }

  const customer = await Customer.findOne({
    _id: customerId,
    organizationId: req.organizationId,
  });

  if (!customer) {
    throw httpError(404, "Customer not found.");
  }

  return customer;
};

export const updateCustomer = async (req, customerId, data) => {
  if (!ensureObjectId(customerId)) {
    throw httpError(404, "Customer not found.");
  }

  const customer = await Customer.findOne({
    _id: customerId,
    organizationId: req.organizationId,
  });

  if (!customer) {
    throw httpError(404, "Customer not found.");
  }

  if (customer.status === "archived") {
    throw httpError(409, "Archived customers cannot be updated.");
  }

  Object.assign(customer, data);
  customer.updatedBy = req.user._id;

  await customer.save();

  return customer;
};

export const archiveCustomer = async (req, customerId) => {
  if (!ensureObjectId(customerId)) {
    throw httpError(404, "Customer not found.");
  }

  const customer = await Customer.findOne({
    _id: customerId,
    organizationId: req.organizationId,
  });

  if (!customer) {
    throw httpError(404, "Customer not found.");
  }

  if (customer.status === "archived") {
    return customer;
  }

  customer.status = "archived";
  customer.updatedBy = req.user._id;

  await customer.save();

  return customer;
};
