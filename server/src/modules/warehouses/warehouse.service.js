import mongoose from "mongoose";
import Warehouse from "./warehouse.model.js";
import Inventory from "../inventory/inventory.model.js";
import {
  getPagination,
  buildPaginationResult,
} from "../../utils/pagination.js";

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function normalizeCode(code) {
  return code.trim().toUpperCase();
}

function handleDuplicateError(error) {
  if (error?.code === 11000) {
    throw createHttpError(
      409,
      "A warehouse with this code already exists in your organization."
    );
  }

  throw error;
}

function validateOrganizationId(organizationId) {
  if (!organizationId || !mongoose.isValidObjectId(organizationId)) {
    throw createHttpError(400, "Valid organization context is required.");
  }
}

function validateWarehouseId(warehouseId) {
  if (!mongoose.isValidObjectId(warehouseId)) {
    throw createHttpError(400, "Invalid warehouse ID.");
  }
}

async function getWarehouseOrFail(organizationId, warehouseId) {
  validateWarehouseId(warehouseId);

  const warehouse = await Warehouse.findOne({
    _id: warehouseId,
    organizationId,
  });

  if (!warehouse) {
    throw createHttpError(404, "Warehouse not found.");
  }

  return warehouse;
}

export async function createWarehouse(req, data) {
  const organizationId = req.organizationId;
  validateOrganizationId(organizationId);

  const session = await mongoose.startSession();

  try {
    let createdWarehouse;

    await session.withTransaction(async () => {
      const existingCount = await Warehouse.countDocuments({
        organizationId,
        status: { $ne: "archived" },
      }).session(session);

      const isDefault = data.isDefault === true || existingCount === 0;

      if (isDefault) {
        await Warehouse.updateMany(
          { organizationId, isDefault: true },
          { $set: { isDefault: false } },
          { session }
        );
      }

      const [warehouse] = await Warehouse.create(
        [
          {
            ...data,
            code: normalizeCode(data.code),
            organizationId,
            createdBy: req.user._id,
            updatedBy: req.user._id,
            isDefault,
          },
        ],
        { session }
      );

      createdWarehouse = warehouse;
    });

    return createdWarehouse;
  } catch (error) {
    handleDuplicateError(error);
  } finally {
    await session.endSession();
  }
}

export async function listWarehouses(req) {
  const query = req.validated?.query ?? req.query;

  const organizationId = req.organizationId;
  validateOrganizationId(organizationId);

  const { page, limit, skip } = getPagination(query);

  const filter = { organizationId };

  if (query.status) {
    if (!["active", "inactive", "archived", "all"].includes(query.status)) {
      throw createHttpError(400, "Invalid warehouse status filter.");
    }

    if (query.status !== "all") {
      filter.status = query.status;
    }
  } else {
    filter.status = { $ne: "archived" };
  }

  if (query.search) {
    const escapedSearch = query.search.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    filter.$or = [
      { name: { $regex: escapedSearch, $options: "i" } },
      { code: { $regex: escapedSearch, $options: "i" } },
      { "address.city": { $regex: escapedSearch, $options: "i" } },
    ];
  }

  const [warehouses, total] = await Promise.all([
    Warehouse.find(filter)
      .sort({ isDefault: -1, createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Warehouse.countDocuments(filter),
  ]);

  return {
    warehouses,
    pagination: buildPaginationResult({ page, limit, total }),
  };
}

export async function getWarehouseById(req, warehouseId) {
  const organizationId = req.organizationId;
  validateOrganizationId(organizationId);

  const warehouse = await getWarehouseOrFail(
    organizationId,
    warehouseId
  );

  return warehouse;
}

export async function updateWarehouse(req, warehouseId, data) {
  const organizationId = req.organizationId;
  validateOrganizationId(organizationId);

  validateWarehouseId(warehouseId);

  const session = await mongoose.startSession();

  try {
    let updatedWarehouse;

    await session.withTransaction(async () => {
      const warehouse = await Warehouse.findOne({
        _id: warehouseId,
        organizationId,
      }).session(session);

      if (!warehouse) {
        throw createHttpError(404, "Warehouse not found.");
      }

      if (warehouse.status === "archived") {
        throw createHttpError(
          409,
          "Archived warehouses cannot be updated."
        );
      }

      if (data.status === "inactive" && warehouse.isDefault) {
        const replacement = await Warehouse.findOne({
          organizationId,
          _id: { $ne: warehouse._id },
          status: "active",
        }).session(session);

        if (!replacement) {
          throw createHttpError(
            409,
            "Create or activate another warehouse before deactivating the default warehouse."
          );
        }

        replacement.isDefault = true;
        replacement.updatedBy = req.user._id;
        await replacement.save({ session });

        warehouse.isDefault = false;
      }

      if (data.isDefault === true) {
        if (warehouse.status !== "active" || data.status === "inactive") {
          throw createHttpError(
            400,
            "Only an active warehouse can be the default warehouse."
          );
        }

        await Warehouse.updateMany(
          {
            organizationId,
            _id: { $ne: warehouse._id },
            isDefault: true,
          },
          { $set: { isDefault: false } },
          { session }
        );

        warehouse.isDefault = true;
      } else if (data.isDefault === false && warehouse.isDefault) {
        throw createHttpError(
          409,
          "The default warehouse cannot be unset without selecting another default warehouse."
        );
      }

      const { isDefault, ...otherFields } = data;

      Object.assign(warehouse, otherFields);

      if (data.code) {
        warehouse.code = normalizeCode(data.code);
      }

      warehouse.updatedBy = req.user._id;

      await warehouse.save({ session });

      updatedWarehouse = warehouse;
    });

    return updatedWarehouse;
  } catch (error) {
    handleDuplicateError(error);
  } finally {
    await session.endSession();
  }
}

export async function archiveWarehouse(req, warehouseId) {
  const organizationId = req.organizationId;
  validateOrganizationId(organizationId);

  validateWarehouseId(warehouseId);

  const session = await mongoose.startSession();

  try {
    let archivedWarehouse;

    await session.withTransaction(async () => {
      const warehouse = await Warehouse.findOne({
        _id: warehouseId,
        organizationId,
      }).session(session);

      if (!warehouse) {
        throw createHttpError(404, "Warehouse not found.");
      }

      if (warehouse.status === "archived") {
        throw createHttpError(409, "Warehouse is already archived.");
      }

      const inventoryExists = await Inventory.exists({
        organizationId,
        warehouseId: warehouse._id,
        $or: [
          { quantityOnHand: { $gt: 0 } },
          { quantityReserved: { $gt: 0 } },
        ],
      }).session(session);

      if (inventoryExists) {
        throw createHttpError(
          409,
          "This warehouse contains stock. Transfer or remove its inventory before archiving."
        );
      }

      if (warehouse.isDefault) {
        const replacement = await Warehouse.findOne({
          organizationId,
          _id: { $ne: warehouse._id },
          status: "active",
        })
          .sort({ createdAt: 1 })
          .session(session);

        if (!replacement) {
          throw createHttpError(
            409,
            "Create another active warehouse before archiving the default warehouse."
          );
        }

        replacement.isDefault = true;
        replacement.updatedBy = req.user._id;
        await replacement.save({ session });
      }

      warehouse.status = "archived";
      warehouse.isDefault = false;
      warehouse.updatedBy = req.user._id;

      await warehouse.save({ session });

      archivedWarehouse = warehouse;
    });

    return archivedWarehouse;
  } finally {
    await session.endSession();
  }
}
