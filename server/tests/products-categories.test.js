
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";

import Product from "../src/modules/products/product.model.js";
import Category from "../src/modules/categories/category.model.js";

import {
  createProduct,
  listProducts,
  getProductById,
  updateProduct,
  archiveProduct,
} from "../src/modules/products/product.service.js";

import {
  createCategory,
  listCategories,
  getCategoryById,
  updateCategory,
  archiveCategory,
} from "../src/modules/categories/category.service.js";

import {
  createProductSchema,
  updateProductSchema,
} from "../src/modules/products/product.validator.js";

import {
  createCategorySchema,
  updateCategorySchema,
} from "../src/modules/categories/category.validator.js";

const organizationA = new mongoose.Types.ObjectId();
const organizationB = new mongoose.Types.ObjectId();
const userA = new mongoose.Types.ObjectId();
const userB = new mongoose.Types.ObjectId();

function createRequest(organizationId = organizationA, userId = userA) {
  return {
    organizationId,
    user: { _id: userId },
  };
}

const productData = {
  name: "Gaming Laptop",
  description: "High-performance laptop",
  sku: "LAPTOP-001",
  unit: "piece",
  productType: "physical",
  costPrice: 15000000,
  sellingPrice: 18500000,
  lowStockThreshold: 5,
};

const categoryData = {
  name: "Electronics",
  description: "Electronic products",
};

beforeAll(async () => {
  await Product.createIndexes();
  await Category.createIndexes();
});

beforeEach(async () => {
  await Product.deleteMany({});
  await Category.deleteMany({});
});

describe("Product Service", () => {
  it("creates a product successfully", async () => {
    const product = await createProduct(
      productData,
      createRequest()
    );

    expect(product.name).toBe("Gaming Laptop");
    expect(product.sku).toBe("LAPTOP-001");
    expect(String(product.organizationId)).toBe(String(organizationA));
    expect(String(product.createdBy)).toBe(String(userA));
  });

  it("normalizes SKU to uppercase", async () => {
    const product = await createProduct(
      { ...productData, sku: "laptop-002" },
      createRequest()
    );

    expect(product.sku).toBe("LAPTOP-002");
  });

  it("rejects duplicate SKU within the same organization", async () => {
    await createProduct(productData, createRequest());

    await expect(
      createProduct(productData, createRequest())
    ).rejects.toMatchObject({
      statusCode: 409,
    });
  });

  it("allows the same SKU in different organizations", async () => {
    await createProduct(productData, createRequest(organizationA));

    const secondProduct = await createProduct(
      productData,
      createRequest(organizationB, userB)
    );

    expect(secondProduct.sku).toBe("LAPTOP-001");
    expect(String(secondProduct.organizationId)).toBe(
      String(organizationB)
    );
  });

  it("rejects duplicate barcode within the same organization", async () => {
    await createProduct(
      { ...productData, barcode: "123456789" },
      createRequest()
    );

    await expect(
      createProduct(
        { ...productData, sku: "LAPTOP-002", barcode: "123456789" },
        createRequest()
      )
    ).rejects.toMatchObject({
      statusCode: 409,
    });
  });

  it("allows the same barcode in different organizations", async () => {
    await createProduct(
      { ...productData, barcode: "123456789" },
      createRequest(organizationA)
    );

    const product = await createProduct(
      { ...productData, barcode: "123456789" },
      createRequest(organizationB, userB)
    );

    expect(String(product.organizationId)).toBe(
      String(organizationB)
    );
  });

  it("does not allow a category from another organization", async () => {
    const category = await createCategory(
      categoryData,
      createRequest(organizationB, userB)
    );

    await expect(
      createProduct(
        { ...productData, categoryId: category._id },
        createRequest(organizationA)
      )
    ).rejects.toThrow(
      "Category does not exist"
    );
  });

  it("lists only products belonging to the current organization", async () => {
    await createProduct(
      productData,
      createRequest(organizationA)
    );

    await createProduct(
      { ...productData, sku: "LAPTOP-002", name: "Office Laptop" },
      createRequest(organizationB, userB)
    );

    const result = await listProducts(
      { page: 1, limit: 20 },
      createRequest(organizationA)
    );

    expect(result.products).toHaveLength(1);
    expect(result.products[0].sku).toBe("LAPTOP-001");
    expect(result.pagination.total).toBe(1);
  });

  it("searches products by name and SKU", async () => {
    await createProduct(productData, createRequest());

    await createProduct(
      {
        ...productData,
        name: "Wireless Mouse",
        sku: "MOUSE-001",
      },
      createRequest()
    );

    const byName = await listProducts(
      { page: 1, limit: 20, search: "laptop" },
      createRequest()
    );

    const bySku = await listProducts(
      { page: 1, limit: 20, search: "MOUSE-001" },
      createRequest()
    );

    expect(byName.products).toHaveLength(1);
    expect(byName.products[0].sku).toBe("LAPTOP-001");

    expect(bySku.products).toHaveLength(1);
    expect(bySku.products[0].sku).toBe("MOUSE-001");
  });

  it("supports pagination", async () => {
    for (let i = 1; i <= 5; i++) {
      await createProduct(
        {
          ...productData,
          name: `Product ${i}`,
          sku: `SKU-${i}`,
        },
        createRequest()
      );
    }

    const result = await listProducts(
      { page: 2, limit: 2 },
      createRequest()
    );

    expect(result.products).toHaveLength(2);
    expect(result.pagination.total).toBe(5);
    expect(result.pagination.totalPages).toBe(3);
    expect(result.pagination.hasPreviousPage).toBe(true);
    expect(result.pagination.hasNextPage).toBe(true);
  });

  it("does not retrieve another organization's product", async () => {
    const product = await createProduct(
      productData,
      createRequest(organizationA)
    );

    await expect(
      getProductById(
        product._id,
        createRequest(organizationB, userB)
      )
    ).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it("does not update another organization's product", async () => {
    const product = await createProduct(
      productData,
      createRequest(organizationA)
    );

    await expect(
      updateProduct(
        product._id,
        { name: "Unauthorized Update" },
        createRequest(organizationB, userB)
      )
    ).rejects.toMatchObject({
      statusCode: 404,
    });

    const unchanged = await Product.findById(product._id);

    expect(unchanged.name).toBe("Gaming Laptop");
  });

  it("updates a product successfully", async () => {
    const product = await createProduct(
      productData,
      createRequest()
    );

    const updated = await updateProduct(
      product._id,
      { name: "Updated Gaming Laptop" },
      createRequest()
    );

    expect(updated.name).toBe("Updated Gaming Laptop");
  });

  it("archives a product instead of permanently deleting it", async () => {
    const product = await createProduct(
      productData,
      createRequest()
    );

    const archived = await archiveProduct(
      product._id,
      createRequest()
    );

    expect(archived.status).toBe("archived");

    const stillExists = await Product.findById(product._id);

    expect(stillExists).not.toBeNull();
    expect(stillExists.status).toBe("archived");
  });

  it("rejects product operations without organization context", async () => {
    await expect(
      listProducts(
        { page: 1, limit: 20 },
        { user: { _id: userA } }
      )
    ).rejects.toMatchObject({
      statusCode: 400,
    });
  });
});

describe("Category Service", () => {
  it("creates a category with an automatic slug", async () => {
    const category = await createCategory(
      categoryData,
      createRequest()
    );

    expect(category.name).toBe("Electronics");
    expect(category.slug).toBe("electronics");
  });

  it("rejects duplicate category slugs within the same organization", async () => {
    await createCategory(
      categoryData,
      createRequest()
    );

    await expect(
      createCategory(
        { name: "Electronics" },
        createRequest()
      )
    ).rejects.toMatchObject({
      statusCode: 409,
    });
  });

  it("allows the same category slug in different organizations", async () => {
    await createCategory(
      categoryData,
      createRequest(organizationA)
    );

    const category = await createCategory(
      categoryData,
      createRequest(organizationB, userB)
    );

    expect(category.slug).toBe("electronics");
    expect(String(category.organizationId)).toBe(
      String(organizationB)
    );
  });

  it("rejects a parent category from another organization", async () => {
    const parent = await createCategory(
      categoryData,
      createRequest(organizationB, userB)
    );

    await expect(
      createCategory(
        {
          name: "Laptops",
          parentId: parent._id,
        },
        createRequest(organizationA)
      )
    ).rejects.toThrow(
      "Parent category does not exist"
    );
  });

  it("creates a valid parent-child hierarchy", async () => {
    const parent = await createCategory(
      categoryData,
      createRequest()
    );

    const child = await createCategory(
      {
        name: "Computers",
        parentId: parent._id,
      },
      createRequest()
    );

    expect(String(child.parentId)).toBe(String(parent._id));
  });

  it("rejects a category as its own parent", async () => {
    const category = await createCategory(
      categoryData,
      createRequest()
    );

    await expect(
      updateCategory(
        category._id,
        { parentId: category._id },
        createRequest()
      )
    ).rejects.toThrow("own parent");
  });

  it("prevents circular category hierarchies", async () => {
    const first = await createCategory(
      { name: "First" },
      createRequest()
    );

    const second = await createCategory(
      { name: "Second", parentId: first._id },
      createRequest()
    );

    await expect(
      updateCategory(
        first._id,
        { parentId: second._id },
        createRequest()
      )
    ).rejects.toThrow("circular category hierarchy");
  });

  it("lists only categories from the current organization", async () => {
    await createCategory(
      categoryData,
      createRequest(organizationA)
    );

    await createCategory(
      { name: "Clothing" },
      createRequest(organizationB, userB)
    );

    const result = await listCategories(
      { page: 1, limit: 50 },
      createRequest(organizationA)
    );

    expect(result.categories).toHaveLength(1);
    expect(result.categories[0].name).toBe("Electronics");
  });

  it("does not retrieve another organization's category", async () => {
    const category = await createCategory(
      categoryData,
      createRequest(organizationA)
    );

    await expect(
      getCategoryById(
        category._id,
        createRequest(organizationB, userB)
      )
    ).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it("does not update another organization's category", async () => {
    const category = await createCategory(
      categoryData,
      createRequest(organizationA)
    );

    await expect(
      updateCategory(
        category._id,
        { name: "Unauthorized Update" },
        createRequest(organizationB, userB)
      )
    ).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it("does not archive a category containing active products", async () => {
    const category = await createCategory(
      categoryData,
      createRequest()
    );

    await createProduct(
      {
        ...productData,
        categoryId: category._id,
      },
      createRequest()
    );

    await expect(
      archiveCategory(category._id, createRequest())
    ).rejects.toThrow(
      "Move or archive the active products"
    );
  });

  it("does not archive a category containing active child categories", async () => {
    const parent = await createCategory(
      categoryData,
      createRequest()
    );

    await createCategory(
      {
        name: "Computers",
        parentId: parent._id,
      },
      createRequest()
    );

    await expect(
      archiveCategory(parent._id, createRequest())
    ).rejects.toThrow(
      "active child categories"
    );
  });

  it("archives a category when it has no active products or children", async () => {
    const category = await createCategory(
      categoryData,
      createRequest()
    );

    const archived = await archiveCategory(
      category._id,
      createRequest()
    );

    expect(archived.status).toBe("archived");
  });
});

describe("Product and Category Validation", () => {
  it("accepts valid product data", () => {
    const result = createProductSchema.safeParse(productData);

    expect(result.success).toBe(true);
  });

  it("rejects client-supplied organizationId", () => {
    const result = createProductSchema.safeParse({
      ...productData,
      organizationId: String(organizationA),
    });

    expect(result.success).toBe(false);
  });

  it("rejects client-supplied stock quantities", () => {
    const result = createProductSchema.safeParse({
      ...productData,
      quantity: 100,
    });

    expect(result.success).toBe(false);
  });

  it("rejects negative product prices", () => {
    const result = createProductSchema.safeParse({
      ...productData,
      costPrice: -100,
    });

    expect(result.success).toBe(false);
  });

  it("rejects decimal money values", () => {
    const result = createProductSchema.safeParse({
      ...productData,
      sellingPrice: 100.5,
    });

    expect(result.success).toBe(false);
  });

  it("rejects empty product updates", () => {
    const result = updateProductSchema.safeParse({});

    expect(result.success).toBe(false);
  });

  it("rejects client-supplied category organizationId", () => {
    const result = createCategorySchema.safeParse({
      ...categoryData,
      organizationId: String(organizationA),
    });

    expect(result.success).toBe(false);
  });

  it("rejects empty category updates", () => {
    const result = updateCategorySchema.safeParse({});

    expect(result.success).toBe(false);
  });
});
