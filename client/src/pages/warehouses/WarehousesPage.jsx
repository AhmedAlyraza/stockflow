
import { useState } from "react";
import {
  useGetWarehousesQuery,
  useCreateWarehouseMutation,
  useUpdateWarehouseMutation,
  useArchiveWarehouseMutation,
  useSetDefaultWarehouseMutation,
} from "../../features/inventory/warehouseInventoryApi";

const emptyForm = {
  name: "",
  code: "",
  description: "",
  contactName: "",
  contactPhone: "",
};

function getPayload(response) {
  return response?.data?.data ?? response?.data ?? response ?? {};
}

function getErrorMessage(error) {
  return (
    error?.data?.message ||
    error?.data?.error ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}

export default function WarehousesPage() {
  const [form, setForm] = useState(emptyForm);
  const [editingWarehouse, setEditingWarehouse] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetWarehousesQuery({
    page: 1,
    limit: 100,
  });

  const [createWarehouse, { isLoading: isCreating }] =
    useCreateWarehouseMutation();

  const [updateWarehouse, { isLoading: isUpdating }] =
    useUpdateWarehouseMutation();

  const [archiveWarehouse, { isLoading: isArchiving }] =
    useArchiveWarehouseMutation();

  const [setDefaultWarehouse, { isLoading: isSettingDefault }] =
    useSetDefaultWarehouseMutation();

  const payload = getPayload(data);
  const warehouses = payload.warehouses ?? [];

  const busy =
    isCreating || isUpdating || isArchiving || isSettingDefault;

  function openCreateForm() {
    setEditingWarehouse(null);
    setForm(emptyForm);
    setErrorMessage("");
    setSuccessMessage("");
    setShowForm(true);
  }

  function openEditForm(warehouse) {
    setEditingWarehouse(warehouse);

    setForm({
      name: warehouse.name ?? "",
      code: warehouse.code ?? "",
      description: warehouse.description ?? "",
      contactName: warehouse.contactName ?? "",
      contactPhone: warehouse.contactPhone ?? "",
    });

    setErrorMessage("");
    setSuccessMessage("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingWarehouse(null);
    setForm(emptyForm);
    setErrorMessage("");
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: name === "code" ? value.toUpperCase() : value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const body = {
      name: form.name.trim(),
      code: form.code.trim().toUpperCase(),
      description: form.description.trim(),
      contactName: form.contactName.trim(),
      contactPhone: form.contactPhone.trim(),
    };

    if (!body.name || !body.code) {
      setErrorMessage("Warehouse name and code are required.");
      return;
    }

    try {
      if (editingWarehouse) {
        await updateWarehouse({
          warehouseId: editingWarehouse._id,
          ...body,
        }).unwrap();

        setSuccessMessage("Warehouse updated successfully.");
      } else {
        await createWarehouse(body).unwrap();
        setSuccessMessage("Warehouse created successfully.");
      }

      closeForm();
      refetch();
    } catch (err) {
      setErrorMessage(getErrorMessage(err));
    }
  }

  async function handleSetDefault(warehouse) {
    if (warehouse.isDefault) return;

    const confirmed = window.confirm(
      `Set "${warehouse.name}" as the default warehouse?`,
    );

    if (!confirmed) return;

    setErrorMessage("");
    setSuccessMessage("");

    try {
      await setDefaultWarehouse(warehouse._id).unwrap();
      setSuccessMessage("Default warehouse updated.");
      refetch();
    } catch (err) {
      setErrorMessage(getErrorMessage(err));
    }
  }

  async function handleArchive(warehouse) {
    const confirmed = window.confirm(
      `Archive "${warehouse.name}"? Warehouses with remaining stock cannot be archived.`,
    );

    if (!confirmed) return;

    setErrorMessage("");
    setSuccessMessage("");

    try {
      await archiveWarehouse(warehouse._id).unwrap();
      setSuccessMessage("Warehouse archived successfully.");
      refetch();
    } catch (err) {
      setErrorMessage(getErrorMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Warehouses
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage storage locations and warehouse settings.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700"
        >
          + Add Warehouse
        </button>
      </div>

      {errorMessage && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300">
          {successMessage}
        </div>
      )}

      {isError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {getErrorMessage(error)}
          <button
            type="button"
            onClick={refetch}
            className="ml-2 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Total warehouses
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
            {warehouses.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Active warehouses
          </p>
          <p className="mt-2 text-3xl font-bold text-green-600">
            {warehouses.filter((item) => item.status === "active").length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:col-span-2 lg:col-span-1">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Default warehouse
          </p>
          <p className="mt-2 truncate text-xl font-bold text-cyan-600">
            {warehouses.find((item) => item.isDefault)?.name ?? "Not assigned"}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="font-semibold text-slate-900 dark:text-white">
            Warehouse list
          </h2>
        </div>

        {isLoading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading warehouses...
          </div>
        ) : warehouses.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-medium text-slate-700 dark:text-slate-200">
              No warehouses found
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Create your first warehouse to start managing stock.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Warehouse</th>
                  <th className="px-5 py-3">Code</th>
                  <th className="px-5 py-3">Contact</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Default</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {warehouses.map((warehouse) => (
                  <tr key={warehouse._id}>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {warehouse.name}
                      </p>
                      <p className="mt-1 max-w-xs truncate text-xs text-slate-500">
                        {warehouse.description || "No description"}
                      </p>
                    </td>

                    <td className="px-5 py-4 font-mono text-slate-600 dark:text-slate-300">
                      {warehouse.code}
                    </td>

                    <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                      {warehouse.contactName || "—"}
                      {warehouse.contactPhone && (
                        <p className="mt-1 text-xs text-slate-500">
                          {warehouse.contactPhone}
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          warehouse.status === "active"
                            ? "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300"
                            : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {warehouse.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      {warehouse.isDefault ? (
                        <span className="font-semibold text-cyan-600">
                          Default
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => openEditForm(warehouse)}
                          disabled={busy || warehouse.status === "archived"}
                          className="font-medium text-cyan-600 hover:text-cyan-700 disabled:opacity-40"
                        >
                          Edit
                        </button>

                        {!warehouse.isDefault &&
                          warehouse.status === "active" && (
                            <button
                              type="button"
                              onClick={() => handleSetDefault(warehouse)}
                              disabled={busy}
                              className="font-medium text-slate-600 hover:text-slate-900 disabled:opacity-40 dark:text-slate-300"
                            >
                              Set default
                            </button>
                          )}

                        {warehouse.status !== "archived" && (
                          <button
                            type="button"
                            onClick={() => handleArchive(warehouse)}
                            disabled={busy}
                            className="font-medium text-red-600 hover:text-red-700 disabled:opacity-40"
                          >
                            Archive
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-lg rounded-xl bg-white p-6 shadow-xl dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingWarehouse ? "Edit warehouse" : "Create warehouse"}
              </h2>

              <button
                type="button"
                onClick={closeForm}
                className="text-2xl text-slate-400 hover:text-slate-700 dark:hover:text-white"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Warehouse name *
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  minLength={2}
                  maxLength={100}
                  placeholder="Main warehouse"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Warehouse code *
                </label>
                <input
                  name="code"
                  value={form.code}
                  onChange={handleChange}
                  required
                  minLength={2}
                  maxLength={20}
                  placeholder="WH-001"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm uppercase outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Description
                </label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows={3}
                  maxLength={500}
                  placeholder="Warehouse description..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Contact name
                  </label>
                  <input
                    name="contactName"
                    value={form.contactName}
                    onChange={handleChange}
                    maxLength={100}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Contact phone
                  </label>
                  <input
                    name="contactPhone"
                    value={form.contactPhone}
                    onChange={handleChange}
                    maxLength={30}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              {errorMessage && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
                  {errorMessage}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={busy}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg bg-cyan-600 px-5 py-2 text-sm font-semibold text-white hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {busy
                    ? "Saving..."
                    : editingWarehouse
                      ? "Save changes"
                      : "Create warehouse"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
