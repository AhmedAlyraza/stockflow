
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

import Return from "../src/modules/returns/return.model.js";
import ReturnItem from "../src/modules/returns/returnItem.model.js";

import { generateAccessToken } from "../src/utils/jwt.js";
import { generateRandomToken, hashToken } from "../src/utils/token.js";

async function createTestAccount({ email, organizationName }) {
  const user = await User.create({
    name: "Returns Test User",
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
    userAgent: "StockFlow returns tests",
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
    name: "Returns Test Customer",
    email: `customer-${new mongoose.Types.ObjectId()}@example.com`,
    status: "active",
    createdBy: account.user._id,
  });

  const warehouse = await Warehouse.create({
    organizationId: account.organization._id,
    name: "Returns Warehouse",
    code: `RET-${new mongoose.Types.ObjectId().toString().slice(-5)}`,
    status: "active",
    createdBy: account.user._id,
    updatedBy: account.user._id,
  });

  const product = await Product.create({
    organizationId: account.organization._id,
    name: "Wireless Keyboard",
    sku: `KEY-${new mongoose.Types.ObjectId().toString().slice(-5)}`,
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
      notes: "Returns integration test order",
      items: [
        {
          productId: fixtures.product._id.toString(),
          quantity,
          unitPrice: 200000,
        },
      ],
    });
}

async function createFulfilledOrder(account, fixtures, quantity = 5) {
  const createResponse = await createSalesOrder(
    account,
    fixtures,
    quantity,
  );

  expect(createResponse.status).toBe(201);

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

  const orderItem = await SalesOrderItem.findOne({
    organizationId: account.organization._id,
    salesOrderId: orderId,
  });

  return {
    orderId,
    orderItem,
    fulfillResponse,
  };
}

function createReturnRequest(
  account,
  orderId,
  orderItemId,
  quantity,
  disposition = "restock",
  extra = {},
) {
  return request(app)
    .post("/api/v1/returns")
    .set(account.headers)
    .send({
      salesOrderId: orderId,
      reason: "Customer return",
      refundMethod: "cash",
      items: [
        {
          salesOrderItemId: orderItemId,
          quantity,
          disposition,
          notes: "Returns integration test",
        },
      ],
      ...extra,
    });
}

async function getInventory(account, fixtures) {
  return Inventory.findOne({
    organizationId: account.organization._id,
    warehouseId: fixtures.warehouse._id,
    productId: fixtures.product._id,
  });
}

describe("Returns and Refunds API", () => {
  it("creates a return and restocks returned items", async () => {
    const account = await createTestAccount({
      email: "returns-create@example.com",
      organizationName: "Returns Create Org",
    });

    const fixtures = await createSalesFixtures(account, 20);
    const { orderId, orderItem } = await createFulfilledOrder(
      account,
      fixtures,
      5,
    );

    const response = await createReturnRequest(
      account,
      orderId,
      orderItem._id.toString(),
      2,
      "restock",
    );

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.returnNumber).toMatch(/^RET-/);
    expect(response.body.data.status).toBe("completed");
    expect(response.body.data.refundAmount).toBe(400000);
    expect(response.body.data.items).toHaveLength(1);
    expect(response.body.data.items[0].quantity).toBe(2);

    const inventory = await getInventory(account, fixtures);

    // 20 initial - 5 fulfilled + 2 returned.
    expect(inventory.quantityOnHand).toBe(17);
    expect(inventory.quantityReserved).toBe(0);

    const movement = await StockMovement.findOne({
      organizationId: account.organization._id,
      referenceId: response.body.data._id,
      referenceType: "return",
      type: "return_received",
    });

    expect(movement).not.toBeNull();
    expect(movement.quantity).toBe(2);

    const returnRecord = await Return.findById(
      response.body.data._id,
    );

    expect(returnRecord.refundMethod).toBe("cash");
    expect(returnRecord.refundedAt).not.toBeNull();
  });

  it("records damaged returned items without increasing inventory", async () => {
    const account = await createTestAccount({
      email: "returns-damaged@example.com",
      organizationName: "Returns Damaged Org",
    });

    const fixtures = await createSalesFixtures(account, 20);
    const { orderId, orderItem } = await createFulfilledOrder(
      account,
      fixtures,
      5,
    );

    const response = await createReturnRequest(
      account,
      orderId,
      orderItem._id.toString(),
      2,
      "damaged",
    );

    expect(response.status).toBe(201);
    expect(response.body.data.items[0].disposition).toBe("damaged");

    const inventory = await getInventory(account, fixtures);

    // Only the original sales fulfillment reduced inventory.
    expect(inventory.quantityOnHand).toBe(15);

    const movementCount = await StockMovement.countDocuments({
      organizationId: account.organization._id,
      referenceId: response.body.data._id,
      referenceType: "return",
      type: "return_received",
    });

    expect(movementCount).toBe(0);
  });

  it("supports multiple partial returns for the same sales order item", async () => {
    const account = await createTestAccount({
      email: "returns-partial@example.com",
      organizationName: "Returns Partial Org",
    });

    const fixtures = await createSalesFixtures(account, 20);
    const { orderId, orderItem } = await createFulfilledOrder(
      account,
      fixtures,
      5,
    );

    const firstResponse = await createReturnRequest(
      account,
      orderId,
      orderItem._id.toString(),
      2,
      "restock",
    );

    expect(firstResponse.status).toBe(201);

    const secondResponse = await createReturnRequest(
      account,
      orderId,
      orderItem._id.toString(),
      3,
      "restock",
    );

    expect(secondResponse.status).toBe(201);

    const returnedItems = await ReturnItem.find({
      organizationId: account.organization._id,
      salesOrderItemId: orderItem._id,
    });

    expect(returnedItems).toHaveLength(2);

    const totalReturned = returnedItems.reduce(
      (sum, item) => sum + item.quantity,
      0,
    );

    expect(totalReturned).toBe(5);

    const inventory = await getInventory(account, fixtures);

    // 20 - 5 fulfilled + 2 + 3 returned.
    expect(inventory.quantityOnHand).toBe(20);
  });

  it("rejects a return exceeding the remaining fulfilled quantity", async () => {
    const account = await createTestAccount({
      email: "returns-over@example.com",
      organizationName: "Returns Over Org",
    });

    const fixtures = await createSalesFixtures(account, 20);
    const { orderId, orderItem } = await createFulfilledOrder(
      account,
      fixtures,
      5,
    );

    const firstResponse = await createReturnRequest(
      account,
      orderId,
      orderItem._id.toString(),
      4,
      "restock",
    );

    expect(firstResponse.status).toBe(201);

    const secondResponse = await createReturnRequest(
      account,
      orderId,
      orderItem._id.toString(),
      2,
      "restock",
    );

    expect(secondResponse.status).toBe(409);

    const returnedCount = await ReturnItem.aggregate([
      {
        $match: {
          organizationId: account.organization._id,
          salesOrderItemId: orderItem._id,
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$quantity" },
        },
      },
    ]);

    expect(returnedCount[0].total).toBe(4);

    const inventory = await getInventory(account, fixtures);

    // 20 - 5 fulfilled + 4 returned.
    expect(inventory.quantityOnHand).toBe(19);
  });

  it("rejects returns against a sales order that has not been fulfilled", async () => {
    const account = await createTestAccount({
      email: "returns-unfulfilled@example.com",
      organizationName: "Returns Unfulfilled Org",
    });

    const fixtures = await createSalesFixtures(account, 20);
    const createResponse = await createSalesOrder(
      account,
      fixtures,
      5,
    );

    expect(createResponse.status).toBe(201);

    const orderId = createResponse.body.data.salesOrder._id;

    const orderItem = await SalesOrderItem.findOne({
      organizationId: account.organization._id,
      salesOrderId: orderId,
    });

    const response = await createReturnRequest(
      account,
      orderId,
      orderItem._id.toString(),
      1,
      "restock",
    );

    expect(response.status).toBe(409);
  });

  it("lists returns and retrieves return details", async () => {
    const account = await createTestAccount({
      email: "returns-list@example.com",
      organizationName: "Returns List Org",
    });

    const fixtures = await createSalesFixtures(account, 20);
    const { orderId, orderItem } = await createFulfilledOrder(
      account,
      fixtures,
      5,
    );

    const createResponse = await createReturnRequest(
      account,
      orderId,
      orderItem._id.toString(),
      2,
      "restock",
    );

    expect(createResponse.status).toBe(201);

    const returnId = createResponse.body.data._id;

    const listResponse = await request(app)
      .get("/api/v1/returns")
      .set(account.headers);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body.success).toBe(true);
    expect(listResponse.body.data.returns).toHaveLength(1);
    expect(listResponse.body.data.pagination.total).toBe(1);

    const detailResponse = await request(app)
      .get(`/api/v1/returns/${returnId}`)
      .set(account.headers);

    expect(detailResponse.status).toBe(200);
    expect(detailResponse.body.data._id).toBe(returnId);
    expect(detailResponse.body.data.items).toHaveLength(1);
    expect(detailResponse.body.data.items[0].quantity).toBe(2);
  });

  it("prevents another organization from accessing a return", async () => {
    const accountA = await createTestAccount({
      email: "returns-tenant-a@example.com",
      organizationName: "Returns Tenant A",
    });

    const accountB = await createTestAccount({
      email: "returns-tenant-b@example.com",
      organizationName: "Returns Tenant B",
    });

    const fixtures = await createSalesFixtures(accountA, 20);
    const { orderId, orderItem } = await createFulfilledOrder(
      accountA,
      fixtures,
      5,
    );

    const createResponse = await createReturnRequest(
      accountA,
      orderId,
      orderItem._id.toString(),
      1,
      "restock",
    );

    expect(createResponse.status).toBe(201);

    const returnId = createResponse.body.data._id;

    const detailResponse = await request(app)
      .get(`/api/v1/returns/${returnId}`)
      .set(accountB.headers);

    expect(detailResponse.status).toBe(404);

    const listResponse = await request(app)
      .get("/api/v1/returns")
      .set(accountB.headers);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data.returns).toHaveLength(0);
  });

  it("rejects refund amounts greater than the returned item value", async () => {
    const account = await createTestAccount({
      email: "returns-refund@example.com",
      organizationName: "Returns Refund Org",
    });

    const fixtures = await createSalesFixtures(account, 20);
    const { orderId, orderItem } = await createFulfilledOrder(
      account,
      fixtures,
      5,
    );

    const response = await createReturnRequest(
      account,
      orderId,
      orderItem._id.toString(),
      1,
      "restock",
      {
        refundAmount: 500000,
      },
    );

    expect(response.status).toBe(400);

    const returnCount = await Return.countDocuments({
      organizationId: account.organization._id,
    });

    expect(returnCount).toBe(0);
  });

  it("supports a return without a refund", async () => {
    const account = await createTestAccount({
      email: "returns-no-refund@example.com",
      organizationName: "Returns No Refund Org",
    });

    const fixtures = await createSalesFixtures(account, 20);
    const { orderId, orderItem } = await createFulfilledOrder(
      account,
      fixtures,
      5,
    );

    const response = await createReturnRequest(
      account,
      orderId,
      orderItem._id.toString(),
      1,
      "restock",
      {
        refundAmount: 0,
        refundMethod: "none",
      },
    );

    expect(response.status).toBe(201);
    expect(response.body.data.refundAmount).toBe(0);
    expect(response.body.data.refundMethod).toBe("none");
    expect(response.body.data.refundedAt).toBeNull();
  });
});
