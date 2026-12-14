
import { useRef, useState } from "react";
import { useGetProductsQuery } from "../../features/catalog/catalogApi";
import {
  useGetWarehousesQuery,
  useAdjustStockMutation,
} from "../../features/inventory/warehouseInventoryApi";

const initialForm = {
  warehouseId: "",
  productId: "",
  direction: "in",
  quantity: "",
  reason: "",
};

function getPayload(response) {
  return response?.data?.data ?? response?.data ?? response ?? {};
}

function getErrorMessage(error) {
  return (
    error?.data?.message ||
    error?.data?.error ||
    error?.message ||
    "Unable to adjust stock. Please try again."
  );
}

export default function StockAdjustmentPage() {
  const [form, setForm] = useState(initialForm);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Reuse the same key if the request fails and the user retries.
  const idempotencyKeyRef = useRef(null);

  const { data: productsResponse, isLoading: productsLoading } =
    useGetProductsQuery({ page: 1, limit: 100, status: "active" });

  const { data: warehousesResponse, isLoading: warehousesLoading } =
    useGetWarehousesQuery({ page: 1, limit: 100, status: "active" });

  const [adjustStock, { isLoading: isSubmitting }] =
    useAdjustStockMutation();

  const productsPayload = getPayload(productsResponse);
  const warehousesPayload = getPayload(warehousesResponse);

  const products = productsPayload.products ?? [];
  const warehouses = warehousesPayload.warehouses ?? [];

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrorMessage("");
    setSuccessMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    const quantity = Number(form.quantity);

    if (!form.warehouseId || !form.productId) {
      setErrorMessage("Please select a warehouse and product.");
      return;
    }

    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      setErrorMessage("Quantity must be a positive whole number.");
      return;
    }

    if (form.reason.trim().length < 3) {
      setErrorMessage("Please provide a reason of at least 3 characters.");
      return;
    }

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = crypto.randomUUID();
    }

    try {
      await adjustStock({
        warehouseId: form.warehouseId,
        productId: form.productId,
        direction: form.direction,
        quantity,
        reason: form.reason.trim(),
        idempotencyKey: idempotencyKeyRef.current,
      }).unwrap();

      setSuccessMessage(
        `Stock ${form.direction === "in" ? "increased" : "decreased"} successfully.`,
      );

      setForm(initialForm);
      idempotencyKeyRef.current = null;
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
  }

  const isLoading = productsLoading || warehousesLoading;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Stock Adjustment
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Record a manual increase or decrease in warehouse stock.
        </p>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
        <strong>Important:</strong> Only adjust stock for verified physical
        inventory changes. Every adjustment creates a permanent stock
        movement record.
      </div>

      {successMessage && (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300"
        >
          {successMessage}
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
        >
          {errorMessage}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div>
          <label
            htmlFor="adjustment-warehouse"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Warehouse *
          </label>

          <select
            id="adjustment-warehouse"
            name="warehouseId"
            value={form.warehouseId}
            onChange={handleChange}
            required
            disabled={isLoading || isSubmitting}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          >
            <option value="">
              {warehousesLoading ? "Loading warehouses..." : "Select warehouse"}
            </option>

            {warehouses.map((warehouse) => (
              <option key={warehouse._id} value={warehouse._id}>
                {warehouse.name} ({warehouse.code})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="adjustment-product"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Product *
          </label>

          <select
            id="adjustment-product"
            name="productId"
            value={form.productId}
            onChange={handleChange}
            required
            disabled={isLoading || isSubmitting}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          >
            <option value="">
              {productsLoading ? "Loading products..." : "Select product"}
            </option>

            {products.map((product) => (
              <option key={product._id} value={product._id}>
                {product.name} {product.sku ? `(${product.sku})` : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Adjustment type *
          </label>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                setForm((previous) => ({ ...previous, direction: "in" }));
                setErrorMessage("");
              }}
              className={`rounded-lg border p-4 text-left transition ${
                form.direction === "in"
                  ? "border-green-500 bg-green-50 text-green-700 dark:bg-green-950/30 dark:text-green-300"
                  : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
              }`}
            >
              <span className="block text-lg font-bold">+ Stock In</span>
              <span className="mt-1 block text-xs">
                Increase physical stock
              </span>
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                setForm((previous) => ({ ...previous, direction: "out" }));
                setErrorMessage("");
              }}
              className={`rounded-lg border p-4 text-left transition ${
                form.direction === "out"
                  ? "border-red-500 bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300"
                  : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
              }`}
            >
              <span className="block text-lg font-bold">− Stock Out</span>
              <span className="mt-1 block text-xs">
                Decrease physical stock
              </span>
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="adjustment-quantity"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Quantity *
          </label>

          <input
            id="adjustment-quantity"
            name="quantity"
            type="number"
            min="1"
            step="1"
            max={Number.MAX_SAFE_INTEGER}
            value={form.quantity}
            onChange={handleChange}
            required
            placeholder="Enter quantity"
            disabled={isSubmitting}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div>
          <label
            htmlFor="adjustment-reason"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Reason *
          </label>

          <textarea
            id="adjustment-reason"
            name="reason"
            value={form.reason}
            onChange={handleChange}
            required
            minLength={3}
            maxLength={500}
            rows={4}
            placeholder="Example: Physical stock count correction"
            disabled={isSubmitting}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div className="flex justify-end border-t border-slate-200 pt-5 dark:border-slate-800">
          <button
            type="submit"
            disabled={isSubmitting || isLoading}
            className="rounded-lg bg-cyan-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? "Processing..." : "Submit adjustment"}
          </button>
        </div>
      </form>
    </div>
  );
}
