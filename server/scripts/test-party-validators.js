
import assert from "node:assert/strict";

import {
  createSupplierSchema,
  updateSupplierSchema,
  listSuppliersSchema,
} from "../src/modules/suppliers/supplier.validator.js";

import {
  createCustomerSchema,
  updateCustomerSchema,
  listCustomersSchema,
} from "../src/modules/customers/customer.validator.js";

const supplier = createSupplierSchema.safeParse({
  name: "ABC Electronics",
  email: "SALES@ABC.COM",
  phone: "03001234567",
});

assert.equal(supplier.success, true);
assert.equal(supplier.data.email, "sales@abc.com");

assert.equal(
  createSupplierSchema.safeParse({
    name: "ABC Electronics",
    organizationId: "507f1f77bcf86cd799439011",
  }).success,
  false,
);

assert.equal(
  createSupplierSchema.safeParse({
    name: "A",
  }).success,
  false,
);

assert.equal(
  updateSupplierSchema.safeParse({ status: "archived" }).success,
  false,
);

const supplierList = listSuppliersSchema.safeParse({
  page: "2",
  limit: "20",
});

assert.equal(supplierList.success, true);
assert.equal(supplierList.data.page, 2);
assert.equal(supplierList.data.limit, 20);

const customer = createCustomerSchema.safeParse({
  name: "Retail Customer",
  email: "CUSTOMER@EXAMPLE.COM",
  creditLimit: 500000,
  paymentTermsDays: 30,
});

assert.equal(customer.success, true);
assert.equal(customer.data.email, "customer@example.com");

assert.equal(
  createCustomerSchema.safeParse({
    name: "Retail Customer",
    creditLimit: -100,
  }).success,
  false,
);

assert.equal(
  createCustomerSchema.safeParse({
    name: "Retail Customer",
    paymentTermsDays: 500,
  }).success,
  false,
);

assert.equal(
  createCustomerSchema.safeParse({
    name: "Retail Customer",
    createdBy: "507f1f77bcf86cd799439011",
  }).success,
  false,
);

assert.equal(
  updateCustomerSchema.safeParse({}).success,
  false,
);

const customerList = listCustomersSchema.safeParse({
  status: "all",
  page: "1",
  limit: "25",
});

assert.equal(customerList.success, true);
assert.equal(customerList.data.limit, 25);

console.log("All supplier and customer validation tests passed.");
