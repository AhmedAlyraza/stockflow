
import { useState } from "react";
import {
  useGetInventoryQuery,
  useGetInventorySummaryQuery,
  useGetWarehousesQuery,
} from "../../features/inventory/warehouseInventoryApi";

const initialFilters = {
  search: "",
  warehouseId: "",
  stockStatus: "all",
};

function getPayload(response) {
  return response?.data?.data ?? response?.data ?? response ?? {};
}

function getErrorMessage(error) {
  return (
    error?.data?.message ||
    error?.data?.error ||
    error?.message ||
    "Unable to load inventory."
  );
}

function formatNumber(value) {
  return new Intl.NumberFormat().format(value ?? 0);
}

function getStatus(item) {
  if (item.quantityAvailable <= 0) return "Out of stock";
  if (
    item.isLowStock ||
    item.quantityAvailable <= (item.reorderLevel ?? 0)
  ) {
    return "Low stock";
  }
  return "In stock";
}

function StatusBadge({ status }) {
  const styles = {
    "In stock":
      "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
    "Low stock":
      "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
    "Out of stock":
      "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
  };

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
        styles[status] ?? "bg-slate-100 text-slate-600"
      }`}
    >
      {status}
    </span>
  );
}

function SummaryCard({ title, value, description, accent }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
        {title}
      </p>
      <p className={`mt-2 text-3xl font-bold ${accent}`}>
        {formatNumber(value)}
      </p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        {description}
      </p>
    </div>
  );
}

export default function InventoryPage() {
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const limit = 10;

  const queryParams = {
    page,
    limit,
    ...(filters.search.trim()
      ? { search: filters.search.trim() }
      : {}),
    ...(filters.warehouseId
      ? { warehouseId: filters.warehouseId }
      : {}),
    ...(filters.stockStatus !== "all"
      ? { stockStatus: filters.stockStatus }
      : {}),
  };

  const {
    data: inventoryResponse,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetInventoryQuery(queryParams);

  const {
    data: summaryResponse,
    isLoading: summaryLoading,
  } = useGetInventorySummaryQuery(
    filters.warehouseId
      ? { warehouseId: filters.warehouseId }
      : {},
  );

  const {
    data: warehousesResponse,
  } = useGetWarehousesQuery({
    page: 1,
    limit: 100,
    status: "active",
  });

  const inventoryPayload = getPayload(inventoryResponse);
  const summary = getPayload(summaryResponse);
  const warehousePayload = getPayload(warehousesResponse);

  const inventory = inventoryPayload.inventory ?? [];
  const warehouses = warehousePayload.warehouses ?? [];

  const pagination = inventoryPayload.pagination ?? {};

  const totalPages = Math.max(
    1,
    pagination.totalPages ??
      Math.ceil((pagination.total ?? inventory.length) / limit),
  );

  const totalItems =
    pagination.total ??
    pagination.totalItems ??
    inventory.length;

  function updateFilter(name, value) {
    setFilters((previous) => ({
      ...previous,
      [name]: value,
    }));
    setPage(1);
  }

  function clearFilters() {
    setFilters(initialFilters);
    setPage(1);
  }

  const hasFilters =
    filters.search ||
    filters.warehouseId ||
    filters.stockStatus !== "all";

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Inventory
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Monitor stock levels across your warehouses.
          </p>
        </div>

        <button
          type="button"
          onClick={refetch}
          disabled={isFetching}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          {isFetching ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Summary cards */}
      {summaryLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-32 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800"
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            title="Stock on hand"
            value={summary.totalQuantityOnHand ?? summary.totalOnHand}
            description="Physical units currently in stock"
            accent="text-slate-900 dark:text-white"
          />

          <SummaryCard
            title="Reserved stock"
            value={summary.totalQuantityReserved ?? summary.totalReserved}
            description="Units reserved for orders"
            accent="text-blue-600"
          />

          <SummaryCard
            title="Low-stock products"
            value={summary.lowStockCount}
            description="Products at or below reorder level"
            accent="text-amber-600"
          />

          <SummaryCard
            title="Out of stock"
            value={summary.outOfStockCount}
            description="Products with no available quantity"
            accent="text-red-600"
          />
        </div>
      )}

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label
              htmlFor="inventory-search"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Search products
            </label>
            <input
              id="inventory-search"
              type="search"
              value={filters.search}
              onChange={(event) =>
                updateFilter("search", event.target.value)
              }
              placeholder="Search by product name or SKU..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="warehouse-filter"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Warehouse
            </label>
            <select
              id="warehouse-filter"
              value={filters.warehouseId}
              onChange={(event) =>
                updateFilter("warehouseId", event.target.value)
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="">All warehouses</option>
              {warehouses.map((warehouse) => (
                <option key={warehouse._id} value={warehouse._id}>
                  {warehouse.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="stock-status"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Stock status
            </label>
            <select
              id="stock-status"
              value={filters.stockStatus}
              onChange={(event) =>
                updateFilter("stockStatus", event.target.value)
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="all">All stock</option>
              <option value="in_stock">In stock</option>
              <option value="low_stock">Low stock</option>
              <option value="out_of_stock">Out of stock</option>
            </select>
          </div>
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="mt-3 text-sm font-semibold text-cyan-600 hover:text-cyan-700"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Inventory table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-2 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center dark:border-slate-800">
          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Stock records
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {formatNumber(totalItems)} records found
            </p>
          </div>

          {isFetching && (
            <span className="text-xs text-cyan-600">
              Updating results...
            </span>
          )}
        </div>

        {isError ? (
          <div className="p-8 text-center">
            <p className="text-sm text-red-600">
              {getErrorMessage(error)}
            </p>
            <button
              type="button"
              onClick={refetch}
              className="mt-3 text-sm font-semibold text-cyan-600"
            >
              Try again
            </button>
          </div>
        ) : isLoading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading inventory...
          </div>
        ) : inventory.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-semibold text-slate-800 dark:text-white">
              No inventory records found
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try changing your filters or add stock to a warehouse.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Warehouse</th>
                  <th className="px-5 py-3">On hand</th>
                  <th className="px-5 py-3">Reserved</th>
                  <th className="px-5 py-3">Available</th>
                  <th className="px-5 py-3">Reorder level</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {inventory.map((item) => {
                  const product =
                    typeof item.productId === "object"
                      ? item.productId
                      : item.product;

                  const warehouse =
                    typeof item.warehouseId === "object"
                      ? item.warehouseId
                      : item.warehouse;

                  const available =
                    item.quantityAvailable ??
                    Math.max(
                      0,
                      (item.quantityOnHand ?? 0) -
                        (item.quantityReserved ?? 0),
                    );

                  const status = getStatus({
                    ...item,
                    quantityAvailable: available,
                  });

                  return (
                    <tr key={item._id}>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {product?.name ?? "Unknown product"}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          SKU: {product?.sku ?? "—"}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                        {warehouse?.name ?? "Unknown warehouse"}
                      </td>

                      <td className="px-5 py-4 font-medium text-slate-900 dark:text-white">
                        {formatNumber(item.quantityOnHand)}
                      </td>

                      <td className="px-5 py-4 text-blue-600">
                        {formatNumber(item.quantityReserved)}
                      </td>

                      <td className="px-5 py-4 font-semibold text-slate-900 dark:text-white">
                        {formatNumber(available)}
                      </td>

                      <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                        {formatNumber(item.reorderLevel)}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!isLoading && inventory.length > 0 && (
          <div className="flex flex-col justify-between gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center dark:border-slate-800">
            <p className="text-xs text-slate-500">
              Page {page} of {totalPages}
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1 || isFetching}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
              >
                Previous
              </button>

              <button
                type="button"
                disabled={page >= totalPages || isFetching}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
