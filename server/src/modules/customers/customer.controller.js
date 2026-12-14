
import {
  createCustomer,
  listCustomers,
  getCustomerById,
  updateCustomer,
  archiveCustomer,
} from "./customer.service.js";

export const createCustomerController = async (req, res, next) => {
  try {
    const customer = await createCustomer(req, req.validated.body);

    res.status(201).json({
      success: true,
      message: "Customer created successfully.",
      data: { customer },
    });
  } catch (error) {
    next(error);
  }
};

export const listCustomersController = async (req, res, next) => {
  try {
    const result = await listCustomers(req, req.validated.query);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getCustomerController = async (req, res, next) => {
  try {
    const customer = await getCustomerById(
      req,
      req.validated.params.customerId,
    );

    res.status(200).json({
      success: true,
      data: { customer },
    });
  } catch (error) {
    next(error);
  }
};

export const updateCustomerController = async (req, res, next) => {
  try {
    const customer = await updateCustomer(
      req,
      req.validated.params.customerId,
      req.validated.body,
    );

    res.status(200).json({
      success: true,
      message: "Customer updated successfully.",
      data: { customer },
    });
  } catch (error) {
    next(error);
  }
};

export const archiveCustomerController = async (req, res, next) => {
  try {
    const customer = await archiveCustomer(
      req,
      req.validated.params.customerId,
    );

    res.status(200).json({
      success: true,
      message: "Customer archived successfully.",
      data: { customer },
    });
  } catch (error) {
    next(error);
  }
};
