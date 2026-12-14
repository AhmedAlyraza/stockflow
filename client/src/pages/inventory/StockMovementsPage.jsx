
import { useState } from "react";
import {
  useGetStockMovementsQuery,
  useGetWarehousesQuery,
} from "../../features/inventory/warehouseInventoryApi";
import { useGetProductsQuery } from "../../features/catalog/catalogApi";

const movementTypes = [
  ["opening_stock", "Opening stock"],
  ["purchase_received", "Purchase received"],
  ["sale_fulfilled", "Sale fulfilled"],
  ["adjustment_in", "Adjustment in"],
  ["adjustment_out", "Adjustment out"],
  ["reservation", "Reservation"],
  ["reservation_release", "Reservation released"],
  ["transfer_in", "Transfer in"],
  ["transfer_out", "Transfer out"],
  ["return_received", "Return received"],
];

function getPayload(response) {
  return response?.data?.data ?? response?.data ?? response ?? {};
}

function getErrorMessage(error) {
  return (
    error?.data?.message ||
    error?.data?.error ||
    error?.message ||
    "Unable to load stock movements."
  );
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatNumber(value) {
  return new Intl.NumberFormat().format(value ?? 0);
}

function movementLabel(type) {
  return (
    movementTypes.find(([value]) => value === type)?.[1] ??
    type?.replaceAll("_", " ") ??
    "Unknown"
  );
}

function movementColor(type) {
  if (
    ["opening_stock", "purchase_received", "adjustment_in", "transfer_in", "return_received"].includes(type)
  ) {
    return "text-green-600";
  }

  if (
    ["sale_fulfilled", "adjustment_out", "transfer_out"].includes(type)
  ) {
    return "text-red-600";
  }

  return "text-blue-600";
}

export default function StockMovementsPage() {
  const [filters, setFilters] = useState({
    warehouseId: "",
    productId: "",
    type: "",
  });

  const [page, setPage] = useState(1);
  const limit = 15;

  const params = {
    page,
    limit,
    ...(filters.warehouseId ? { warehouseId: filters.warehouseId } : {}),
    ...(filters.productId ? { productId: filters.productId } : {}),
    ...(filters.type ? { type: filters.type } : {}),
  };

  const {
    data: movementsResponse,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetStockMovementsQuery(params);

  const { data: warehousesResponse } = useGetWarehousesQuery({
    page: 1,
    limit: 100,
    status: "active",
  });

  const { data: productsResponse } = useGetProductsQuery({
    page: 1,
    limit: 100,
    status: "active",
  });

  const payload = getPayload(movementsResponse);
  const warehousesPayload = getPayload(warehousesResponse);
  const productsPayload = getPayload(productsResponse);

  const movements = payload.movements ?? [];
  const warehouses = warehousesPayload.warehouses ?? [];
  const products = productsPayload.products ?? [];
  const pagination = payload.pagination ?? {};

  const totalPages = Math.max(
    1,
    pagination.totalPages ??
      Math.ceil((pagination.total ?? movements.length) / limit),
  );

  const total = pagination.total ?? pagination.totalItems ?? movements.length;

  function updateFilter(name, value) {
    setFilters((previous) => ({ ...previous, [name]: value }));
    setPage(1);
  }

  function clearFilters() {
    setFilters({ warehouseId: "", productId: "", type: "" });
    setPage(1);
  }

  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Stock Movements
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Review the history of inventory changes across your organization.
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

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Movements on this page
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
            {formatNumber(movements.length)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Total matching records
          </p>
          <p className="mt-2 text-3xl font-bold text-cyan-600">
            {formatNumber(total)}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label
              htmlFor="movement-warehouse"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Warehouse
            </label>
            <select
              id="movement-warehouse"
              value={filters.warehouseId}
              onChange={(event) => updateFilter("warehouseId", event.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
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
              htmlFor="movement-product"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Product
            </label>
            <select
              id="movement-product"
              value={filters.productId}
              onChange={(event) => updateFilter("productId", event.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="">All products</option>
              {products.map((product) => (
                <option key={product._id} value={product._id}>
                  {product.name} {product.sku ? `(${product.sku})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="movement-type"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Movement type
            </label>
            <select
              id="movement-type"
              value={filters.type}
              onChange={(event) => updateFilter("type", event.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="">All movement types</option>
              {movementTypes.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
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

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="font-semibold text-slate-900 dark:text-white">
            Movement ledger
          </h2>
        </div>

        {isError ? (
          <div className="p-8 text-center">
            <p className="text-sm text-red-600">{getErrorMessage(error)}</p>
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
            Loading movement history...
          </div>
        ) : movements.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-semibold text-slate-800 dark:text-white">
              No stock movements found
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Stock changes will appear here when inventory operations are recorded.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Warehouse</th>
                  <th className="px-5 py-3">Movement</th>
                  <th className="px-5 py-3">Quantity</th>
                  <th className="px-5 py-3">Before</th>
                  <th className="px-5 py-3">After</th>
                  <th className="px-5 py-3">Reason</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {movements.map((movement) => {
                  const product =
                    typeof movement.productId === "object"
                      ? movement.productId
                      : movement.product;

                  const warehouse =
                    typeof movement.warehouseId === "object"
                      ? movement.warehouseId
                      : movement.warehouse;

                  const incoming = [
                    "opening_stock",
                    "purchase_received",
                    "adjustment_in",
                    "transfer_in",
                    "return_received",
                  ].includes(movement.type);

                  return (
                    <tr key={movement._id}>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                        {formatDate(movement.createdAt)}
                      </td>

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

                      <td className={`px-5 py-4 font-medium ${movementColor(movement.type)}`}>
                        {movementLabel(movement.type)}
                      </td>

                      <td className={`px-5 py-4 font-semibold ${incoming ? "text-green-600" : "text-red-600"}`}>
                        {incoming ? "+" : movement.type === "adjustment_out" || movement.type === "sale_fulfilled" || movement.type === "transfer_out" ? "−" : ""}
                        {formatNumber(movement.quantity)}
                      </td>

                      <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                        {movement.quantityBefore == null
                          ? "—"
                          : formatNumber(movement.quantityBefore)}
                      </td>

                      <td className="px-5 py-4 font-medium text-slate-900 dark:text-white">
                        {movement.quantityAfter == null
                          ? "—"
                          : formatNumber(movement.quantityAfter)}
                      </td>

                      <td className="max-w-xs px-5 py-4 text-slate-500">
                        <span className="line-clamp-2">
                          {movement.reason || movement.referenceType || "—"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!isLoading && movements.length > 0 && (
          <div className="flex flex-col justify-between gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center dark:border-slate-800">
            <p className="text-xs text-slate-500">
              Page {page} of {totalPages}
              {isFetching ? " · Updating..." : ""}
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1 || isFetching}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
              >
                Previous
              </button>

              <button
                type="button"
                disabled={page >= totalPages || isFetching}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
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
