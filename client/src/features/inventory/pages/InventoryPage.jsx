
import { useMemo, useState } from "react";
import {
  useGetInventoryQuery,
  useGetInventorySummaryQuery,
  useGetWarehousesQuery,
  useAdjustStockMutation,
} from "../inventoryApi";
import {
  createIdempotencyKey,
  formatQuantity,
  getErrorMessage,
  getResponseData,
  getStockStatus,
} from "../inventory.utils";

const initialAdjustment = {
  warehouseId: "",
  productId: "",
  direction: "in",
  quantity: "",
  reason: "",
};

function StatCard({ title, value, description }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <p className="text-sm text-slate-500">{title}</p>
      <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
        {formatQuantity(value)}
      </p>
      <p className="mt-1 text-xs text-slate-400">{description}</p>
    </div>
  );
}

export default function InventoryPage() {
  const [search, setSearch] = useState("");
  const [warehouseId, setWarehouseId] = useState("");
  const [stockStatus, setStockStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [showAdjustment, setShowAdjustment] = useState(false);
  const [adjustment, setAdjustment] = useState(initialAdjustment);
  const [adjustmentError, setAdjustmentError] = useState("");

  const params = useMemo(
    () => ({
      search: search.trim() || undefined,
      warehouseId: warehouseId || undefined,
      stockStatus: stockStatus === "all" ? undefined : stockStatus,
      page,
      limit: 10,
    }),
    [search, warehouseId, stockStatus, page]
  );

  const summaryParams = useMemo(
    () => ({ warehouseId: warehouseId || undefined }),
    [warehouseId]
  );

  const {
    data: inventoryResponse,
    isLoading,
    error,
  } = useGetInventoryQuery(params);

  const {
    data: summaryResponse,
    isLoading: summaryLoading,
  } = useGetInventorySummaryQuery(summaryParams);

  const { data: warehouseResponse } = useGetWarehousesQuery({
    status: "active",
    page: 1,
    limit: 100,
  });

  const [adjustStock, adjustmentState] = useAdjustStockMutation();

  const inventoryData = getResponseData(inventoryResponse);
  const summaryData = getResponseData(summaryResponse);
  const warehouseData = getResponseData(warehouseResponse);

  const inventory = inventoryData.inventory || [];
  const pagination = inventoryData.pagination || {};
  const summary = summaryData.summary || summaryData;
  const warehouses = warehouseData.warehouses || [];

  function changeFilter(callback, value) {
    callback(value);
    setPage(1);
  }

  function openAdjustment(item = null) {
    setAdjustment({
      ...initialAdjustment,
      warehouseId: item?.warehouseId?._id || item?.warehouse?._id || "",
      productId: item?.productId?._id || item?.product?._id || "",
    });
    setAdjustmentError("");
    setShowAdjustment(true);
  }

  async function submitAdjustment(event) {
    event.preventDefault();
    setAdjustmentError("");

    const quantity = Number(adjustment.quantity);

    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      setAdjustmentError("Enter a valid positive whole-number quantity.");
      return;
    }

    if (!adjustment.warehouseId || !adjustment.productId) {
      setAdjustmentError("Select a warehouse and product.");
      return;
    }

    if (adjustment.reason.trim().length < 3) {
      setAdjustmentError("Please provide a reason of at least 3 characters.");
      return;
    }

    try {
      await adjustStock({
        ...adjustment,
        quantity,
        reason: adjustment.reason.trim(),
        idempotencyKey: createIdempotencyKey(),
      }).unwrap();

      setShowAdjustment(false);
      setAdjustment(initialAdjustment);
    } catch (err) {
      setAdjustmentError(getErrorMessage(err));
    }
  }

  const totalPages = Number(pagination.totalPages || 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Inventory
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor stock levels across your warehouses.
          </p>
        </div>

        <button
          onClick={() => openAdjustment()}
          className="rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700"
        >
          + Adjust stock
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Inventory records"
          value={summary.totalItems ?? summary.totalRecords ?? 0}
          description="Product and warehouse combinations"
        />
        <StatCard
          title="Quantity on hand"
          value={summary.totalQuantityOnHand ?? summary.totalOnHand ?? 0}
          description="Physical stock"
        />
        <StatCard
          title="Reserved quantity"
          value={summary.totalQuantityReserved ?? summary.totalReserved ?? 0}
          description="Stock reserved for orders"
        />
        <StatCard
          title="Available quantity"
          value={summary.totalQuantityAvailable ?? summary.totalAvailable ?? 0}
          description="Stock available to sell"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/30">
          <p className="text-sm text-amber-800 dark:text-amber-300">
            Low-stock records
          </p>
          <p className="mt-1 text-2xl font-bold text-amber-900 dark:text-amber-200">
            {formatQuantity(summary.lowStockCount)}
          </p>
        </div>
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30">
          <p className="text-sm text-red-800 dark:text-red-300">
            Out-of-stock records
          </p>
          <p className="mt-1 text-2xl font-bold text-red-900 dark:text-red-200">
            {formatQuantity(summary.outOfStockCount)}
          </p>
        </div>
      </div>

      {summaryLoading && (
        <p className="text-xs text-slate-400">Loading stock summary...</p>
      )}

      <div className="flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(event) =>
            changeFilter(setSearch, event.target.value)
          }
          placeholder="Search product..."
          className="min-w-48 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        />

        <select
          value={warehouseId}
          onChange={(event) =>
            changeFilter(setWarehouseId, event.target.value)
          }
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="">All warehouses</option>
          {warehouses.map((warehouse) => (
            <option key={warehouse._id} value={warehouse._id}>
              {warehouse.name}
            </option>
          ))}
        </select>

        <select
          value={stockStatus}
          onChange={(event) =>
            changeFilter(setStockStatus, event.target.value)
          }
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="all">All stock</option>
          <option value="in_stock">In stock</option>
          <option value="low_stock">Low stock</option>
          <option value="out_of_stock">Out of stock</option>
        </select>
      </div>

      {isLoading && <p className="text-sm text-slate-500">Loading inventory...</p>}

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {getErrorMessage(error)}
        </p>
      )}

      {!isLoading && !error && inventory.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center dark:border-slate-700">
          <h2 className="font-semibold text-slate-800 dark:text-white">
            No inventory records found
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Create products and warehouses, then add stock using an adjustment.
          </p>
        </div>
      )}

      {inventory.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-300">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Warehouse</th>
                <th className="px-4 py-3">On hand</th>
                <th className="px-4 py-3">Reserved</th>
                <th className="px-4 py-3">Available</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {inventory.map((item) => {
                const product = item.productId || item.product || {};
                const warehouse = item.warehouseId || item.warehouse || {};
                const available =
                  item.quantityAvailable ??
                  Number(item.quantityOnHand || 0) -
                    Number(item.quantityReserved || 0);
                const stockStatusText = getStockStatus(item);

                return (
                  <tr key={item._id}>
                    <td className="px-4 py-4 font-medium text-slate-900 dark:text-white">
                      {product.name || "Unknown product"}
                      <p className="mt-1 text-xs font-normal text-slate-500">
                        {product.sku || ""}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-slate-600 dark:text-slate-300">
                      {warehouse.name || "Unknown warehouse"}
                    </td>
                    <td className="px-4 py-4">
                      {formatQuantity(item.quantityOnHand)}
                    </td>
                    <td className="px-4 py-4">
                      {formatQuantity(item.quantityReserved)}
                    </td>
                    <td className="px-4 py-4 font-semibold">
                      {formatQuantity(available)}
                    </td>
                    <td className="px-4 py-4">
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs dark:bg-slate-800">
                        {stockStatusText}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <button
                        onClick={() => openAdjustment(item)}
                        className="font-medium text-cyan-700 hover:underline dark:text-cyan-400"
                      >
                        Adjust
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {inventory.length > 0 && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-slate-500">
            Page {pagination.page || page} of {totalPages}
          </p>
          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-40 dark:border-slate-700"
            >
              Previous
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-40 dark:border-slate-700"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {showAdjustment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={submitAdjustment}
            className="w-full max-w-lg space-y-4 rounded-xl bg-white p-6 shadow-xl dark:bg-slate-900"
          >
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Stock adjustment
            </h2>

            <label className="block space-y-1">
              <span className="text-sm font-medium">Warehouse</span>
              <select
                value={adjustment.warehouseId}
                onChange={(event) =>
                  setAdjustment((current) => ({
                    ...current,
                    warehouseId: event.target.value,
                  }))
                }
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="">Select warehouse</option>
                {warehouses.map((warehouse) => (
                  <option key={warehouse._id} value={warehouse._id}>
                    {warehouse.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-sm font-medium">Product ID</span>
              <input
                value={adjustment.productId}
                onChange={(event) =>
                  setAdjustment((current) => ({
                    ...current,
                    productId: event.target.value,
                  }))
                }
                required
                placeholder="Paste product ID"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <span className="text-xs text-slate-500">
                When adjusting from a stock row, this is filled automatically.
              </span>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-sm font-medium">Direction</span>
                <select
                  value={adjustment.direction}
                  onChange={(event) =>
                    setAdjustment((current) => ({
                      ...current,
                      direction: event.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="in">Stock in</option>
                  <option value="out">Stock out</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-sm font-medium">Quantity</span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={adjustment.quantity}
                  onChange={(event) =>
                    setAdjustment((current) => ({
                      ...current,
                      quantity: event.target.value,
                    }))
                  }
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-sm font-medium">Reason</span>
              <textarea
                value={adjustment.reason}
                onChange={(event) =>
                  setAdjustment((current) => ({
                    ...current,
                    reason: event.target.value,
                  }))
                }
                required
                minLength={3}
                maxLength={500}
                rows={3}
                placeholder="Explain why stock is being adjusted..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </label>

            {adjustmentError && (
              <p className="text-sm text-red-600">{adjustmentError}</p>
            )}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowAdjustment(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={adjustmentState.isLoading}
                className="rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {adjustmentState.isLoading ? "Saving..." : "Save adjustment"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
