
import { describe, it, expect } from "vitest";
import request from "supertest";
import mongoose from "mongoose";

import app from "../src/app.js";

import User from "../src/modules/users/user.model.js";
import Organization from "../src/modules/organizations/organization.model.js";
import Membership from "../src/modules/memberships/membership.model.js";
import Session from "../src/modules/auth/session.model.js";

import Customer from "../src/modules/customers/customer.model.js";
import Warehouse from "../src/modules/warehouses/warehouse.model.js";
import Product from "../src/modules/products/product.model.js";
import SalesOrder from "../src/modules/sales-orders/salesOrder.model.js";
import SalesOrderItem from "../src/modules/sales-orders/salesOrderItem.model.js";
import Inventory from "../src/modules/inventory/inventory.model.js";
import StockMovement from "../src/modules/inventory/stock-movement.model.js";

import { generateAccessToken } from "../src/utils/jwt.js";
import { generateRandomToken, hashToken } from "../src/utils/token.js";

async function createTestAccount({ email, organizationName }) {
  const user = await User.create({
    name: "Sales Test User",
    email,
    passwordHash: "test-password-hash",
    platformRole: "user",
    status: "active",
    isEmailVerified: true,
  });

  const organization = await Organization.create({
    name: organizationName,
    slug: `${organizationName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${new mongoose.Types.ObjectId().toString().slice(-6)}`,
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
    userAgent: "StockFlow sales tests",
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

async function createSalesFixtures(account, stock = 20) {
  const customer = await Customer.create({
    organizationId: account.organization._id,
    name: "Retail Customer",
    email: "customer@example.com",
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

  await Inventory.create({
    organizationId: account.organization._id,
    warehouseId: warehouse._id,
    productId: product._id,
    quantityOnHand: stock,
    quantityReserved: 0,
    reorderLevel: 5,
    createdBy: account.user._id,
    updatedBy: account.user._id,
  });

  return { customer, warehouse, product };
}

async function createSalesOrder(account, fixtures, quantity = 5) {
  return request(app)
    .post("/api/v1/sales-orders")
    .set(account.headers)
    .send({
      customerId: fixtures.customer._id.toString(),
      warehouseId: fixtures.warehouse._id.toString(),
      currency: "PKR",
      notes: "Sales test order",
      items: [
        {
          productId: fixtures.product._id.toString(),
          quantity,
          unitPrice: 200000,
        },
      ],
    });
}

describe("Sales Orders API", () => {
  it("creates a draft sales order and calculates totals", async () => {
    const account = await createTestAccount({
      email: "sales-create@example.com",
      organizationName: "Sales Create Org",
    });

    const fixtures = await createSalesFixtures(account);
    const response = await createSalesOrder(account, fixtures);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.salesOrder.status).toBe("draft");
    expect(response.body.data.salesOrder.subtotal).toBe(1000000);
    expect(response.body.data.salesOrder.totalAmount).toBe(1000000);
    expect(response.body.data.items).toHaveLength(1);
    expect(response.body.data.items[0].quantity).toBe(5);
  });

  it("lists and retrieves sales orders", async () => {
    const account = await createTestAccount({
      email: "sales-list@example.com",
      organizationName: "Sales List Org",
    });

    const fixtures = await createSalesFixtures(account);
    const createResponse = await createSalesOrder(account, fixtures);

    expect(createResponse.status).toBe(201);

    const listResponse = await request(app)
      .get("/api/v1/sales-orders")
      .set(account.headers);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data.salesOrders).toHaveLength(1);
    expect(listResponse.body.data.pagination.total).toBe(1);

    const orderId = createResponse.body.data.salesOrder._id;

    const detailResponse = await request(app)
      .get(`/api/v1/sales-orders/${orderId}`)
      .set(account.headers);

    expect(detailResponse.status).toBe(200);
    expect(detailResponse.body.data.salesOrder._id).toBe(orderId);
    expect(detailResponse.body.data.items).toHaveLength(1);
  });

  it("updates a draft sales order", async () => {
    const account = await createTestAccount({
      email: "sales-update@example.com",
      organizationName: "Sales Update Org",
    });

    const fixtures = await createSalesFixtures(account);
    const createResponse = await createSalesOrder(account, fixtures);

    const orderId = createResponse.body.data.salesOrder._id;

    const updateResponse = await request(app)
      .patch(`/api/v1/sales-orders/${orderId}`)
      .set(account.headers)
      .send({
        notes: "Updated sales notes",
      });

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.data.salesOrder.notes).toBe(
      "Updated sales notes",
    );
  });

  it("reserves stock when confirming an order", async () => {
    const account = await createTestAccount({
      email: "sales-confirm@example.com",
      organizationName: "Sales Confirm Org",
    });

    const fixtures = await createSalesFixtures(account, 20);
    const createResponse = await createSalesOrder(account, fixtures, 5);

    const orderId = createResponse.body.data.salesOrder._id;

    const response = await request(app)
      .post(`/api/v1/sales-orders/${orderId}/confirm`)
      .set(account.headers)
      .send({});

    expect(response.status).toBe(200);
    expect(response.body.data.salesOrder.status).toBe("confirmed");

    const inventory = await Inventory.findOne({
      organizationId: account.organization._id,
      warehouseId: fixtures.warehouse._id,
      productId: fixtures.product._id,
    });

    expect(inventory.quantityOnHand).toBe(20);
    expect(inventory.quantityReserved).toBe(5);

    const movement = await StockMovement.findOne({
      organizationId: account.organization._id,
      referenceId: orderId,
      type: "reservation",
    });

    expect(movement).not.toBeNull();
    expect(movement.quantity).toBe(5);
  });

  it("rejects confirmation when available stock is insufficient", async () => {
    const account = await createTestAccount({
      email: "sales-insufficient@example.com",
      organizationName: "Sales Insufficient Org",
    });

    const fixtures = await createSalesFixtures(account, 3);
    const createResponse = await createSalesOrder(account, fixtures, 5);

    const orderId = createResponse.body.data.salesOrder._id;

    const response = await request(app)
      .post(`/api/v1/sales-orders/${orderId}/confirm`)
      .set(account.headers)
      .send({});

    expect(response.status).toBe(409);

    const order = await SalesOrder.findById(orderId);
    expect(order.status).toBe("draft");

    const inventory = await Inventory.findOne({
      organizationId: account.organization._id,
      warehouseId: fixtures.warehouse._id,
      productId: fixtures.product._id,
    });

    expect(inventory.quantityOnHand).toBe(3);
    expect(inventory.quantityReserved).toBe(0);

    const movements = await StockMovement.find({
      referenceId: orderId,
      type: "reservation",
    });

    expect(movements).toHaveLength(0);
  });

  it("fulfills a confirmed order and deducts physical stock", async () => {
    const account = await createTestAccount({
      email: "sales-fulfill@example.com",
      organizationName: "Sales Fulfill Org",
    });

    const fixtures = await createSalesFixtures(account, 20);
    const createResponse = await createSalesOrder(account, fixtures, 5);

    const orderId = createResponse.body.data.salesOrder._id;

    const confirmResponse = await request(app)
      .post(`/api/v1/sales-orders/${orderId}/confirm`)
      .set(account.headers)
      .send({});

    expect(confirmResponse.status).toBe(200);

    const fulfillResponse = await request(app)
      .post(`/api/v1/sales-orders/${orderId}/fulfill`)
      .set(account.headers)
      .send({});

    expect(fulfillResponse.status).toBe(200);
    expect(fulfillResponse.body.data.salesOrder.status).toBe("fulfilled");

    const inventory = await Inventory.findOne({
      organizationId: account.organization._id,
      warehouseId: fixtures.warehouse._id,
      productId: fixtures.product._id,
    });

    expect(inventory.quantityOnHand).toBe(15);
    expect(inventory.quantityReserved).toBe(0);

    const movement = await StockMovement.findOne({
      organizationId: account.organization._id,
      referenceId: orderId,
      type: "sale_fulfilled",
    });

    expect(movement).not.toBeNull();
    expect(movement.quantity).toBe(5);
  });

  it("cancels a confirmed order and releases reserved stock", async () => {
    const account = await createTestAccount({
      email: "sales-cancel-confirmed@example.com",
      organizationName: "Sales Cancel Confirmed Org",
    });

    const fixtures = await createSalesFixtures(account, 20);
    const createResponse = await createSalesOrder(account, fixtures, 5);

    const orderId = createResponse.body.data.salesOrder._id;

    const confirmResponse = await request(app)
      .post(`/api/v1/sales-orders/${orderId}/confirm`)
      .set(account.headers)
      .send({});

    expect(confirmResponse.status).toBe(200);

    const cancelResponse = await request(app)
      .post(`/api/v1/sales-orders/${orderId}/cancel`)
      .set(account.headers)
      .send({
        cancellationReason: "Customer cancelled the order",
      });

    expect(cancelResponse.status).toBe(200);
    expect(cancelResponse.body.data.salesOrder.status).toBe("cancelled");

    const inventory = await Inventory.findOne({
      organizationId: account.organization._id,
      warehouseId: fixtures.warehouse._id,
      productId: fixtures.product._id,
    });

    expect(inventory.quantityOnHand).toBe(20);
    expect(inventory.quantityReserved).toBe(0);

    const releaseMovement = await StockMovement.findOne({
      organizationId: account.organization._id,
      referenceId: orderId,
      type: "reservation_release",
    });

    expect(releaseMovement).not.toBeNull();
    expect(releaseMovement.quantity).toBe(5);
  });

  it("cancels a draft order without changing inventory", async () => {
    const account = await createTestAccount({
      email: "sales-cancel-draft@example.com",
      organizationName: "Sales Cancel Draft Org",
    });

    const fixtures = await createSalesFixtures(account, 20);
    const createResponse = await createSalesOrder(account, fixtures, 5);

    const orderId = createResponse.body.data.salesOrder._id;

    const response = await request(app)
      .post(`/api/v1/sales-orders/${orderId}/cancel`)
      .set(account.headers)
      .send({
        cancellationReason: "Customer changed their mind",
      });

    expect(response.status).toBe(200);
    expect(response.body.data.salesOrder.status).toBe("cancelled");

    const inventory = await Inventory.findOne({
      organizationId: account.organization._id,
      warehouseId: fixtures.warehouse._id,
      productId: fixtures.product._id,
    });

    expect(inventory.quantityOnHand).toBe(20);
    expect(inventory.quantityReserved).toBe(0);
  });

  it("prevents another organization from viewing a sales order", async () => {
    const first = await createTestAccount({
      email: "sales-first@example.com",
      organizationName: "Sales First Org",
    });

    const second = await createTestAccount({
      email: "sales-second@example.com",
      organizationName: "Sales Second Org",
    });

    const fixtures = await createSalesFixtures(first);
    const createResponse = await createSalesOrder(first, fixtures);

    expect(createResponse.status).toBe(201);

    const orderId = createResponse.body.data.salesOrder._id;

    const response = await request(app)
      .get(`/api/v1/sales-orders/${orderId}`)
      .set(second.headers);

    expect(response.status).toBe(404);
  });

  it("rejects client-supplied organizationId", async () => {
    const account = await createTestAccount({
      email: "sales-validation@example.com",
      organizationName: "Sales Validation Org",
    });

    const fixtures = await createSalesFixtures(account);

    const response = await request(app)
      .post("/api/v1/sales-orders")
      .set(account.headers)
      .send({
        customerId: fixtures.customer._id.toString(),
        warehouseId: fixtures.warehouse._id.toString(),
        organizationId: new mongoose.Types.ObjectId().toString(),
        items: [
          {
            productId: fixtures.product._id.toString(),
            quantity: 2,
            unitPrice: 200000,
          },
        ],
      });

    expect(response.status).toBe(400);

    expect(
      await SalesOrder.countDocuments({
        organizationId: account.organization._id,
      }),
    ).toBe(0);
  });

  it("rejects duplicate products in one sales order", async () => {
    const account = await createTestAccount({
      email: "sales-duplicate@example.com",
      organizationName: "Sales Duplicate Org",
    });

    const fixtures = await createSalesFixtures(account);

    const response = await request(app)
      .post("/api/v1/sales-orders")
      .set(account.headers)
      .send({
        customerId: fixtures.customer._id.toString(),
        warehouseId: fixtures.warehouse._id.toString(),
        items: [
          {
            productId: fixtures.product._id.toString(),
            quantity: 2,
            unitPrice: 200000,
          },
          {
            productId: fixtures.product._id.toString(),
            quantity: 3,
            unitPrice: 200000,
          },
        ],
      });

    expect(response.status).toBe(400);

    expect(
      await SalesOrder.countDocuments({
        organizationId: account.organization._id,
      }),
    ).toBe(0);
  });

  it("does not allow fulfilling an order before confirmation", async () => {
    const account = await createTestAccount({
      email: "sales-invalid-fulfill@example.com",
      organizationName: "Sales Invalid Fulfill Org",
    });

    const fixtures = await createSalesFixtures(account);
    const createResponse = await createSalesOrder(account, fixtures);

    const orderId = createResponse.body.data.salesOrder._id;

    const response = await request(app)
      .post(`/api/v1/sales-orders/${orderId}/fulfill`)
      .set(account.headers)
      .send({});

    expect(response.status).toBe(409);

    const order = await SalesOrder.findById(orderId);
    expect(order.status).toBe("draft");
  });
});
