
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

export const partiesApi = createApi({
  reducerPath: "partiesApi",
  baseQuery: axiosBaseQuery(),
  tagTypes: ["Supplier", "Customer"],

  endpoints: (builder) => ({
    // Suppliers
    getSuppliers: builder.query({
      query: (params = {}) => ({
        url: "/suppliers",
        params,
      }),
      providesTags: (result) => [
        { type: "Supplier", id: "LIST" },
        ...(result?.data?.suppliers ?? []).map((supplier) => ({
          type: "Supplier",
          id: supplier._id,
        })),
      ],
    }),

    getSupplier: builder.query({
      query: (id) => ({
        url: `/suppliers/${id}`,
      }),
      providesTags: (result, error, id) => [{ type: "Supplier", id }],
    }),

    createSupplier: builder.mutation({
      query: (data) => ({
        url: "/suppliers",
        method: "POST",
        data,
      }),
      invalidatesTags: [{ type: "Supplier", id: "LIST" }],
    }),

    updateSupplier: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `/suppliers/${id}`,
        method: "PATCH",
        data,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: "Supplier", id },
        { type: "Supplier", id: "LIST" },
      ],
    }),

    archiveSupplier: builder.mutation({
      query: (id) => ({
        url: `/suppliers/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [{ type: "Supplier", id: "LIST" }],
    }),

    // Customers
    getCustomers: builder.query({
      query: (params = {}) => ({
        url: "/customers",
        params,
      }),
      providesTags: (result) => [
        { type: "Customer", id: "LIST" },
        ...(result?.data?.customers ?? []).map((customer) => ({
          type: "Customer",
          id: customer._id,
        })),
      ],
    }),

    getCustomer: builder.query({
      query: (id) => ({
        url: `/customers/${id}`,
      }),
      providesTags: (result, error, id) => [{ type: "Customer", id }],
    }),

    createCustomer: builder.mutation({
      query: (data) => ({
        url: "/customers",
        method: "POST",
        data,
      }),
      invalidatesTags: [{ type: "Customer", id: "LIST" }],
    }),

    updateCustomer: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `/customers/${id}`,
        method: "PATCH",
        data,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: "Customer", id },
        { type: "Customer", id: "LIST" },
      ],
    }),

    archiveCustomer: builder.mutation({
      query: (id) => ({
        url: `/customers/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [{ type: "Customer", id: "LIST" }],
    }),
  }),
});

export const {
  useGetSuppliersQuery,
  useGetSupplierQuery,
  useCreateSupplierMutation,
  useUpdateSupplierMutation,
  useArchiveSupplierMutation,
  useGetCustomersQuery,
  useGetCustomerQuery,
  useCreateCustomerMutation,
  useUpdateCustomerMutation,
  useArchiveCustomerMutation,
} = partiesApi;
