
import mongoose from "mongoose";
import Category from "./category.model.js";
import Product from "../products/product.model.js";
import {
  throwNotFound,
  throwBadRequest,
  handleDuplicateKey,
} from "../../utils/service-helpers.js";
import {
  getPagination,
  buildPaginationResult,
} from "../../utils/pagination.js";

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

function createSlug(value) {
  const slug = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);

  if (!slug) {
    throwBadRequest("Category name cannot generate a valid slug");
  }

  return slug;
}

async function validateParent(parentId, organizationId, currentCategoryId = null) {
  if (!parentId) return null;

  if (!mongoose.isValidObjectId(parentId)) {
    throwBadRequest("Invalid parent category ID");
  }

  if (
    currentCategoryId &&
    String(parentId) === String(currentCategoryId)
  ) {
    throwBadRequest("A category cannot be its own parent");
  }

  const parent = await Category.findOne({
    _id: parentId,
    organizationId,
    status: "active",
  });

  if (!parent) {
    throwBadRequest(
      "Parent category does not exist, is archived, or belongs to another organization"
    );
  }

  // Walk up the proposed parent's ancestry.
  // The current category must never appear in that chain.
  const visited = new Set();
  let currentParentId = parent._id;

  while (currentParentId) {
    const currentId = String(currentParentId);

    if (visited.has(currentId)) {
      throwBadRequest("Existing category hierarchy contains a circular reference");
    }

    visited.add(currentId);

    if (
      currentCategoryId &&
      currentId === String(currentCategoryId)
    ) {
      throwBadRequest("This change would create a circular category hierarchy");
    }

    const ancestor = await Category.findOne({
      _id: currentParentId,
      organizationId,
    })
      .select("parentId")
      .lean();

    if (!ancestor) break;

    currentParentId = ancestor.parentId;
  }

  return parent;
}

export async function createCategory(data, req) {
  const organizationId = getOrganizationId(req);
  const userId = getUserId(req);

  try {
    await validateParent(data.parentId, organizationId);

    return await Category.create({
      ...data,
      slug: createSlug(data.name),
      organizationId,
      createdBy: userId,
      updatedBy: userId,
    });
  } catch (error) {
    handleDuplicateKey(error, "Category");
  }
}

export async function listCategories(query = {}, req) {
  const organizationId = getOrganizationId(req);

  const { page, limit, skip } = getPagination(query);

  const filter = { organizationId };

  if (query.status !== undefined) {
    if (!["active", "archived"].includes(query.status)) {
      throwBadRequest("Invalid category status");
    }

    filter.status = query.status;
  }

  if (query.parentId !== undefined) {
    if (query.parentId !== "null" && !mongoose.isValidObjectId(query.parentId)) {
      throwBadRequest("Invalid parent category ID");
    }

    filter.parentId = query.parentId === "null" ? null : query.parentId;
  }

  if (query.search) {
    const search = escapeRegex(query.search);

    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { slug: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
    ];
  }

  const [categories, total] = await Promise.all([
    Category.find(filter)
      .populate("parentId", "name slug")
      .sort({ name: 1, _id: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Category.countDocuments(filter),
  ]);

  return {
    categories,
    pagination: buildPaginationResult({ page, limit, total }),
  };
}

export async function getCategoryById(categoryId, req) {
  const organizationId = getOrganizationId(req);

  const category = await Category.findOne({
    _id: categoryId,
    organizationId,
  })
    .populate("parentId", "name slug")
    .lean();

  if (!category) {
    throwNotFound("Category not found");
  }

  return category;
}

export async function updateCategory(categoryId, data, req) {
  const organizationId = getOrganizationId(req);
  const userId = getUserId(req);

  try {
    const existingCategory = await Category.findOne({
      _id: categoryId,
      organizationId,
    });

    if (!existingCategory) {
      throwNotFound("Category not found");
    }

    if (Object.hasOwn(data, "parentId")) {
      await validateParent(
        data.parentId,
        organizationId,
        existingCategory._id
      );
    }

    const updates = {
      ...data,
      updatedBy: userId,
    };

    if (Object.hasOwn(data, "name")) {
      updates.slug = createSlug(data.name);
    }

    const updatedCategory = await Category.findOneAndUpdate(
      {
        _id: categoryId,
        organizationId,
      },
      {
        $set: updates,
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    ).populate("parentId", "name slug");

    return updatedCategory;
  } catch (error) {
    handleDuplicateKey(error, "Category");
  }
}

export async function archiveCategory(categoryId, req) {
  const organizationId = getOrganizationId(req);
  const userId = getUserId(req);

  const category = await Category.findOne({
    _id: categoryId,
    organizationId,
    status: "active",
  });

  if (!category) {
    throwNotFound("Active category not found");
  }

  const [activeProducts, activeChildren] = await Promise.all([
    Product.exists({
      organizationId,
      categoryId: category._id,
      status: "active",
    }),

    Category.exists({
      organizationId,
      parentId: category._id,
      status: "active",
    }),
  ]);

  if (activeProducts) {
    throwBadRequest(
      "Move or archive the active products before archiving this category"
    );
  }

  if (activeChildren) {
    throwBadRequest(
      "Archive or reassign the active child categories before archiving this category"
    );
  }

  category.status = "archived";
  category.updatedBy = userId;

  await category.save();

  return category;
}
