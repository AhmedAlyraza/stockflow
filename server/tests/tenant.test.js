
import { describe, expect, test } from "vitest";

import {
  tenantFilter,
  tenantUpdate,
} from "../src/utils/tenant.js";

describe("Tenant security utilities", () => {
  test("always applies the verified organization ID", () => {
    const req = {
      organizationId: "organization-a",
    };

    const filter = tenantFilter(req, {
      status: "active",
    });

    expect(filter).toEqual({
      status: "active",
      organizationId: "organization-a",
    });
  });

  test("does not allow an additional filter to override organization ID", () => {
    const req = {
      organizationId: "organization-a",
    };

    const filter = tenantFilter(req, {
      organizationId: "organization-b",
    });

    expect(filter.organizationId).toBe("organization-a");
  });

  test("removes organizationId from update data", () => {
    const req = {
      organizationId: "organization-a",
    };

    const update = tenantUpdate(req, {
      name: "Updated Product",
      organizationId: "organization-b",
    });

    expect(update).toEqual({
      name: "Updated Product",
    });
  });

  test("removes protected fields from update data", () => {
    const req = {
      organizationId: "organization-a",
    };

    const update = tenantUpdate(req, {
      name: "Updated Product",
      _id: "some-id",
      createdBy: "another-user",
    });

    expect(update).toEqual({
      name: "Updated Product",
    });
  });

  test("rejects tenant queries without organization context", () => {
    expect(() => tenantFilter({}, {})).toThrow(
      "Organization context is required for this operation.",
    );
  });

  test("rejects tenant updates without organization context", () => {
    expect(() => tenantUpdate({}, {})).toThrow(
      "Organization context is required for this operation.",
    );
  });
});
