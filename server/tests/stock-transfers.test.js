import { describe, it, expect } from "vitest";
import request from "supertest";
import mongoose from "mongoose";

import app from "../src/app.js";

import User from "../src/modules/users/user.model.js";
import Organization from "../src/modules/organizations/organization.model.js";
import Membership from "../src/modules/memberships/membership.model.js";
import Session from "../src/modules/auth/session.model.js";

import Warehouse from "../src/modules/warehouses/warehouse.model.js";
import Product from "../src/modules/products/product.model.js";
import StockTransfer from "../src/modules/stock-transfers/stockTransfer.model.js";
import StockTransferItem from "../src/modules/stock-transfers/stockTransferItem.model.js";
import Inventory from "../src/modules/inventory/inventory.model.js";
import StockMovement from "../src/modules/inventory/stock-movement.model.js";

import { generateAccessToken } from "../src/utils/jwt.js";
import { generateRandomToken, hashToken } from "../src/utils/token.js";

async function createTestAccount(email, organizationName) {
  const user = await User.create({
    name: "Stock Transfer Test User",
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
    userAgent: "StockFlow transfer tests",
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

async function createFixtures(account) {
  const sourceWarehouse = await Warehouse.create({
    organizationId: account.organization._id,
    name: "Main Warehouse",
    code: "MAIN",
    status: "active",
    createdBy: account.user._id,
    updatedBy: account.user._id,
  });

  const destinationWarehouse = await Warehouse.create({
    organizationId: account.organization._id,
    name: "Secondary Warehouse",
    code: "SECONDARY",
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

  const inventory = await Inventory.create({
    organizationId: account.organization._id,
    warehouseId: sourceWarehouse._id,
    productId: product._id,
    quantityOnHand: 20,
    quantityReserved: 5,
    reorderLevel: 2,
    createdBy: account.user._id,
    updatedBy: account.user._id,
  });

  return {
    sourceWarehouse,
    destinationWarehouse,
    product,
    inventory,
  };
}

async function createTransfer(account, fixtures, quantity = 10) {
  return request(app)
    .post("/api/v1/stock-transfers")
    .set(account.headers)
    .send({
      sourceWarehouseId: fixtures.sourceWarehouse._id.toString(),
      destinationWarehouseId: fixtures.destinationWarehouse._id.toString(),
      notes: "Test warehouse transfer",
      items: [
        {
          productId: fixtures.product._id.toString(),
          quantity,
        },
      ],
    });
}

describe("Stock Transfer API", () => {
  it("creates a draft stock transfer", async () => {
    const account = await createTestAccount(
      "transfer-create@example.com",
      "Transfer Create Org"
    );

    const fixtures = await createFixtures(account);

    const response = await createTransfer(account, fixtures);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.stockTransfer.status).toBe("draft");
    expect(response.body.data.items).toHaveLength(1);
    expect(response.body.data.items[0].quantity).toBe(10);
    expect(response.body.data.items[0].dispatchedQuantity).toBe(0);
    expect(response.body.data.items[0].receivedQuantity).toBe(0);
  });

  it("rejects transfers between the same warehouse", async () => {
    const account = await createTestAccount(
      "transfer-same@example.com",
      "Transfer Same Org"
    );

    const fixtures = await createFixtures(account);

    const response = await request(app)
      .post("/api/v1/stock-transfers")
      .set(account.headers)
      .send({
        sourceWarehouseId: fixtures.sourceWarehouse._id.toString(),
        destinationWarehouseId: fixtures.sourceWarehouse._id.toString(),
        items: [
          {
            productId: fixtures.product._id.toString(),
            quantity: 5,
          },
        ],
      });

    expect(response.status).toBe(400);
  });

  it("lists and retrieves stock transfers", async () => {
    const account = await createTestAccount(
      "transfer-list@example.com",
      "Transfer List Org"
    );

    const fixtures = await createFixtures(account);
    const createResponse = await createTransfer(account, fixtures);

    const transferId =
      createResponse.body.data.stockTransfer._id;

    const listResponse = await request(app)
      .get("/api/v1/stock-transfers")
      .set(account.headers);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data.stockTransfers).toHaveLength(1);

    const detailResponse = await request(app)
      .get(`/api/v1/stock-transfers/${transferId}`)
      .set(account.headers);

    expect(detailResponse.status).toBe(200);
    expect(detailResponse.body.data.stockTransfer._id).toBe(transferId);
    expect(detailResponse.body.data.items).toHaveLength(1);
  });

  it("updates a draft transfer", async () => {
    const account = await createTestAccount(
      "transfer-update@example.com",
      "Transfer Update Org"
    );

    const fixtures = await createFixtures(account);
    const createResponse = await createTransfer(account, fixtures);

    const transferId =
      createResponse.body.data.stockTransfer._id;

    const response = await request(app)
      .patch(`/api/v1/stock-transfers/${transferId}`)
      .set(account.headers)
      .send({
        notes: "Updated transfer notes",
      });

    expect(response.status).toBe(200);
    expect(response.body.data.stockTransfer.notes).toBe(
      "Updated transfer notes"
    );
  });

  it("dispatches stock and writes transfer_out movement", async () => {
    const account = await createTestAccount(
      "transfer-dispatch@example.com",
      "Transfer Dispatch Org"
    );

    const fixtures = await createFixtures(account);
    const createResponse = await createTransfer(account, fixtures);

    const transferId =
      createResponse.body.data.stockTransfer._id;

    const response = await request(app)
      .post(`/api/v1/stock-transfers/${transferId}/dispatch`)
      .set(account.headers)
      .send({});

    expect(response.status).toBe(200);
    expect(response.body.data.stockTransfer.status).toBe("dispatched");

    const inventory = await Inventory.findById(fixtures.inventory._id);

    expect(inventory.quantityOnHand).toBe(10);
    expect(inventory.quantityReserved).toBe(5);

    const movement = await StockMovement.findOne({
      referenceId: transferId,
      type: "transfer_out",
    });

    expect(movement).not.toBeNull();
    expect(movement.quantity).toBe(10);
  });

  it("rejects dispatch when available stock is insufficient", async () => {
    const account = await createTestAccount(
      "transfer-insufficient@example.com",
      "Transfer Insufficient Org"
    );

    const fixtures = await createFixtures(account);
    const createResponse = await createTransfer(account, fixtures, 16);

    const transferId =
      createResponse.body.data.stockTransfer._id;

    const response = await request(app)
      .post(`/api/v1/stock-transfers/${transferId}/dispatch`)
      .set(account.headers)
      .send({});

    expect(response.status).toBe(400);

    const inventory = await Inventory.findById(fixtures.inventory._id);
    expect(inventory.quantityOnHand).toBe(20);
    expect(inventory.quantityReserved).toBe(5);
  });

  it("supports partial receiving and then full receiving", async () => {
    const account = await createTestAccount(
      "transfer-receive@example.com",
      "Transfer Receive Org"
    );

    const fixtures = await createFixtures(account);
    const createResponse = await createTransfer(account, fixtures);

    const transferId =
      createResponse.body.data.stockTransfer._id;

    await request(app)
      .post(`/api/v1/stock-transfers/${transferId}/dispatch`)
      .set(account.headers)
      .send({})
      .expect(200);

    const transferItem = await StockTransferItem.findOne({
      stockTransferId: transferId,
    });

    const firstReceive = await request(app)
      .post(`/api/v1/stock-transfers/${transferId}/receive`)
      .set(account.headers)
      .send({
        items: [
          {
            stockTransferItemId: transferItem._id.toString(),
            quantity: 4,
          },
        ],
      });

    expect(firstReceive.status).toBe(200);
    expect(firstReceive.body.data.stockTransfer.status).toBe(
      "partially_received"
    );

    let destinationInventory = await Inventory.findOne({
      organizationId: account.organization._id,
      warehouseId: fixtures.destinationWarehouse._id,
      productId: fixtures.product._id,
    });

    expect(destinationInventory.quantityOnHand).toBe(4);

    const secondReceive = await request(app)
      .post(`/api/v1/stock-transfers/${transferId}/receive`)
      .set(account.headers)
      .send({
        items: [
          {
            stockTransferItemId: transferItem._id.toString(),
            quantity: 6,
          },
        ],
      });

    expect(secondReceive.status).toBe(200);
    expect(secondReceive.body.data.stockTransfer.status).toBe("received");

    destinationInventory = await Inventory.findOne({
      organizationId: account.organization._id,
      warehouseId: fixtures.destinationWarehouse._id,
      productId: fixtures.product._id,
    });

    expect(destinationInventory.quantityOnHand).toBe(10);

    const movements = await StockMovement.find({
      referenceId: transferId,
      type: "transfer_in",
    });

    expect(movements).toHaveLength(2);
  });

  it("rejects receiving more than the dispatched remaining quantity", async () => {
    const account = await createTestAccount(
      "transfer-overreceive@example.com",
      "Transfer Overreceive Org"
    );

    const fixtures = await createFixtures(account);
    const createResponse = await createTransfer(account, fixtures);

    const transferId =
      createResponse.body.data.stockTransfer._id;

    await request(app)
      .post(`/api/v1/stock-transfers/${transferId}/dispatch`)
      .set(account.headers)
      .send({})
      .expect(200);

    const transferItem = await StockTransferItem.findOne({
      stockTransferId: transferId,
    });

    const response = await request(app)
      .post(`/api/v1/stock-transfers/${transferId}/receive`)
      .set(account.headers)
      .send({
        items: [
          {
            stockTransferItemId: transferItem._id.toString(),
            quantity: 11,
          },
        ],
      });

    expect(response.status).toBe(400);
  });

  it("cancels a draft transfer", async () => {
    const account = await createTestAccount(
      "transfer-cancel@example.com",
      "Transfer Cancel Org"
    );

    const fixtures = await createFixtures(account);
    const createResponse = await createTransfer(account, fixtures);

    const transferId =
      createResponse.body.data.stockTransfer._id;

    const response = await request(app)
      .post(`/api/v1/stock-transfers/${transferId}/cancel`)
      .set(account.headers)
      .send({
        cancellationReason: "Transfer no longer required",
      });

    expect(response.status).toBe(200);
    expect(response.body.data.stockTransfer.status).toBe("cancelled");

    const inventory = await Inventory.findById(fixtures.inventory._id);
    expect(inventory.quantityOnHand).toBe(20);
  });

  it("does not allow cancelling a dispatched transfer", async () => {
    const account = await createTestAccount(
      "transfer-cancel-dispatched@example.com",
      "Transfer Cancel Dispatched Org"
    );

    const fixtures = await createFixtures(account);
    const createResponse = await createTransfer(account, fixtures);

    const transferId =
      createResponse.body.data.stockTransfer._id;

    await request(app)
      .post(`/api/v1/stock-transfers/${transferId}/dispatch`)
      .set(account.headers)
      .send({})
      .expect(200);

    const response = await request(app)
      .post(`/api/v1/stock-transfers/${transferId}/cancel`)
      .set(account.headers)
      .send({
        cancellationReason: "Cancel after dispatch",
      });

    expect(response.status).toBe(400);
  });

  it("does not expose another organization's transfer", async () => {
    const accountA = await createTestAccount(
      "transfer-tenant-a@example.com",
      "Transfer Tenant A"
    );

    const fixturesA = await createFixtures(accountA);
    const createResponse = await createTransfer(accountA, fixturesA);

    const transferId =
      createResponse.body.data.stockTransfer._id;

    const accountB = await createTestAccount(
      "transfer-tenant-b@example.com",
      "Transfer Tenant B"
    );

    const response = await request(app)
      .get(`/api/v1/stock-transfers/${transferId}`)
      .set(accountB.headers);

    expect(response.status).toBe(404);
  });

  it("does not allow changing a dispatched transfer", async () => {
    const account = await createTestAccount(
      "transfer-update-dispatched@example.com",
      "Transfer Update Dispatched Org"
    );

    const fixtures = await createFixtures(account);
    const createResponse = await createTransfer(account, fixtures);

    const transferId =
      createResponse.body.data.stockTransfer._id;

    await request(app)
      .post(`/api/v1/stock-transfers/${transferId}/dispatch`)
      .set(account.headers)
      .send({})
      .expect(200);

    const response = await request(app)
      .patch(`/api/v1/stock-transfers/${transferId}`)
      .set(account.headers)
      .send({
        notes: "This should not be allowed",
      });

    expect(response.status).toBe(400);
  });
});
