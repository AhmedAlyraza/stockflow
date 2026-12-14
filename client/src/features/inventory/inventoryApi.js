
import { createApi } from "@reduxjs/toolkit/query/react";
import { api } from "../../lib/api/axios";

const axiosBaseQuery =
  () =>
  async ({ url, method = "GET", data, params }) => {
    try {
      const result = await api({ url, method, data, params });
      return { data: result.data };
    } catch (error) {
      return {
        error: {
          status: error.response?.status || 500,
          data: error.response?.data || {
            message: error.message || "Something went wrong",
          },
        },
      };
    }
  };

export const inventoryApi = createApi({
  reducerPath: "inventoryApi",
  baseQuery: axiosBaseQuery(),
  tagTypes: ["Warehouse", "Inventory", "StockMovement"],
  endpoints: (builder) => ({
    // Warehouses
    getWarehouses: builder.query({
      query: (params = {}) => ({
        url: "/warehouses",
        params,
      }),
      providesTags: ["Warehouse"],
    }),

    getWarehouse: builder.query({
      query: (id) => `/warehouses/${id}`,
      providesTags: ["Warehouse"],
    }),

    createWarehouse: builder.mutation({
      query: (data) => ({
        url: "/warehouses",
        method: "POST",
        data,
      }),
      invalidatesTags: ["Warehouse"],
    }),

    updateWarehouse: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `/warehouses/${id}`,
        method: "PATCH",
        data,
      }),
      invalidatesTags: ["Warehouse"],
    }),

    setDefaultWarehouse: builder.mutation({
      query: (id) => ({
        url: `/warehouses/${id}/default`,
        method: "PATCH",
      }),
      invalidatesTags: ["Warehouse"],
    }),

    archiveWarehouse: builder.mutation({
      query: (id) => ({
        url: `/warehouses/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Warehouse", "Inventory"],
    }),

    // Inventory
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

    adjustStock: builder.mutation({
      query: (data) => ({
        url: "/inventory/adjustments",
        method: "POST",
        data,
      }),
      invalidatesTags: ["Inventory", "StockMovement"],
    }),

    getStockMovements: builder.query({
      query: (params = {}) => ({
        url: "/inventory/movements",
        params,
      }),
      providesTags: ["StockMovement"],
    }),
  }),
});

export const {
  useGetWarehousesQuery,
  useGetWarehouseQuery,
  useCreateWarehouseMutation,
  useUpdateWarehouseMutation,
  useSetDefaultWarehouseMutation,
  useArchiveWarehouseMutation,
  useGetInventoryQuery,
  useGetInventorySummaryQuery,
  useGetLowStockInventoryQuery,
  useAdjustStockMutation,
  useGetStockMovementsQuery,
} = inventoryApi;
