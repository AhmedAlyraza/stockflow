
import { useState } from "react";
import {
  useGetStockMovementsQuery,
  useGetWarehousesQuery,
} from "../inventoryApi";
import { formatQuantity, getErrorMessage, getResponseData } from "../inventory.utils";

const movementLabels = {
  opening_stock: "Opening stock",
  purchase_received: "Purchase received",
  sale_fulfilled: "Sale fulfilled",
  adjustment_in: "Stock added",
  adjustment_out: "Stock removed",
  reservation: "Reserved",
  reservation_release: "Reservation released",
  transfer_in: "Transfer received",
  transfer_out: "Transfer sent",
  return_received: "Return received",
};

export default function StockMovementsPage() {
  const [warehouseId, setWarehouseId] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);

  const { data: response, isLoading, error } = useGetStockMovementsQuery({
    warehouseId: warehouseId || undefined,
    type: type || undefined,
    page,
    limit: 15,
  });

  const { data: warehouseResponse } = useGetWarehousesQuery({
    status: "active",
    page: 1,
    limit: 100,
  });

  const result = getResponseData(response);
  const warehouseResult = getResponseData(warehouseResponse);
  const movements = result.movements || [];
  const warehouses = warehouseResult.warehouses || [];
  const pagination = result.pagination || {};
  const totalPages = Number(pagination.totalPages || 1);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Stock movements
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Review the history of inventory changes in your organization.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <select
          value={warehouseId}
          onChange={(event) => {
            setWarehouseId(event.target.value);
            setPage(1);
          }}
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
          value={type}
          onChange={(event) => {
            setType(event.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="">All movement types</option>
          {Object.entries(movementLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {isLoading && (
        <p className="text-sm text-slate-500">Loading stock movements...</p>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {getErrorMessage(error)}
        </p>
      )}

      {!isLoading && !error && movements.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center dark:border-slate-700">
          <h2 className="font-semibold text-slate-800 dark:text-white">
            No stock movements found
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Stock adjustments and future purchase/sales operations will appear here.
          </p>
        </div>
      )}

      {movements.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-300">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Warehouse</th>
                <th className="px-4 py-3">Movement</th>
                <th className="px-4 py-3">Quantity</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Performed by</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {movements.map((movement) => {
                const product =
                  movement.productId || movement.product || {};
                const warehouse =
                  movement.warehouseId || movement.warehouse || {};
                const performedBy =
                  movement.performedBy || {};

                const isIncoming = [
                  "opening_stock",
                  "purchase_received",
                  "adjustment_in",
                  "transfer_in",
                  "return_received",
                ].includes(movement.type);

                return (
                  <tr key={movement._id}>
                    <td className="whitespace-nowrap px-4 py-4 text-slate-500">
                      {movement.createdAt
                        ? new Date(movement.createdAt).toLocaleString()
                        : "—"}
                    </td>
                    <td className="px-4 py-4 font-medium text-slate-900 dark:text-white">
                      {product.name || "Unknown product"}
                    </td>
                    <td className="px-4 py-4 text-slate-600 dark:text-slate-300">
                      {warehouse.name || "Unknown warehouse"}
                    </td>
                    <td className="px-4 py-4">
                      {movementLabels[movement.type] || movement.type}
                    </td>
                    <td
                      className={`px-4 py-4 font-semibold ${
                        isIncoming ? "text-emerald-600" : "text-red-600"
                      }`}
                    >
                      {isIncoming ? "+" : "−"}
                      {formatQuantity(movement.quantity)}
                    </td>
                    <td className="max-w-56 px-4 py-4 text-slate-500">
                      {movement.reason || "—"}
                    </td>
                    <td className="px-4 py-4 text-slate-500">
                      {performedBy.name || "System"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {movements.length > 0 && (
        <div className="flex items-center justify-between">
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
    </div>
  );
}
