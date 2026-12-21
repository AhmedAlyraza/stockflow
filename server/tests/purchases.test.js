
import { describe, it, expect } from "vitest";
import request from "supertest";
import mongoose from "mongoose";

import app from "../src/app.js";

import User from "../src/modules/users/user.model.js";
import Organization from "../src/modules/organizations/organization.model.js";
import Membership from "../src/modules/memberships/membership.model.js";
import Session from "../src/modules/auth/session.model.js";

import Supplier from "../src/modules/suppliers/supplier.model.js";
import Warehouse from "../src/modules/warehouses/warehouse.model.js";
import Product from "../src/modules/products/product.model.js";
import PurchaseOrder from "../src/modules/purchases/purchaseOrder.model.js";
import PurchaseOrderItem from "../src/modules/purchases/purchaseOrderItem.model.js";
import Inventory from "../src/modules/inventory/inventory.model.js";
import StockMovement from "../src/modules/inventory/stock-movement.model.js";

import { generateAccessToken } from "../src/utils/jwt.js";
import { generateRandomToken, hashToken } from "../src/utils/token.js";

async function createTestAccount({
  email,
  organizationName,
}) {
  const user = await User.create({
    name: "Purchase Test User",
    email,
    passwordHash: "test-password-hash",
    platformRole: "user",
    status: "active",
    isEmailVerified: true,
  });

  const organization = await Organization.create({
    name: organizationName,
    slug: `${organizationName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}-${new mongoose.Types.ObjectId()
      .toString()
      .slice(-6)}`,
    createdBy: user._id,
    status: "active",
  });

  await Membership.create({
    userId: user._id,
    organizationId: organization._id,
    role: "owner",
    status: "active",
    joinedAt: new Date(),
  });

  const refreshToken = generateRandomToken(64);

  const session = await Session.create({
    userId: user._id,
    refreshTokenHash: hashToken(refreshToken),
    deviceInfo: "Vitest",
    userAgent: "StockFlow purchase tests",
    ipAddress: "127.0.0.1",
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    lastUsedAt: new Date(),
  });

  const accessToken = generateAccessToken({
    userId: user._id,
    sessionId: session._id,
  });

  return {
    user,
    organization,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "X-Organization-Id": organization._id.toString(),
    },
  };
}

async function createPurchaseFixtures(account) {
  const supplier = await Supplier.create({
    organizationId: account.organization._id,
    name: "ABC Electronics",
    email: "sales@abc.com",
    status: "active",
    createdBy: account.user._id,
  });

  const warehouse = await Warehouse.create({
    organizationId: account.organization._id,
    name: "Main Warehouse",
    code: "MAIN",
    status: "active",
    createdBy: account.user._id,
    updatedBy: account.user._id,
  });

  const product = await Product.create({
    organizationId: account.organization._id,
    name: "Wireless Keyboard",
    sku: "KEY-001",
    unit: "piece",
    productType: "physical",
    costPrice: 150000,
    sellingPrice: 200000,
    status: "active",
    createdBy: account.user._id,
    updatedBy: account.user._id,
  });

  return {
    supplier,
    warehouse,
    product,
  };
}

async function createPurchaseOrder(account, fixtures) {
  return request(app)
    .post("/api/v1/purchases")
    .set(account.headers)
    .send({
      supplierId: fixtures.supplier._id.toString(),
      warehouseId: fixtures.warehouse._id.toString(),
      currency: "PKR",
      notes: "Test purchase order",
      items: [
        {
          productId: fixtures.product._id.toString(),
          quantity: 10,
          unitCost: 150000,
        },
      ],
    });
}

describe("Purchase Management API", () => {
  it("creates a purchase order and calculates totals", async () => {
    const account = await createTestAccount({
      email: "purchase-create@example.com",
      organizationName: "Purchase Create Org",
    });

    const fixtures = await createPurchaseFixtures(account);

    const response = await createPurchaseOrder(account, fixtures);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.purchaseOrder.status).toBe("draft");
    expect(response.body.data.purchaseOrder.subtotal).toBe(1500000);
    expect(response.body.data.purchaseOrder.totalAmount).toBe(1500000);
    expect(response.body.data.items).toHaveLength(1);
    expect(response.body.data.items[0].quantity).toBe(10);
    expect(response.body.data.items[0].receivedQuantity).toBe(0);
  });

  it("lists and retrieves purchase orders", async () => {
    const account = await createTestAccount({
      email: "purchase-list@example.com",
      organizationName: "Purchase List Org",
    });

    const fixtures = await createPurchaseFixtures(account);

    const createResponse = await createPurchaseOrder(account, fixtures);

    expect(createResponse.status).toBe(201);

    const listResponse = await request(app)
      .get("/api/v1/purchases")
      .set(account.headers);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data.purchaseOrders).toHaveLength(1);
    expect(listResponse.body.data.pagination.total).toBe(1);

    const purchaseId =
      createResponse.body.data.purchaseOrder._id;

    const detailResponse = await request(app)
      .get(`/api/v1/purchases/${purchaseId}`)
      .set(account.headers);

    expect(detailResponse.status).toBe(200);
    expect(detailResponse.body.data.purchaseOrder._id).toBe(
      purchaseId,
    );
    expect(detailResponse.body.data.items).toHaveLength(1);
  });

  it("updates a draft purchase order", async () => {
    const account = await createTestAccount({
      email: "purchase-update@example.com",
      organizationName: "Purchase Update Org",
    });

    const fixtures = await createPurchaseFixtures(account);

    const createResponse = await createPurchaseOrder(account, fixtures);

    const purchaseId =
      createResponse.body.data.purchaseOrder._id;

    const updateResponse = await request(app)
      .patch(`/api/v1/purchases/${purchaseId}`)
      .set(account.headers)
      .send({
        notes: "Updated purchase notes",
      });

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.data.purchaseOrder.notes).toBe(
      "Updated purchase notes",
    );
  });

  it("marks a draft purchase order as ordered", async () => {
    const account = await createTestAccount({
      email: "purchase-order-status@example.com",
      organizationName: "Purchase Order Status Org",
    });

    const fixtures = await createPurchaseFixtures(account);

    const createResponse = await createPurchaseOrder(account, fixtures);

    const purchaseId =
      createResponse.body.data.purchaseOrder._id;

    const response = await request(app)
      .post(`/api/v1/purchases/${purchaseId}/order`)
      .set(account.headers)
      .send({});

    expect(response.status).toBe(200);
    expect(response.body.data.purchaseOrder.status).toBe("ordered");
  });

  it("receives stock partially and then fully", async () => {
    const account = await createTestAccount({
      email: "purchase-receive@example.com",
      organizationName: "Purchase Receive Org",
    });

    const fixtures = await createPurchaseFixtures(account);

    const createResponse = await createPurchaseOrder(account, fixtures);

    expect(createResponse.status).toBe(201);

    const purchaseId =
      createResponse.body.data.purchaseOrder._id;

    const itemId =
      createResponse.body.data.items[0]._id;

    const orderResponse = await request(app)
      .post(`/api/v1/purchases/${purchaseId}/order`)
      .set(account.headers)
      .send({});

    expect(orderResponse.status).toBe(200);

    const partialResponse = await request(app)
      .post(`/api/v1/purchases/${purchaseId}/receive`)
      .set(account.headers)
      .send({
        items: [
          {
            purchaseOrderItemId: itemId,
            quantity: 4,
            notes: "First delivery",
          },
        ],
      });

    expect(partialResponse.status).toBe(200);
    expect(
      partialResponse.body.data.purchaseOrder.status,
    ).toBe("partially_received");

    let inventory = await Inventory.findOne({
      organizationId: account.organization._id,
      warehouseId: fixtures.warehouse._id,
      productId: fixtures.product._id,
    });

    expect(inventory.quantityOnHand).toBe(4);

    const fullResponse = await request(app)
      .post(`/api/v1/purchases/${purchaseId}/receive`)
      .set(account.headers)
      .send({
        items: [
          {
            purchaseOrderItemId: itemId,
            quantity: 6,
            notes: "Final delivery",
          },
        ],
      });

    expect(fullResponse.status).toBe(200);
    expect(fullResponse.body.data.purchaseOrder.status).toBe(
      "received",
    );

    inventory = await Inventory.findOne({
      organizationId: account.organization._id,
      warehouseId: fixtures.warehouse._id,
      productId: fixtures.product._id,
    });

    expect(inventory.quantityOnHand).toBe(10);

    const purchaseItem = await PurchaseOrderItem.findById(itemId);

    expect(purchaseItem.receivedQuantity).toBe(10);

    const movements = await StockMovement.find({
      organizationId: account.organization._id,
      referenceId: purchaseId,
      type: "purchase_received",
    });

    expect(movements).toHaveLength(2);
  });

  it("rejects receiving more than the remaining quantity", async () => {
    const account = await createTestAccount({
      email: "purchase-overreceive@example.com",
      organizationName: "Purchase Overreceive Org",
    });

    const fixtures = await createPurchaseFixtures(account);

    const createResponse = await createPurchaseOrder(account, fixtures);

    const purchaseId =
      createResponse.body.data.purchaseOrder._id;

    const itemId = createResponse.body.data.items[0]._id;

    await request(app)
      .post(`/api/v1/purchases/${purchaseId}/order`)
      .set(account.headers)
      .send({});

    const response = await request(app)
      .post(`/api/v1/purchases/${purchaseId}/receive`)
      .set(account.headers)
      .send({
        items: [
          {
            purchaseOrderItemId: itemId,
            quantity: 11,
          },
        ],
      });

    expect(response.status).toBe(409);

    const inventory = await Inventory.findOne({
      organizationId: account.organization._id,
      warehouseId: fixtures.warehouse._id,
      productId: fixtures.product._id,
    });

    expect(inventory).toBeNull();
  });

  it("cancels a purchase order", async () => {
    const account = await createTestAccount({
      email: "purchase-cancel@example.com",
      organizationName: "Purchase Cancel Org",
    });

    const fixtures = await createPurchaseFixtures(account);

    const createResponse = await createPurchaseOrder(account, fixtures);

    const purchaseId =
      createResponse.body.data.purchaseOrder._id;

    const response = await request(app)
      .post(`/api/v1/purchases/${purchaseId}/cancel`)
      .set(account.headers)
      .send({
        cancellationReason: "Supplier changed the delivery date",
      });

    expect(response.status).toBe(200);
    expect(response.body.data.purchaseOrder.status).toBe(
      "cancelled",
    );

    expect(
      response.body.data.purchaseOrder.cancellationReason,
    ).toBe("Supplier changed the delivery date");
  });

  it("prevents another organization from viewing a purchase order", async () => {
    const first = await createTestAccount({
      email: "purchase-first@example.com",
      organizationName: "Purchase First Org",
    });

    const second = await createTestAccount({
      email: "purchase-second@example.com",
      organizationName: "Purchase Second Org",
    });

    const fixtures = await createPurchaseFixtures(first);

    const createResponse = await createPurchaseOrder(first, fixtures);

    expect(createResponse.status).toBe(201);

    const purchaseId =
      createResponse.body.data.purchaseOrder._id;

    const response = await request(app)
      .get(`/api/v1/purchases/${purchaseId}`)
      .set(second.headers);

    expect(response.status).toBe(404);
  });

  it("rejects client-supplied organizationId", async () => {
    const account = await createTestAccount({
      email: "purchase-validation@example.com",
      organizationName: "Purchase Validation Org",
    });

    const fixtures = await createPurchaseFixtures(account);

    const response = await request(app)
      .post("/api/v1/purchases")
      .set(account.headers)
      .send({
        supplierId: fixtures.supplier._id.toString(),
        warehouseId: fixtures.warehouse._id.toString(),
        organizationId: new mongoose.Types.ObjectId().toString(),
        items: [
          {
            productId: fixtures.product._id.toString(),
            quantity: 5,
            unitCost: 10000,
          },
        ],
      });

    expect(response.status).toBe(400);
  });

  it("does not create duplicate purchase items for the same product", async () => {
    const account = await createTestAccount({
      email: "purchase-duplicate@example.com",
      organizationName: "Purchase Duplicate Org",
    });

    const fixtures = await createPurchaseFixtures(account);

    const response = await request(app)
      .post("/api/v1/purchases")
      .set(account.headers)
      .send({
        supplierId: fixtures.supplier._id.toString(),
        warehouseId: fixtures.warehouse._id.toString(),
        items: [
          {
            productId: fixtures.product._id.toString(),
            quantity: 2,
            unitCost: 10000,
          },
          {
            productId: fixtures.product._id.toString(),
            quantity: 3,
            unitCost: 10000,
          },
        ],
      });

    expect(response.status).toBe(400);

    expect(
      await PurchaseOrder.countDocuments({
        organizationId: account.organization._id,
      }),
    ).toBe(0);
  });
});
