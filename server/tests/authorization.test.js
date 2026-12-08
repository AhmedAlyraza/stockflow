import "dotenv/config";
import { describe, test, expect } from "vitest";
import request from "supertest";

import app from "../src/app.js";

import {
  createAuthenticatedUser,
  createOrganizationForUser,
  createTestMembership,
} from "./helpers/auth.helper.js";

import Membership from "../src/modules/memberships/membership.model.js";

const API = "/api/v1";

const organizationHeaders = (authorization, organizationId) => ({
  Authorization: authorization,
  "X-Organization-Id": String(organizationId),
});

describe("StockFlow authentication and authorization", () => {
  describe("Organization access", () => {
    test("rejects requests without an access token", async () => {
      const response = await request(app)
        .get(`${API}/organizations`);

      expect(response.status).toBe(401);
    });

    test("rejects requests without an organization header", async () => {
      const { authorization } = await createAuthenticatedUser();

      const response = await request(app)
        .get(`${API}/organizations/current`)
        .set("Authorization", authorization);

      expect(response.status).toBe(400);
    });

    test("rejects an invalid organization ID", async () => {
      const { authorization } = await createAuthenticatedUser();

      const response = await request(app)
        .get(`${API}/organizations/current`)
        .set("Authorization", authorization)
        .set("X-Organization-Id", "not-a-valid-object-id");

      expect(response.status).toBe(400);
    });

    test("allows a user to access their own active organization", async () => {
      const { user, authorization } =
        await createAuthenticatedUser();

      const { organization } = await createOrganizationForUser({
        userId: user._id,
      });

      const response = await request(app)
        .get(`${API}/organizations/current`)
        .set(
          organizationHeaders(authorization, organization._id),
        );

      expect(response.status).toBe(200);
      expect(String(response.body.data.organization._id)).toBe(
        String(organization._id),
      );
    });

    test("prevents a user from accessing another user's organization", async () => {
      const firstUser = await createAuthenticatedUser();
      const secondUser = await createAuthenticatedUser();

      const { organization } = await createOrganizationForUser({
        userId: secondUser.user._id,
      });

      const response = await request(app)
        .get(`${API}/organizations/current`)
        .set(
          organizationHeaders(
            firstUser.authorization,
            organization._id,
          ),
        );

      expect(response.status).toBe(403);
    });

    test("rejects suspended memberships", async () => {
      const { user, authorization } =
        await createAuthenticatedUser();

      const { organization } = await createOrganizationForUser({
        userId: user._id,
        membershipStatus: "suspended",
      });

      const response = await request(app)
        .get(`${API}/organizations/current`)
        .set(
          organizationHeaders(authorization, organization._id),
        );

      expect(response.status).toBe(403);
    });

    test("rejects revoked memberships", async () => {
      const { user, authorization } =
        await createAuthenticatedUser();

      const { organization } = await createOrganizationForUser({
        userId: user._id,
        membershipStatus: "revoked",
      });

      const response = await request(app)
        .get(`${API}/organizations/current`)
        .set(
          organizationHeaders(authorization, organization._id),
        );

      expect(response.status).toBe(403);
    });

    test("rejects suspended organizations", async () => {
      const { user, authorization } =
        await createAuthenticatedUser();

      const { organization } = await createOrganizationForUser({
        userId: user._id,
        organizationStatus: "suspended",
      });

      const response = await request(app)
        .get(`${API}/organizations/current`)
        .set(
          organizationHeaders(authorization, organization._id),
        );

      expect(response.status).toBe(404);
    });
  });

  describe("Owner-only team management", () => {
    test("allows an Owner to list team members", async () => {
      const { user, authorization } =
        await createAuthenticatedUser();

      const { organization } = await createOrganizationForUser({
        userId: user._id,
      });

      const response = await request(app)
        .get(`${API}/members`)
        .set(
          organizationHeaders(authorization, organization._id),
        );

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body.data.members)).toBe(true);
    });

    test("prevents Sales Staff from listing the team", async () => {
      const { user, authorization } =
        await createAuthenticatedUser();

      const { organization } = await createOrganizationForUser({
        userId: user._id,
        role: "sales_staff",
      });

      const response = await request(app)
        .get(`${API}/members`)
        .set(
          organizationHeaders(authorization, organization._id),
        );

      expect(response.status).toBe(403);
    });

    test("prevents Inventory Managers from inviting employees", async () => {
      const { user, authorization } =
        await createAuthenticatedUser();

      const { organization } = await createOrganizationForUser({
        userId: user._id,
        role: "inventory_manager",
      });

      const response = await request(app)
        .post(`${API}/invitations`)
        .set(
          organizationHeaders(authorization, organization._id),
        )
        .send({
          email: "employee@example.com",
          role: "sales_staff",
        });

      expect(response.status).toBe(403);
    });

    test("prevents an Owner from demoting themselves through member management", async () => {
      const { user, authorization } =
        await createAuthenticatedUser();

      const { organization, membership } =
        await createOrganizationForUser({
          userId: user._id,
        });

      const response = await request(app)
        .patch(`${API}/members/${membership._id}/role`)
        .set(
          organizationHeaders(authorization, organization._id),
        )
        .send({
          role: "sales_staff",
        });

      expect(response.status).toBe(403);

      const unchangedMembership = await Membership.findById(
        membership._id,
      );

      expect(unchangedMembership.role).toBe("owner");
    });

    test("prevents a user from assigning themselves the Owner role", async () => {
      const { user, authorization } =
        await createAuthenticatedUser();

      const { organization } = await createOrganizationForUser({
        userId: user._id,
        role: "sales_staff",
      });

      const response = await request(app)
        .patch(`${API}/members/${(await Membership.findOne({
          userId: user._id,
          organizationId: organization._id,
        }))._id}/role`)
        .set(
          organizationHeaders(authorization, organization._id),
        )
        .send({
          role: "owner",
        });

      expect([400, 403]).toContain(response.status);
    });

    test("allows an Owner to change a non-owner member's role", async () => {
      const owner = await createAuthenticatedUser();
      const employee = await createAuthenticatedUser();

      const { organization } = await createOrganizationForUser({
        userId: owner.user._id,
      });

      const membership = await createTestMembership({
        userId: employee.user._id,
        organizationId: organization._id,
        role: "sales_staff",
      });

      const response = await request(app)
        .patch(`${API}/members/${membership._id}/role`)
        .set(
          organizationHeaders(
            owner.authorization,
            organization._id,
          ),
        )
        .send({
          role: "inventory_manager",
        });

      expect(response.status).toBe(200);
    });
  });
});
