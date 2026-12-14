
import { createApi } from "@reduxjs/toolkit/query/react";
import { api } from "../../lib/api/axios";

const axiosBaseQuery =
  () =>
  async ({ url, method = "GET", data, params }) => {
    try {
      const response = await api({
        url,
        method,
        data,
        params,
      });

      return { data: response.data };
    } catch (error) {
      return {
        error: {
          status: error.response?.status ?? 500,
          data: error.response?.data ?? {
            message: error.message || "Something went wrong.",
          },
        },
      };
    }
  };

export const warehouseInventoryApi = createApi({
  reducerPath: "warehouseInventoryApi",
  baseQuery: axiosBaseQuery(),
  tagTypes: ["Warehouse", "Inventory", "StockMovement"],

  endpoints: (builder) => ({
    // -------------------------
    // WAREHOUSES
    // -------------------------

    getWarehouses: builder.query({
      query: (params = {}) => ({
        url: "/warehouses",
        params,
      }),
      providesTags: ["Warehouse"],
    }),

    getWarehouse: builder.query({
      query: (warehouseId) => ({
        url: `/warehouses/${warehouseId}`,
      }),
      providesTags: (result, error, id) => [
        { type: "Warehouse", id },
      ],
    }),

    createWarehouse: builder.mutation({
      query: (data) => ({
        url: "/warehouses",
        method: "POST",
        data,
      }),
      invalidatesTags: ["Warehouse", "Inventory"],
    }),

    updateWarehouse: builder.mutation({
      query: ({ warehouseId, ...data }) => ({
        url: `/warehouses/${warehouseId}`,
        method: "PATCH",
        data,
      }),
      invalidatesTags: ["Warehouse", "Inventory"],
    }),

    archiveWarehouse: builder.mutation({
      query: (warehouseId) => ({
        url: `/warehouses/${warehouseId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Warehouse", "Inventory"],
    }),

    setDefaultWarehouse: builder.mutation({
      query: (warehouseId) => ({
        url: `/warehouses/${warehouseId}/default`,
        method: "PATCH",
      }),
      invalidatesTags: ["Warehouse"],
    }),

    // -------------------------
    // INVENTORY
    // -------------------------

    getInventory: builder.query({
      query: (params = {}) => ({
        url: "/inventory",
        params,
      }),
      providesTags: ["Inventory"],
    }),

    getInventorySummary: builder.query({
      query: (params = {}) => ({
        url: "/inventory/summary",
        params,
      }),
      providesTags: ["Inventory"],
    }),

    getLowStockInventory: builder.query({
      query: (params = {}) => ({
        url: "/inventory/low-stock",
        params,
      }),
      providesTags: ["Inventory"],
    }),

    getStockMovements: builder.query({
      query: (params = {}) => ({
        url: "/inventory/movements",
        params,
      }),
      providesTags: ["StockMovement"],
    }),

    adjustStock: builder.mutation({
      query: (data) => ({
        url: "/inventory/adjustments",
        method: "POST",
        data,
      }),
      invalidatesTags: [
        "Inventory",
        "StockMovement",
      ],
    }),
  }),
});

export const {
  useGetWarehousesQuery,
  useGetWarehouseQuery,
  useCreateWarehouseMutation,
  useUpdateWarehouseMutation,
  useArchiveWarehouseMutation,
  useSetDefaultWarehouseMutation,
  useGetInventoryQuery,
  useGetInventorySummaryQuery,
  useGetLowStockInventoryQuery,
  useGetStockMovementsQuery,
  useAdjustStockMutation,
} = warehouseInventoryApi;
