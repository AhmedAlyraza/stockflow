import { describe, it, expect, beforeEach } from "vitest";

import Warehouse from "../src/modules/warehouses/warehouse.model.js";
import Inventory from "../src/modules/inventory/inventory.model.js";
import {
  createWarehouse,
  listWarehouses,
  getWarehouseById,
  updateWarehouse,
  archiveWarehouse,
} from "../src/modules/warehouses/warehouse.service.js";

import {
  createTestUser,
  createTestOrganization,
} from "./helpers/auth.helper.js";

describe("Warehouse service", () => {
  let user;
  let organization;
  let req;

  beforeEach(async () => {
    user = await createTestUser();

    organization = await createTestOrganization({
      createdBy: user._id,
    });

    req = {
      user,
      organizationId: organization._id,
      query: {},
    };
  });

  it("creates a warehouse and makes the first warehouse default", async () => {
    const warehouse = await createWarehouse(req, {
      name: "Main Warehouse",
      code: "main-01",
    });

    expect(warehouse.name).toBe("Main Warehouse");
    expect(warehouse.code).toBe("MAIN-01");
    expect(warehouse.isDefault).toBe(true);
  });

  it("does not allow duplicate warehouse codes in one organization", async () => {
    await createWarehouse(req, {
      name: "Main Warehouse",
      code: "MAIN",
    });

    await expect(
      createWarehouse(req, {
        name: "Second Warehouse",
        code: "main",
      })
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it("allows the same warehouse code in another organization", async () => {
    await createWarehouse(req, {
      name: "Main Warehouse",
      code: "MAIN",
    });

    const otherOrganization = await createTestOrganization({
      createdBy: user._id,
    });

    const otherReq = {
      user,
      organizationId: otherOrganization._id,
      query: {},
    };

    const warehouse = await createWarehouse(otherReq, {
      name: "Other Main Warehouse",
      code: "MAIN",
    });

    expect(warehouse.code).toBe("MAIN");
  });

  it("allows only one default warehouse per organization", async () => {
    const first = await createWarehouse(req, {
      name: "First Warehouse",
      code: "WH-1",
    });

    const second = await createWarehouse(req, {
      name: "Second Warehouse",
      code: "WH-2",
      isDefault: true,
    });

    const defaults = await Warehouse.find({
      organizationId: organization._id,
      isDefault: true,
    });

    expect(defaults).toHaveLength(1);
    expect(String(defaults[0]._id)).toBe(String(second._id));

    const refreshedFirst = await Warehouse.findById(first._id);
    expect(refreshedFirst.isDefault).toBe(false);
  });

  it("lists only warehouses belonging to the active organization", async () => {
    await createWarehouse(req, {
      name: "Organization A Warehouse",
      code: "A-1",
    });

    const otherOrganization = await createTestOrganization({
      createdBy: user._id,
    });

    await createWarehouse(
      {
        user,
        organizationId: otherOrganization._id,
        query: {},
      },
      {
        name: "Organization B Warehouse",
        code: "B-1",
      }
    );

    const result = await listWarehouses(req);

    expect(result.warehouses).toHaveLength(1);
    expect(result.warehouses[0].name).toBe("Organization A Warehouse");
  });

  it("does not retrieve a warehouse belonging to another organization", async () => {
    const otherOrganization = await createTestOrganization({
      createdBy: user._id,
    });

    const otherWarehouse = await createWarehouse(
      {
        user,
        organizationId: otherOrganization._id,
        query: {},
      },
      {
        name: "Private Warehouse",
        code: "PRIVATE",
      }
    );

    await expect(
      getWarehouseById(req, otherWarehouse._id)
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it("updates warehouse details", async () => {
    const warehouse = await createWarehouse(req, {
      name: "Old Name",
      code: "OLD",
    });

    const updated = await updateWarehouse(req, warehouse._id, {
      name: "New Name",
    });

    expect(updated.name).toBe("New Name");
  });

  it("prevents archiving a warehouse containing stock", async () => {
    const Product = (await import("../src/modules/products/product.model.js"))
      .default;

    const warehouse = await createWarehouse(req, {
      name: "Stock Warehouse",
      code: "STOCK",
    });

    const product = await Product.create({
      organizationId: organization._id,
      name: "Test Product",
      sku: "TEST-001",
      unit: "piece",
      productType: "physical",
      costPrice: 100,
      sellingPrice: 150,
      createdBy: user._id,
      updatedBy: user._id,
    });

    await Inventory.create({
      organizationId: organization._id,
      warehouseId: warehouse._id,
      productId: product._id,
      quantityOnHand: 10,
      quantityReserved: 0,
      reorderLevel: 2,
      createdBy: user._id,
      updatedBy: user._id,
    });

    await expect(
      archiveWarehouse(req, warehouse._id)
    ).rejects.toMatchObject({ statusCode: 409 });
  });
});
