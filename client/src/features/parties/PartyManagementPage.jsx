import { useMemo, useState } from "react";

import {
  useGetSuppliersQuery,
  useCreateSupplierMutation,
  useUpdateSupplierMutation,
  useArchiveSupplierMutation,
  useGetCustomersQuery,
  useCreateCustomerMutation,
  useUpdateCustomerMutation,
  useArchiveCustomerMutation,
} from "./partiesApi";

const emptyForm = {
  name: "",
  contactPerson: "",
  email: "",
  phone: "",
  website: "",
  taxNumber: "",
  notes: "",
  street: "",
  city: "",
  state: "",
  postalCode: "",
  country: "",
  billingStreet: "",
  billingCity: "",
  billingState: "",
  billingPostalCode: "",
  billingCountry: "",
  shippingStreet: "",
  shippingCity: "",
  shippingState: "",
  shippingPostalCode: "",
  shippingCountry: "",
  creditLimit: "0",
  paymentTermsDays: "0",
};

const getResource = (data, resource) =>
  data?.data?.[resource] ?? data?.[resource] ?? [];

const getPagination = (data) =>
  data?.data?.pagination ??
  data?.pagination ?? {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  };

const getErrorMessage = (error) =>
  error?.data?.message ||
  error?.data?.error ||
  error?.message ||
  "Something went wrong. Please try again.";

const Field = ({
  label,
  name,
  value,
  onChange,
  type = "text",
  required = false,
  placeholder = "",
  min,
  max,
}) => (
  <label className="block space-y-1.5">
    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
      {label}
      {required && <span className="text-red-500"> *</span>}
    </span>
    <input
      name={name}
      type={type}
      value={value}
      onChange={onChange}
      required={required}
      placeholder={placeholder}
      min={min}
      max={max}
      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
    />
  </label>
);

const SectionTitle = ({ children }) => (
  <h3 className="border-b border-slate-200 pb-2 text-sm font-semibold text-slate-800 dark:border-slate-700 dark:text-white">
    {children}
  </h3>
);

export default function PartyManagementPage({ type }) {
  const isSupplier = type === "supplier";
  const resourceName = isSupplier ? "Supplier" : "Customer";
  const resourceKey = isSupplier ? "suppliers" : "customers";

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("active");
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [showForm, setShowForm] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");

  const queryArgs = useMemo(
    () => ({
      search: search.trim() || undefined,
      status,
      page,
      limit,
      sortBy: "createdAt",
      sortOrder: "desc",
    }),
    [search, status, page, limit],
  );

  const supplierQuery = useGetSuppliersQuery(queryArgs, {
    skip: !isSupplier,
  });

  const customerQuery = useGetCustomersQuery(queryArgs, {
    skip: isSupplier,
  });

  const activeQuery = isSupplier ? supplierQuery : customerQuery;
  const records = getResource(activeQuery.data, resourceKey);
  const pagination = getPagination(activeQuery.data);

  const [createSupplier, supplierCreateState] = useCreateSupplierMutation();
  const [updateSupplier, supplierUpdateState] = useUpdateSupplierMutation();
  const [archiveSupplier, supplierArchiveState] = useArchiveSupplierMutation();

  const [createCustomer, customerCreateState] = useCreateCustomerMutation();
  const [updateCustomer, customerUpdateState] = useUpdateCustomerMutation();
  const [archiveCustomer, customerArchiveState] = useArchiveCustomerMutation();

  const createMutation = isSupplier ? createSupplier : createCustomer;
  const updateMutation = isSupplier ? updateSupplier : updateCustomer;
  const archiveMutation = isSupplier ? archiveSupplier : archiveCustomer;

  const mutationState = isSupplier ? supplierCreateState : customerCreateState;

  const isSaving =
    mutationState.isLoading ||
    (isSupplier
      ? supplierUpdateState.isLoading
      : customerUpdateState.isLoading);

  const isArchiving = isSupplier
    ? supplierArchiveState.isLoading
    : customerArchiveState.isLoading;


  const openCreateForm = () => {
    setEditingRecord(null);
    setForm(emptyForm);
    setFormError("");
    setShowForm(true);
  };

  const openEditForm = (record) => {
    const address = record.address ?? {};
    const billing = record.billingAddress ?? {};
    const shipping = record.shippingAddress ?? {};

    setEditingRecord(record);
    setForm({
      ...emptyForm,
      name: record.name ?? "",
      contactPerson: record.contactPerson ?? "",
      email: record.email ?? "",
      phone: record.phone ?? "",
      website: record.website ?? "",
      taxNumber: record.taxNumber ?? "",
      notes: record.notes ?? "",
      street: address.street ?? "",
      city: address.city ?? "",
      state: address.state ?? "",
      postalCode: address.postalCode ?? "",
      country: address.country ?? "",
      billingStreet: billing.street ?? "",
      billingCity: billing.city ?? "",
      billingState: billing.state ?? "",
      billingPostalCode: billing.postalCode ?? "",
      billingCountry: billing.country ?? "",
      shippingStreet: shipping.street ?? "",
      shippingCity: shipping.city ?? "",
      shippingState: shipping.state ?? "",
      shippingPostalCode: shipping.postalCode ?? "",
      shippingCountry: shipping.country ?? "",
      creditLimit: String((record.creditLimit ?? 0) / 100),
      paymentTermsDays: String(record.paymentTermsDays ?? 0),
    });
    setFormError("");
    setShowForm(true);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const makeAddress = (prefix = "") => {
    const field = (name) => form[`${prefix}${name}`].trim();

    return {
      street: field("Street"),
      city: field("City"),
      state: field("State"),
      postalCode: field("PostalCode"),
      country: field("Country"),
    };
  };

  const buildPayload = () => {
    const common = {
      name: form.name.trim(),
      contactPerson: form.contactPerson.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
      taxNumber: form.taxNumber.trim(),
      notes: form.notes.trim(),
    };

    if (isSupplier) {
      return {
        ...common,
        website: form.website.trim(),
        address: makeAddress(),
      };
    }

    const displayedCreditLimit = Number(form.creditLimit);
    const creditLimitMinorUnits = Math.round(displayedCreditLimit * 100);
    const paymentTermsDays = Number(form.paymentTermsDays);

    if (
      !Number.isFinite(displayedCreditLimit) ||
      displayedCreditLimit < 0 ||
      !Number.isSafeInteger(creditLimitMinorUnits)
    ) {
      throw new Error("Enter a valid customer credit limit.");
    }

    if (
      !Number.isInteger(paymentTermsDays) ||
      paymentTermsDays < 0 ||
      paymentTermsDays > 365
    ) {
      throw new Error("Payment terms must be between 0 and 365 days.");
    }

    return {
      ...common,
      creditLimit: creditLimitMinorUnits,
      paymentTermsDays,
      billingAddress: makeAddress("billing"),
      shippingAddress: makeAddress("shipping"),
    };
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    try {
      const payload = buildPayload();

      if (editingRecord) {
        await updateMutation({
          id: editingRecord._id,
          ...payload,
        }).unwrap();
      } else {
        await createMutation(payload).unwrap();
      }

      setShowForm(false);
      setEditingRecord(null);
      setForm(emptyForm);
    } catch (error) {
      setFormError(
        typeof error?.message === "string"
          ? error.message
          : getErrorMessage(error),
      );
    }
  };

  const handleArchive = async (record) => {
    const confirmed = window.confirm(
      `Archive ${resourceName.toLowerCase()} "${record.name}"?`,
    );

    if (!confirmed) return;

    try {
      await archiveMutation(record._id).unwrap();
    } catch (error) {
      window.alert(getErrorMessage(error));
    }
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingRecord(null);
    setForm(emptyForm);
    setFormError("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {resourceName}s
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage your organization's {resourceName.toLowerCase()} records.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-700"
        >
          + Add {resourceName}
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder={`Search ${resourceName.toLowerCase()}s...`}
          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />

        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        >
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="archived">Archived</option>
          <option value="all">All statuses</option>
        </select>
      </div>

      {activeQuery.isLoading && (
        <div className="rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500 dark:border-slate-700">
          Loading {resourceName.toLowerCase()}s...
        </div>
      )}

      {activeQuery.isError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {getErrorMessage(activeQuery.error)}
          <button
            type="button"
            onClick={() => activeQuery.refetch()}
            className="ml-3 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {!activeQuery.isLoading && !activeQuery.isError && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-4">Name</th>
                  <th className="px-5 py-4">Contact</th>
                  <th className="px-5 py-4">Email</th>
                  <th className="px-5 py-4">Phone</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {records.map((record) => (
                  <tr
                    key={record._id}
                    className="text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/50"
                  >
                    <td className="px-5 py-4 font-medium text-slate-900 dark:text-white">
                      {record.name}
                    </td>
                    <td className="px-5 py-4">{record.contactPerson || "—"}</td>
                    <td className="px-5 py-4">{record.email || "—"}</td>
                    <td className="px-5 py-4">{record.phone || "—"}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          record.status === "active"
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                            : record.status === "inactive"
                              ? "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex justify-end gap-3">
                        {record.status !== "archived" && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditForm(record)}
                              className="font-medium text-cyan-700 hover:underline dark:text-cyan-400"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={isArchiving}
                              onClick={() => handleArchive(record)}
                              className="font-medium text-red-600 hover:underline disabled:opacity-50 dark:text-red-400"
                            >
                              Archive
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {records.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-12 text-center text-slate-500 dark:text-slate-400"
                    >
                      No {resourceName.toLowerCase()} records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col justify-between gap-3 border-t border-slate-200 px-5 py-4 text-sm dark:border-slate-700 sm:flex-row sm:items-center">
            <p className="text-slate-500 dark:text-slate-400">
              {pagination.total ?? 0} total records
            </p>

            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={page <= 1 || activeQuery.isFetching}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border border-slate-200 px-3 py-2 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700"
              >
                Previous
              </button>

              <span className="text-slate-600 dark:text-slate-300">
                Page {pagination.page ?? page} of {pagination.totalPages ?? 0}
              </span>

              <button
                type="button"
                disabled={!pagination.hasNextPage || activeQuery.isFetching}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-slate-200 px-3 py-2 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/60 p-4 sm:items-center">
          <div className="my-6 w-full max-w-3xl rounded-2xl bg-white shadow-2xl dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-700">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {editingRecord ? "Edit" : "Add"} {resourceName}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Enter the details below.
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg px-3 py-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 p-6">
              <section className="space-y-4">
                <SectionTitle>Basic information</SectionTitle>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Name"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    required
                    placeholder={`${resourceName} name`}
                  />
                  <Field
                    label="Contact person"
                    name="contactPerson"
                    value={form.contactPerson}
                    onChange={handleChange}
                    placeholder="Contact person's name"
                  />
                  <Field
                    label="Email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="contact@example.com"
                  />
                  <Field
                    label="Phone"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Phone number"
                  />
                  <Field
                    label="Tax number"
                    name="taxNumber"
                    value={form.taxNumber}
                    onChange={handleChange}
                    placeholder="Tax registration number"
                  />

                  {isSupplier && (
                    <Field
                      label="Website"
                      name="website"
                      value={form.website}
                      onChange={handleChange}
                      placeholder="https://example.com"
                    />
                  )}
                </div>
              </section>

              {isSupplier ? (
                <section className="space-y-4">
                  <SectionTitle>Business address</SectionTitle>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label="Street"
                      name="street"
                      value={form.street}
                      onChange={handleChange}
                    />
                    <Field
                      label="City"
                      name="city"
                      value={form.city}
                      onChange={handleChange}
                    />
                    <Field
                      label="State"
                      name="state"
                      value={form.state}
                      onChange={handleChange}
                    />
                    <Field
                      label="Postal code"
                      name="postalCode"
                      value={form.postalCode}
                      onChange={handleChange}
                    />
                    <Field
                      label="Country"
                      name="country"
                      value={form.country}
                      onChange={handleChange}
                    />
                  </div>
                </section>
              ) : (
                <>
                  <section className="space-y-4">
                    <SectionTitle>Billing address</SectionTitle>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field
                        label="Street"
                        name="billingStreet"
                        value={form.billingStreet}
                        onChange={handleChange}
                      />
                      <Field
                        label="City"
                        name="billingCity"
                        value={form.billingCity}
                        onChange={handleChange}
                      />
                      <Field
                        label="State"
                        name="billingState"
                        value={form.billingState}
                        onChange={handleChange}
                      />
                      <Field
                        label="Postal code"
                        name="billingPostalCode"
                        value={form.billingPostalCode}
                        onChange={handleChange}
                      />
                      <Field
                        label="Country"
                        name="billingCountry"
                        value={form.billingCountry}
                        onChange={handleChange}
                      />
                    </div>
                  </section>

                  <section className="space-y-4">
                    <SectionTitle>Shipping address</SectionTitle>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field
                        label="Street"
                        name="shippingStreet"
                        value={form.shippingStreet}
                        onChange={handleChange}
                      />
                      <Field
                        label="City"
                        name="shippingCity"
                        value={form.shippingCity}
                        onChange={handleChange}
                      />
                      <Field
                        label="State"
                        name="shippingState"
                        value={form.shippingState}
                        onChange={handleChange}
                      />
                      <Field
                        label="Postal code"
                        name="shippingPostalCode"
                        value={form.shippingPostalCode}
                        onChange={handleChange}
                      />
                      <Field
                        label="Country"
                        name="shippingCountry"
                        value={form.shippingCountry}
                        onChange={handleChange}
                      />
                    </div>
                  </section>

                  <section className="space-y-4">
                    <SectionTitle>Credit and payment terms</SectionTitle>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field
                        label="Credit limit"
                        name="creditLimit"
                        type="number"
                        min="0"
                        value={form.creditLimit}
                        onChange={handleChange}
                      />
                      <Field
                        label="Payment terms (days)"
                        name="paymentTermsDays"
                        type="number"
                        min="0"
                        max="365"
                        value={form.paymentTermsDays}
                        onChange={handleChange}
                      />
                    </div>
                    <p className="text-xs text-slate-500">
                      Credit limit is displayed in your organization's currency.
                      It is converted to minor currency units before submission.
                    </p>
                  </section>
                </>
              )}

              <section className="space-y-2">
                <SectionTitle>Notes</SectionTitle>
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  rows={3}
                  maxLength={2000}
                  placeholder="Additional notes..."
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </section>

              {formError && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-700">
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium dark:border-slate-700 dark:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-lg bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSaving
                    ? "Saving..."
                    : editingRecord
                      ? "Save changes"
                      : `Create ${resourceName}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
