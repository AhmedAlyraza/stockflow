
import { describe, it, expect } from "vitest";
import request from "supertest";
import mongoose from "mongoose";

import app from "../src/app.js";

import User from "../src/modules/users/user.model.js";
import Organization from "../src/modules/organizations/organization.model.js";
import Membership from "../src/modules/memberships/membership.model.js";
import Session from "../src/modules/auth/session.model.js";

import { generateAccessToken } from "../src/utils/jwt.js";
import { generateRandomToken, hashToken } from "../src/utils/token.js";

const createTestAccount = async ({
  email,
  role = "owner",
  organizationName,
}) => {
  const user = await User.create({
    name: "StockFlow Test User",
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
    role,
    status: "active",
    joinedAt: new Date(),
  });

  const refreshToken = generateRandomToken(64);

  const session = await Session.create({
    userId: user._id,
    refreshTokenHash: hashToken(refreshToken),
    deviceInfo: "Vitest",
    userAgent: "StockFlow automated tests",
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
    token: accessToken,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "X-Organization-Id": organization._id.toString(),
    },
  };
};

describe("Supplier and Customer API", () => {
  it("creates and lists suppliers within the active organization", async () => {
    const account = await createTestAccount({
      email: "supplier-owner@example.com",
      organizationName: "Supplier Test Org",
    });

    const createResponse = await request(app)
      .post("/api/v1/suppliers")
      .set(account.headers)
      .send({
        name: "ABC Electronics",
        email: "SALES@ABC.COM",
        phone: "03001234567",
      });

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.data.supplier.name).toBe("ABC Electronics");
    expect(createResponse.body.data.supplier.email).toBe("sales@abc.com");

    const listResponse = await request(app)
      .get("/api/v1/suppliers")
      .set(account.headers);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data.suppliers).toHaveLength(1);
    expect(listResponse.body.data.pagination.total).toBe(1);
  });

  it("creates and lists customers within the active organization", async () => {
    const account = await createTestAccount({
      email: "customer-owner@example.com",
      organizationName: "Customer Test Org",
    });

    const createResponse = await request(app)
      .post("/api/v1/customers")
      .set(account.headers)
      .send({
        name: "Retail Customer",
        email: "CUSTOMER@EXAMPLE.COM",
        creditLimit: 500000,
        paymentTermsDays: 30,
      });

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.data.customer.name).toBe("Retail Customer");
    expect(createResponse.body.data.customer.email).toBe(
      "customer@example.com",
    );
    expect(createResponse.body.data.customer.creditLimit).toBe(500000);

    const listResponse = await request(app)
      .get("/api/v1/customers")
      .set(account.headers);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data.customers).toHaveLength(1);
    expect(listResponse.body.data.pagination.total).toBe(1);
  });

  it("rejects supplier data containing organizationId", async () => {
    const account = await createTestAccount({
      email: "supplier-validation@example.com",
      organizationName: "Supplier Validation Org",
    });

    const response = await request(app)
      .post("/api/v1/suppliers")
      .set(account.headers)
      .send({
        name: "Invalid Supplier",
        organizationId: new mongoose.Types.ObjectId().toString(),
      });

    expect(response.status).toBe(400);
  });

  it("rejects customer data containing createdBy", async () => {
    const account = await createTestAccount({
      email: "customer-validation@example.com",
      organizationName: "Customer Validation Org",
    });

    const response = await request(app)
      .post("/api/v1/customers")
      .set(account.headers)
      .send({
        name: "Invalid Customer",
        createdBy: account.user._id.toString(),
      });

    expect(response.status).toBe(400);
  });

  it("prevents one organization from reading another organization's supplier", async () => {
    const first = await createTestAccount({
      email: "supplier-first@example.com",
      organizationName: "Supplier First Org",
    });

    const second = await createTestAccount({
      email: "supplier-second@example.com",
      organizationName: "Supplier Second Org",
    });

    const createResponse = await request(app)
      .post("/api/v1/suppliers")
      .set(first.headers)
      .send({ name: "Private Supplier" });

    expect(createResponse.status).toBe(201);

    const supplierId = createResponse.body.data.supplier._id;

    const response = await request(app)
      .get(`/api/v1/suppliers/${supplierId}`)
      .set(second.headers);

    expect(response.status).toBe(404);
  });

  it("prevents one organization from reading another organization's customer", async () => {
    const first = await createTestAccount({
      email: "customer-first@example.com",
      organizationName: "Customer First Org",
    });

    const second = await createTestAccount({
      email: "customer-second@example.com",
      organizationName: "Customer Second Org",
    });

    const createResponse = await request(app)
      .post("/api/v1/customers")
      .set(first.headers)
      .send({ name: "Private Customer" });

    expect(createResponse.status).toBe(201);

    const customerId = createResponse.body.data.customer._id;

    const response = await request(app)
      .get(`/api/v1/customers/${customerId}`)
      .set(second.headers);

    expect(response.status).toBe(404);
  });

  it("prevents cross-organization updates", async () => {
    const first = await createTestAccount({
      email: "supplier-update-first@example.com",
      organizationName: "Supplier Update First",
    });

    const second = await createTestAccount({
      email: "supplier-update-second@example.com",
      organizationName: "Supplier Update Second",
    });

    const createResponse = await request(app)
      .post("/api/v1/suppliers")
      .set(first.headers)
      .send({ name: "Original Supplier" });

    const supplierId = createResponse.body.data.supplier._id;

    const updateResponse = await request(app)
      .patch(`/api/v1/suppliers/${supplierId}`)
      .set(second.headers)
      .send({ name: "Unauthorized Change" });

    expect(updateResponse.status).toBe(404);
  });

  it("supports supplier search and pagination", async () => {
    const account = await createTestAccount({
      email: "supplier-search@example.com",
      organizationName: "Supplier Search Org",
    });

    for (const name of ["Alpha Supplies", "Beta Traders", "Alpha Wholesale"]) {
      const response = await request(app)
        .post("/api/v1/suppliers")
        .set(account.headers)
        .send({ name });

      expect(response.status).toBe(201);
    }

    const searchResponse = await request(app)
      .get("/api/v1/suppliers?search=Alpha&page=1&limit=1")
      .set(account.headers);

    expect(searchResponse.status).toBe(200);
    expect(searchResponse.body.data.suppliers).toHaveLength(1);
    expect(searchResponse.body.data.pagination.total).toBe(2);
    expect(searchResponse.body.data.pagination.totalPages).toBe(2);
  });

  it("supports customer search and pagination", async () => {
    const account = await createTestAccount({
      email: "customer-search@example.com",
      organizationName: "Customer Search Org",
    });

    for (const name of ["Alpha Retail", "Beta Store", "Alpha Wholesale"]) {
      const response = await request(app)
        .post("/api/v1/customers")
        .set(account.headers)
        .send({ name });

      expect(response.status).toBe(201);
    }

    const searchResponse = await request(app)
      .get("/api/v1/customers?search=Alpha&page=1&limit=1")
      .set(account.headers);

    expect(searchResponse.status).toBe(200);
    expect(searchResponse.body.data.customers).toHaveLength(1);
    expect(searchResponse.body.data.pagination.total).toBe(2);
  });

  it("updates and archives a supplier", async () => {
    const account = await createTestAccount({
      email: "supplier-archive@example.com",
      organizationName: "Supplier Archive Org",
    });

    const createResponse = await request(app)
      .post("/api/v1/suppliers")
      .set(account.headers)
      .send({ name: "Supplier Before Update" });

    const supplierId = createResponse.body.data.supplier._id;

    const updateResponse = await request(app)
      .patch(`/api/v1/suppliers/${supplierId}`)
      .set(account.headers)
      .send({ name: "Supplier After Update" });

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.data.supplier.name).toBe(
      "Supplier After Update",
    );

    const archiveResponse = await request(app)
      .delete(`/api/v1/suppliers/${supplierId}`)
      .set(account.headers);

    expect(archiveResponse.status).toBe(200);
    expect(archiveResponse.body.data.supplier.status).toBe("archived");

    const archivedUpdate = await request(app)
      .patch(`/api/v1/suppliers/${supplierId}`)
      .set(account.headers)
      .send({ name: "Should Not Update" });

    expect(archivedUpdate.status).toBe(409);
  });

  it("updates and archives a customer", async () => {
    const account = await createTestAccount({
      email: "customer-archive@example.com",
      organizationName: "Customer Archive Org",
    });

    const createResponse = await request(app)
      .post("/api/v1/customers")
      .set(account.headers)
      .send({ name: "Customer Before Update" });

    const customerId = createResponse.body.data.customer._id;

    const updateResponse = await request(app)
      .patch(`/api/v1/customers/${customerId}`)
      .set(account.headers)
      .send({ name: "Customer After Update" });

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.data.customer.name).toBe(
      "Customer After Update",
    );

    const archiveResponse = await request(app)
      .delete(`/api/v1/customers/${customerId}`)
      .set(account.headers);

    expect(archiveResponse.status).toBe(200);
    expect(archiveResponse.body.data.customer.status).toBe("archived");

    const archivedUpdate = await request(app)
      .patch(`/api/v1/customers/${customerId}`)
      .set(account.headers)
      .send({ name: "Should Not Update" });

    expect(archivedUpdate.status).toBe(409);
  });

  it("does not allow Sales Staff to create suppliers", async () => {
    const account = await createTestAccount({
      email: "sales-supplier@example.com",
      organizationName: "Sales Supplier Org",
      role: "sales_staff",
    });

    const response = await request(app)
      .post("/api/v1/suppliers")
      .set(account.headers)
      .send({ name: "Unauthorized Supplier" });

    expect(response.status).toBe(403);
  });

  it("does not allow Inventory Managers to create customers", async () => {
    const account = await createTestAccount({
      email: "manager-customer@example.com",
      organizationName: "Manager Customer Org",
      role: "inventory_manager",
    });

    const response = await request(app)
      .post("/api/v1/customers")
      .set(account.headers)
      .send({ name: "Unauthorized Customer" });

    expect(response.status).toBe(403);
  });
});
