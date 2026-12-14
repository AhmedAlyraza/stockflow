
import * as warehouseService from "./warehouse.service.js";

export async function createWarehouse(req, res, next) {
  try {
    const warehouse = await warehouseService.createWarehouse(
      req,
      req.validated.body
    );

    res.status(201).json({
      success: true,
      message: "Warehouse created successfully.",
      data: { warehouse },
    });
  } catch (error) {
    next(error);
  }
}

export async function listWarehouses(req, res, next) {
  try {
    const result = await warehouseService.listWarehouses(req);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getWarehouse(req, res, next) {
  try {
    const warehouse = await warehouseService.getWarehouseById(
      req,
      req.params.warehouseId
    );

    res.status(200).json({
      success: true,
      data: { warehouse },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateWarehouse(req, res, next) {
  try {
    const warehouse = await warehouseService.updateWarehouse(
      req,
      req.params.warehouseId,
      req.validated.body
    );

    res.status(200).json({
      success: true,
      message: "Warehouse updated successfully.",
      data: { warehouse },
    });
  } catch (error) {
    next(error);
  }
}

export async function archiveWarehouse(req, res, next) {
  try {
    const warehouse = await warehouseService.archiveWarehouse(
      req,
      req.params.warehouseId
    );

    res.status(200).json({
      success: true,
      message: "Warehouse archived successfully.",
      data: { warehouse },
    });
  } catch (error) {
    next(error);
  }
}

export async function setDefaultWarehouse(req, res, next) {
  try {
    const warehouse = await warehouseService.setDefaultWarehouse(
      req,
      req.params.warehouseId
    );

    res.status(200).json({
      success: true,
      message: "Default warehouse updated successfully.",
      data: { warehouse },
    });
  } catch (error) {
    next(error);
  }
}
