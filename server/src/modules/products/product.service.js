
import mongoose from "mongoose";
import Product from "./product.model.js";
import Category from "../categories/category.model.js";
import {
  throwNotFound,
  throwBadRequest,
  getPagination,
  getPaginationMeta,
  handleDuplicateKey,
} from "../../utils/service-helpers.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getOrganizationId(req) {
  if (!req.organizationId) {
    throwBadRequest("Organization context is required");
  }

  return req.organizationId;
}

function getUserId(req) {
  if (!req.user?._id) {
    throwBadRequest("Authenticated user is required");
  }

  return req.user._id;
}

async function validateCategory(categoryId, organizationId) {
  if (!categoryId) return null;

  if (!mongoose.isValidObjectId(categoryId)) {
    throwBadRequest("Invalid category ID");
  }

  const category = await Category.findOne({
    _id: categoryId,
    organizationId,
    status: "active",
  });

  if (!category) {
    throwBadRequest(
      "Category does not exist, is archived, or belongs to another organization"
    );
  }

  return category;
}

export async function createProduct(data, req) {
  const organizationId = getOrganizationId(req);
  const userId = getUserId(req);

  try {
    await validateCategory(data.categoryId, organizationId);

    const product = await Product.create({
      ...data,
      organizationId,
      createdBy: userId,
      updatedBy: userId,
    });

    return product;
  } catch (error) {
    handleDuplicateKey(error, "Product");
  }
}

export async function listProducts(query, req) {
  const organizationId = getOrganizationId(req);

  const { page, limit, skip } = getPagination(
    query.page,
    query.limit
  );

  const filter = { organizationId };

  if (query.status) {
    filter.status = query.status;
  }

  if (query.categoryId) {
    filter.categoryId = query.categoryId;
  }

  if (query.search) {
    const search = escapeRegex(query.search);

    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { sku: { $regex: search, $options: "i" } },
      { barcode: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
    ];
  }

  const sortDirection = query.sortOrder === "asc" ? 1 : -1;
  const sort = { [query.sortBy || "createdAt"]: sortDirection, _id: 1 };

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate("categoryId", "name slug")
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),

    Product.countDocuments(filter),
  ]);

  return {
    products,
    pagination: getPaginationMeta(total, page, limit),
  };
}

export async function getProductById(productId, req) {
  const organizationId = getOrganizationId(req);

  const product = await Product.findOne({
    _id: productId,
    organizationId,
  })
    .populate("categoryId", "name slug")
    .lean();

  if (!product) {
    throwNotFound("Product not found");
  }

  return product;
}

export async function updateProduct(productId, data, req) {
  const organizationId = getOrganizationId(req);
  const userId = getUserId(req);

  try {
    if (Object.hasOwn(data, "categoryId")) {
      await validateCategory(data.categoryId, organizationId);
    }

    const product = await Product.findOneAndUpdate(
      {
        _id: productId,
        organizationId,
      },
      {
        $set: {
          ...data,
          updatedBy: userId,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    ).populate("categoryId", "name slug");

    if (!product) {
      throwNotFound("Product not found");
    }

    return product;
  } catch (error) {
    handleDuplicateKey(error, "Product");
  }
}

export async function archiveProduct(productId, req) {
  const organizationId = getOrganizationId(req);
  const userId = getUserId(req);

  const product = await Product.findOneAndUpdate(
    {
      _id: productId,
      organizationId,
      status: "active",
    },
    {
      $set: {
        status: "archived",
        updatedBy: userId,
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!product) {
    throwNotFound("Active product not found");
  }

  return product;
}
