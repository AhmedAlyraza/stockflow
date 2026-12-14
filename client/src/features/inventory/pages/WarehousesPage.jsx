
import { useMemo, useState } from "react";
import {
  useGetWarehousesQuery,
  useCreateWarehouseMutation,
  useUpdateWarehouseMutation,
  useSetDefaultWarehouseMutation,
  useArchiveWarehouseMutation,
} from "../inventoryApi";
import { getErrorMessage, getResponseData } from "../inventory.utils";

const initialForm = {
  name: "",
  code: "",
  description: "",
  contactName: "",
  contactPhone: "",
};

export default function WarehousesPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("active");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [formError, setFormError] = useState("");

  const params = useMemo(
    () => ({
      search: search.trim() || undefined,
      status: status || undefined,
      page: 1,
      limit: 50,
    }),
    [search, status]
  );

  const {
    data: response,
    isLoading,
    isFetching,
    error,
  } = useGetWarehousesQuery(params);

  const [createWarehouse, createState] = useCreateWarehouseMutation();
  const [updateWarehouse, updateState] = useUpdateWarehouseMutation();
  const [setDefaultWarehouse] = useSetDefaultWarehouseMutation();
  const [archiveWarehouse] = useArchiveWarehouseMutation();

  const data = getResponseData(response);
  const warehouses = data.warehouses || [];

  function openCreateForm() {
    setEditing(null);
    setForm(initialForm);
    setFormError("");
    setShowForm(true);
  }

  function openEditForm(warehouse) {
    setEditing(warehouse);
    setForm({
      name: warehouse.name || "",
      code: warehouse.code || "",
      description: warehouse.description || "",
      contactName: warehouse.contactName || "",
      contactPhone: warehouse.contactPhone || "",
    });
    setFormError("");
    setShowForm(true);
  }

  function updateField(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    try {
      if (editing) {
        await updateWarehouse({
          id: editing._id,
          ...form,
        }).unwrap();
      } else {
        await createWarehouse(form).unwrap();
      }

      setShowForm(false);
      setEditing(null);
      setForm(initialForm);
    } catch (err) {
      setFormError(getErrorMessage(err));
    }
  }

  async function handleSetDefault(warehouse) {
    if (warehouse.isDefault) return;

    if (!window.confirm(`Set "${warehouse.name}" as the default warehouse?`)) {
      return;
    }

    try {
      await setDefaultWarehouse(warehouse._id).unwrap();
    } catch (err) {
      window.alert(getErrorMessage(err));
    }
  }

  async function handleArchive(warehouse) {
    if (
      !window.confirm(
        `Archive "${warehouse.name}"? The backend will prevent archiving if it still contains stock.`
      )
    ) {
      return;
    }

    try {
      await archiveWarehouse(warehouse._id).unwrap();
    } catch (err) {
      window.alert(getErrorMessage(err));
    }
  }

  const saving = createState.isLoading || updateState.isLoading;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Warehouses
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage storage locations for your organization.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700"
        >
          + Add warehouse
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search warehouses..."
          className="min-w-56 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-900"
        />

        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {isLoading && <p className="text-sm text-slate-500">Loading warehouses...</p>}
      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {getErrorMessage(error)}
        </p>
      )}

      {!isLoading && !error && warehouses.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center dark:border-slate-700">
          <h2 className="font-semibold text-slate-800 dark:text-white">
            No warehouses found
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Create a warehouse to start managing inventory.
          </p>
        </div>
      )}

      {warehouses.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-300">
              <tr>
                <th className="px-4 py-3">Warehouse</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Default</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {warehouses.map((warehouse) => (
                <tr key={warehouse._id}>
                  <td className="px-4 py-4 font-medium text-slate-900 dark:text-white">
                    {warehouse.name}
                    {warehouse.description && (
                      <p className="mt-1 text-xs font-normal text-slate-500">
                        {warehouse.description}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-4 text-slate-600 dark:text-slate-300">
                    {warehouse.code}
                  </td>
                  <td className="px-4 py-4">
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs dark:bg-slate-800">
                      {warehouse.status}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    {warehouse.isDefault ? (
                      <span className="font-medium text-cyan-600">Default</span>
                    ) : (
                      <button
                        onClick={() => handleSetDefault(warehouse)}
                        className="text-cyan-700 hover:underline dark:text-cyan-400"
                      >
                        Set default
                      </button>
                    )}
                  </td>
                  <td className="space-x-3 px-4 py-4 text-right">
                    <button
                      onClick={() => openEditForm(warehouse)}
                      className="font-medium text-cyan-700 hover:underline dark:text-cyan-400"
                    >
                      Edit
                    </button>
                    {warehouse.status !== "archived" && (
                      <button
                        onClick={() => handleArchive(warehouse)}
                        className="font-medium text-red-600 hover:underline"
                      >
                        Archive
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isFetching && !isLoading && (
        <p className="text-xs text-slate-400">Updating results...</p>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg space-y-4 rounded-xl bg-white p-6 shadow-xl dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editing ? "Edit warehouse" : "Create warehouse"}
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-slate-500"
              >
                ✕
              </button>
            </div>

            {[
              ["name", "Warehouse name", true],
              ["code", "Warehouse code", true],
              ["description", "Description", false],
              ["contactName", "Contact name", false],
              ["contactPhone", "Contact phone", false],
            ].map(([name, label, required]) => (
              <label key={name} className="block space-y-1">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {label}
                </span>
                <input
                  name={name}
                  value={form[name]}
                  onChange={updateField}
                  required={required}
                  maxLength={name === "description" ? 500 : 100}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950"
                />
              </label>
            ))}

            {formError && (
              <p className="text-sm text-red-600">{formError}</p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {saving ? "Saving..." : editing ? "Save changes" : "Create"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
