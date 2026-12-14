

import {
  createSupplier,
  listSuppliers,
  getSupplierById,
  updateSupplier,
  archiveSupplier,
} from "./supplier.service.js";

export const createSupplierController = async (req, res, next) => {
  try {
    const supplier = await createSupplier(req, req.validated.body);

    res.status(201).json({
      success: true,
      message: "Supplier created successfully.",
      data: { supplier },
    });
  } catch (error) {
    next(error);
  }
};

export const listSuppliersController = async (req, res, next) => {
  try {
    const result = await listSuppliers(req, req.validated.query);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getSupplierController = async (req, res, next) => {
  try {
    const supplier = await getSupplierById(
      req,
      req.validated.params.supplierId,
    );

    res.status(200).json({
      success: true,
      data: { supplier },
    });
  } catch (error) {
    next(error);
  }
};

export const updateSupplierController = async (req, res, next) => {
  try {
    const supplier = await updateSupplier(
      req,
      req.validated.params.supplierId,
      req.validated.body,
    );

    res.status(200).json({
      success: true,
      message: "Supplier updated successfully.",
      data: { supplier },
    });
  } catch (error) {
    next(error);
  }
};

export const archiveSupplierController = async (req, res, next) => {
  try {
    const supplier = await archiveSupplier(
      req,
      req.validated.params.supplierId,
    );

    res.status(200).json({
      success: true,
      message: "Supplier archived successfully.",
      data: { supplier },
    });
  } catch (error) {
    next(error);
  }
};
