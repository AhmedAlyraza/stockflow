import { describe, it, expect } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import crypto from "node:crypto";

import app from "../src/app.js";

import User from "../src/modules/users/user.model.js";
import Organization from "../src/modules/organizations/organization.model.js";
import Membership from "../src/modules/memberships/membership.model.js";
import Session from "../src/modules/auth/session.model.js";

import Product from "../src/modules/products/product.model.js";
import Warehouse from "../src/modules/warehouses/warehouse.model.js";
import Supplier from "../src/modules/suppliers/supplier.model.js";

import SalesOrder from "../src/modules/sales-orders/salesOrder.model.js";
import SalesOrderItem from "../src/modules/sales-orders/salesOrderItem.model.js";

import PurchaseOrder from "../src/modules/purchases/purchaseOrder.model.js";
import PurchaseOrderItem from "../src/modules/purchases/purchaseOrderItem.model.js";

import Inventory from "../src/modules/inventory/inventory.model.js";
import StockMovement from "../src/modules/inventory/stock-movement.model.js";

import Return from "../src/modules/returns/return.model.js";
import ReturnItem from "../src/modules/returns/returnItem.model.js";

import { generateAccessToken } from "../src/utils/jwt.js";
import { generateRandomToken, hashToken } from "../src/utils/token.js";

const REPORT_DATE = "2026-12-18";
const REPORT_TIMESTAMP = new Date("2026-12-18T14:30:00.000Z");

async function createTestAccount({
  role = "owner",
  email = `reports-${crypto.randomUUID()}@example.com`,
} = {}) {
  const user = await User.create({
    name: "Reports Test User",
    email,
    passwordHash: "test-password-hash",
    platformRole: "user",
    status: "active",
    isEmailVerified: true,
  });

  const organization = await Organization.create({
    name: `Reports Test Organization ${crypto.randomUUID()}`,
    slug: `reports-${crypto.randomUUID()}`,
    createdBy: user._id,
    status: "active",
  });

  const membership = await Membership.create({
    userId: user._id,
    organizationId: organization._id,
    role,
    status: "active",
    joinedAt: new Date(),
  });

  const refreshToken = generateRandomToken();

  const session = await Session.create({
    userId: user._id,
    refreshTokenHash: hashToken(refreshToken),
    deviceInfo: "Vitest",
    userAgent: "Vitest",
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
    membership,
    session,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "X-Organization-Id": organization._id.toString(),
    },
  };
}

async function createReportFixtures(account, {
  suffix = crypto.randomUUID().slice(0, 8),
  fulfilledAt = REPORT_TIMESTAMP,
  receivedAt = REPORT_TIMESTAMP,
  returnCreatedAt = REPORT_TIMESTAMP,
  movementCreatedAt = REPORT_TIMESTAMP,
} = {}) {
  const organizationId = account.organization._id;
  const userId = account.user._id;

  const customerId = new mongoose.Types.ObjectId();

  const product = await Product.create({
    organizationId,
    name: `Report Product ${suffix}`,
    sku: `REPORT-${suffix}`,
    unit: "piece",
    productType: "physical",
    costPrice: 10000,
    sellingPrice: 15000,
    lowStockThreshold: 5,
    status: "active",
    createdBy: userId,
    updatedBy: userId,
  });

  const warehouse = await Warehouse.create({
    organizationId,
    name: `Report Warehouse ${suffix}`,
    code: `RW-${suffix}`,
    status: "active",
    isDefault: true,
    createdBy: userId,
  });

  const supplier = await Supplier.create({
    organizationId,
    name: `Report Supplier ${suffix}`,
    email: `supplier-${suffix}@example.com`,
    status: "active",
    createdBy: userId,
  });

  const salesOrder = await SalesOrder.create({
    organizationId,
    orderNumber: `SO-${suffix}`,
    customerId,
    warehouseId: warehouse._id,
    status: "fulfilled",
    orderedAt: fulfilledAt,
    confirmedAt: fulfilledAt,
    fulfilledAt,
    subtotal: 20000,
    discountAmount: 0,
    taxAmount: 0,
    totalAmount: 20000,
    currency: "PKR",
    createdBy: userId,
    updatedBy: userId,
  });

  const salesOrderItem = await SalesOrderItem.create({
    organizationId,
    salesOrderId: salesOrder._id,
    productId: product._id,
    productSnapshot: {
      name: product.name,
      sku: product.sku,
      unit: product.unit,
    },
    quantity: 2,
    unitPrice: 10000,
    lineTotal: 20000,
  });

  const purchaseOrder = await PurchaseOrder.create({
    organizationId,
    purchaseNumber: `PO-${suffix}`,
    supplierId: supplier._id,
    warehouseId: warehouse._id,
    status: "received",
    orderedAt: receivedAt,
    receivedAt,
    subtotal: 30000,
    taxAmount: 0,
    discountAmount: 0,
    totalAmount: 30000,
    currency: "PKR",
    createdBy: userId,
    updatedBy: userId,
  });

  await PurchaseOrderItem.create({
    organizationId,
    purchaseOrderId: purchaseOrder._id,
    productId: product._id,
    productSnapshot: {
      name: product.name,
      sku: product.sku,
      unit: product.unit,
    },
    quantity: 3,
    receivedQuantity: 2,
    unitCost: 10000,
    lineTotal: 30000,
  });

  await Inventory.create({
    organizationId,
    warehouseId: warehouse._id,
    productId: product._id,
    quantityOnHand: 10,
    quantityReserved: 2,
    reorderLevel: 3,
    createdBy: userId,
    updatedBy: userId,
  });

  await StockMovement.create({
    organizationId,
    warehouseId: warehouse._id,
    productId: product._id,
    type: "opening_stock",
    quantity: 10,
    quantityBefore: 0,
    quantityAfter: 10,
    reservedBefore: 0,
    reservedAfter: 0,
    referenceType: "opening_balance",
    referenceId: product._id,
    reason: "Reports test fixture",
    performedBy: userId,
    createdAt: movementCreatedAt,
  });

  const returnRecord = await Return.create({
    organizationId,
    returnNumber: `RET-${suffix}`,
    salesOrderId: salesOrder._id,
    warehouseId: warehouse._id,
    status: "completed",
    reason: "Reports test return",
    refundAmount: 5000,
    refundMethod: "cash",
    refundedAt: returnCreatedAt,
    currency: "PKR",
    createdBy: userId,
    createdAt: returnCreatedAt,
  });

  await ReturnItem.create({
    organizationId,
    returnId: returnRecord._id,
    salesOrderItemId: salesOrderItem._id,
    productId: product._id,
    productSnapshot: {
      name: product.name,
      sku: product.sku,
      unit: product.unit,
    },
    quantity: 1,
    disposition: "restock",
    refundValue: 5000,
  });

  return {
    product,
    warehouse,
    supplier,
    salesOrder,
    salesOrderItem,
    purchaseOrder,
    returnRecord,
  };
}

describe("Reports and Dashboard API", () => {
  describe("Report endpoints", () => {
    it("returns the sales report with calculated revenue and product data", async () => {
      const account = await createTestAccount();
      await createReportFixtures(account);

      const response = await request(app)
        .get(`/api/v1/reports/sales?from=${REPORT_DATE}&to=${REPORT_DATE}`)
        .set(account.headers);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      expect(response.body.data.summary).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            currency: "PKR",
            orderCount: 1,
            revenue: 20000,
          }),
        ]),
      );

      expect(response.body.data.topProducts).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            quantitySold: 2,
            revenue: 20000,
          }),
        ]),
      );

      expect(response.body.data.orders).toHaveLength(1);
      expect(response.body.data.pagination.total).toBe(1);
    });

    it("returns the purchase report with actual received spending", async () => {
      const account = await createTestAccount();
      await createReportFixtures(account);

      const response = await request(app)
        .get(`/api/v1/reports/purchases?from=${REPORT_DATE}&to=${REPORT_DATE}`)
        .set(account.headers);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      expect(response.body.data.actualSpending).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            currency: "PKR",
            amount: 20000,
          }),
        ]),
      );

      expect(response.body.data.supplierSpending).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            currency: "PKR",
            unitsReceived: 2,
            spending: 20000,
          }),
        ]),
      );

      expect(response.body.data.orders).toHaveLength(1);
      expect(response.body.data.pagination.total).toBe(1);
    });

    it("returns inventory quantities, available stock, and inventory value", async () => {
      const account = await createTestAccount();
      await createReportFixtures(account);

      const response = await request(app)
        .get("/api/v1/reports/inventory")
        .set(account.headers);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      expect(response.body.data.summary).toEqual(
        expect.objectContaining({
          productRecords: 1,
          quantityOnHand: 10,
          quantityReserved: 2,
          quantityAvailable: 8,
          inventoryValue: 100000,
          lowStockCount: 0,
        }),
      );

      expect(response.body.data.items).toHaveLength(1);
      expect(response.body.data.items[0]).toEqual(
        expect.objectContaining({
          quantityOnHand: 10,
          quantityReserved: 2,
          quantityAvailable: 8,
          inventoryValue: 100000,
          isLowStock: false,
        }),
      );

      expect(response.body.data.pagination.total).toBe(1);
    });

    it("filters inventory by warehouse", async () => {
      const account = await createTestAccount();
      const fixtures = await createReportFixtures(account);

      const response = await request(app)
        .get(
          `/api/v1/reports/inventory?warehouseId=${fixtures.warehouse._id}`,
        )
        .set(account.headers);

      expect(response.status).toBe(200);
      expect(response.body.data.items).toHaveLength(1);
    });

    it("filters low-stock inventory records", async () => {
      const account = await createTestAccount();
      const fixtures = await createReportFixtures(account);

      await Inventory.findOneAndUpdate(
        {
          organizationId: account.organization._id,
          productId: fixtures.product._id,
        },
        {
          $set: {
            quantityOnHand: 4,
            quantityReserved: 1,
            reorderLevel: 5,
          },
        },
      );

      const response = await request(app)
        .get("/api/v1/reports/inventory?lowStock=true")
        .set(account.headers);

      expect(response.status).toBe(200);
      expect(response.body.data.summary.lowStockCount).toBe(1);
      expect(response.body.data.items).toHaveLength(1);
      expect(response.body.data.items[0].isLowStock).toBe(true);
    });

    it("returns stock movement history", async () => {
      const account = await createTestAccount();
      await createReportFixtures(account);

      const response = await request(app)
        .get(
          `/api/v1/reports/stock-movements?from=${REPORT_DATE}&to=${REPORT_DATE}`,
        )
        .set(account.headers);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.movements).toHaveLength(1);

      expect(response.body.data.movements[0]).toEqual(
        expect.objectContaining({
          type: "opening_stock",
          quantity: 10,
          quantityBefore: 0,
          quantityAfter: 10,
        }),
      );

      expect(response.body.data.pagination.total).toBe(1);
    });

    it("filters stock movements by product and movement type", async () => {
      const account = await createTestAccount();
      const fixtures = await createReportFixtures(account);

      const response = await request(app)
        .get(
          `/api/v1/reports/stock-movements?productId=${fixtures.product._id}&type=opening_stock`,
        )
        .set(account.headers);

      expect(response.status).toBe(200);
      expect(response.body.data.movements).toHaveLength(1);
    });

    it("returns the returns report with refund totals and returned products", async () => {
      const account = await createTestAccount();
      await createReportFixtures(account);

      const response = await request(app)
        .get(`/api/v1/reports/returns?from=${REPORT_DATE}&to=${REPORT_DATE}`)
        .set(account.headers);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      expect(response.body.data.summary).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            currency: "PKR",
            returnCount: 1,
            refundTotal: 5000,
          }),
        ]),
      );

      expect(response.body.data.byMethod).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            refundMethod: "cash",
            currency: "PKR",
            count: 1,
            refundTotal: 5000,
          }),
        ]),
      );

      expect(response.body.data.returnedProducts).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            quantity: 1,
            refundValue: 5000,
            disposition: "restock",
          }),
        ]),
      );

      expect(response.body.data.returns).toHaveLength(1);
      expect(response.body.data.pagination.total).toBe(1);
    });
  });

  describe("Dashboard endpoint", () => {
    it("returns the dashboard overview for an owner", async () => {
      const account = await createTestAccount();
      await createReportFixtures(account);

      const response = await request(app)
        .get(
          `/api/v1/dashboard/overview?from=${REPORT_DATE}&to=${REPORT_DATE}`,
        )
        .set(account.headers);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data).toHaveProperty("dateRange");
    });

    it("allows an inventory manager to access the dashboard", async () => {
      const account = await createTestAccount({
        role: "inventory_manager",
      });

      const response = await request(app)
        .get("/api/v1/dashboard/overview")
        .set(account.headers);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it("allows a sales staff member to access the dashboard", async () => {
      const account = await createTestAccount({
        role: "sales_staff",
      });

      const response = await request(app)
        .get("/api/v1/dashboard/overview")
        .set(account.headers);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe("Date filtering and validation", () => {
    it("includes records created on the complete selected end date", async () => {
      const account = await createTestAccount();

      await createReportFixtures(account, {
        fulfilledAt: new Date("2026-12-18T23:59:59.000Z"),
      });

      const response = await request(app)
        .get(
          `/api/v1/reports/sales?from=${REPORT_DATE}&to=${REPORT_DATE}`,
        )
        .set(account.headers);

      expect(response.status).toBe(200);
      expect(response.body.data.pagination.total).toBe(1);
      expect(response.body.data.summary[0].revenue).toBe(20000);
    });

    it("rejects an invalid calendar date", async () => {
      const account = await createTestAccount();

      const response = await request(app)
        .get("/api/v1/reports/sales?from=2026-02-30")
        .set(account.headers);

      expect(response.status).toBe(400);
    });

    it("rejects a start date later than the end date", async () => {
      const account = await createTestAccount();

      const response = await request(app)
        .get("/api/v1/reports/sales?from=2026-12-19&to=2026-12-18")
        .set(account.headers);

      expect(response.status).toBe(400);
    });

    it("rejects an invalid warehouse ID", async () => {
      const account = await createTestAccount();

      const response = await request(app)
        .get("/api/v1/reports/inventory?warehouseId=invalid-id")
        .set(account.headers);

      expect(response.status).toBe(400);
    });

    it("rejects an invalid stock movement type", async () => {
      const account = await createTestAccount();

      const response = await request(app)
        .get("/api/v1/reports/stock-movements?type=unknown")
        .set(account.headers);

      expect(response.status).toBe(400);
    });

    it("rejects a page number below one", async () => {
      const account = await createTestAccount();

      const response = await request(app)
        .get("/api/v1/reports/sales?page=0")
        .set(account.headers);

      expect(response.status).toBe(400);
    });

    it("rejects a page limit above 100", async () => {
      const account = await createTestAccount();

      const response = await request(app)
        .get("/api/v1/reports/sales?limit=101")
        .set(account.headers);

      expect(response.status).toBe(400);
    });
  });

  describe("Tenant isolation", () => {
    it("does not include another organization's sales in the report", async () => {
      const firstAccount = await createTestAccount();
      const secondAccount = await createTestAccount();

      await createReportFixtures(firstAccount, {
        suffix: "TENANT-A",
      });

      await createReportFixtures(secondAccount, {
        suffix: "TENANT-B",
      });

      const response = await request(app)
        .get(
          `/api/v1/reports/sales?from=${REPORT_DATE}&to=${REPORT_DATE}`,
        )
        .set(firstAccount.headers);

      expect(response.status).toBe(200);
      expect(response.body.data.pagination.total).toBe(1);
      expect(response.body.data.summary).toHaveLength(1);
      expect(response.body.data.summary[0].revenue).toBe(20000);
    });

    it("does not include another organization's inventory", async () => {
      const firstAccount = await createTestAccount();
      const secondAccount = await createTestAccount();

      await createReportFixtures(firstAccount, {
        suffix: "INV-A",
      });

      await createReportFixtures(secondAccount, {
        suffix: "INV-B",
      });

      const response = await request(app)
        .get("/api/v1/reports/inventory")
        .set(firstAccount.headers);

      expect(response.status).toBe(200);
      expect(response.body.data.pagination.total).toBe(1);
      expect(response.body.data.summary.productRecords).toBe(1);
    });
  });

  describe("Role-based permissions", () => {
    it("allows an inventory manager to access reports", async () => {
      const account = await createTestAccount({
        role: "inventory_manager",
      });

      const response = await request(app)
        .get("/api/v1/reports/sales")
        .set(account.headers);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it("denies reports access to sales staff", async () => {
      const account = await createTestAccount({
        role: "sales_staff",
      });

      const response = await request(app)
        .get("/api/v1/reports/sales")
        .set(account.headers);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });

    it("denies sales staff access to every report endpoint", async () => {
      const account = await createTestAccount({
        role: "sales_staff",
      });

      const endpoints = [
        "/api/v1/reports/sales",
        "/api/v1/reports/purchases",
        "/api/v1/reports/inventory",
        "/api/v1/reports/stock-movements",
        "/api/v1/reports/returns",
      ];

      for (const endpoint of endpoints) {
        const response = await request(app)
          .get(endpoint)
          .set(account.headers);

        expect(response.status, endpoint).toBe(403);
      }
    });
  });
});
