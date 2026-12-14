import { useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Archive,
  Package,
  RefreshCw,
} from "lucide-react";

import ProductForm from "../../features/catalog/components/ProductForm.jsx";
import { getApiErrorMessage } from "../../lib/api/getApiErrorMessage.js";

import {
  useGetProductsQuery,
  useGetCategoriesQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useArchiveProductMutation,
} from "../../features/catalog/catalogApi.js";

function formatPKR(paisa = 0) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
  }).format(paisa / 100);
}

export default function ProductsPage() {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("active");
  const [page, setPage] = useState(1);
  const limit = 10;

  const [editingProduct, setEditingProduct] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState("");

  const handleSearchChange = (value) => {
    setSearch(value);
    setPage(1);
  };

  const handleCategoryChange = (value) => {
    setCategoryFilter(value);
    setPage(1);
  };

  const handleStatusChange = (value) => {
    setStatusFilter(value);
    setPage(1);
  };

  const queryParams = {
    page,
    limit,
    search: search.trim(),
    status: statusFilter === "all" ? undefined : statusFilter,
    categoryId: categoryFilter === "all" ? undefined : categoryFilter,
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    categoryFilter !== "all" ||
    statusFilter !== "active";

  const { data, error, isLoading, isError, isFetching, refetch } =
    useGetProductsQuery(queryParams);

  const { data: categoryData } = useGetCategoriesQuery({
    page: 1,
    limit: 100,
    status: "active",
  });

  const [createProduct, createState] = useCreateProductMutation();
  const [updateProduct, updateState] = useUpdateProductMutation();
  const [archiveProduct, archiveState] = useArchiveProductMutation();

  const products = data?.products || [];
  const pagination = data?.pagination;

  const categories = categoryData?.categories || [];

  const closeForm = () => {
    setShowForm(false);
    setEditingProduct(null);
  };

  const handleSubmit = async (values) => {
    try {
      if (editingProduct) {
        await updateProduct({
          productId: editingProduct._id,
          ...values,
        }).unwrap();

        setNotice("Product updated successfully.");
      } else {
        await createProduct(values).unwrap();
        setNotice("Product created successfully.");
      }

      closeForm();
    } catch (error) {
      setNotice(
        error?.data?.message || "Unable to save the product. Please try again.",
      );
    }
  };

  const handleArchive = async (product) => {
    const confirmed = window.confirm(
      `Archive "${product.name}"? It will no longer appear in the active product list.`,
    );

    if (!confirmed) return;

    try {
      await archiveProduct(product._id).unwrap();
      setNotice("Product archived successfully.");
    } catch (error) {
      setNotice(error?.data?.message || "Unable to archive this product.");
    }
  };

  const isSaving = createState.isLoading || updateState.isLoading;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Products
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your organization's product catalogue.
          </p>
        </div>

        <button
          onClick={() => {
            setEditingProduct(null);
            setShowForm(true);
            setNotice("");
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700"
        >
          <Plus size={18} />
          Add product
        </button>
      </div>

      {notice && (
        <div className="flex items-center justify-between rounded-lg border border-cyan-200 bg-cyan-50 px-4 py-3 text-sm text-cyan-800 dark:border-cyan-900 dark:bg-cyan-950/30 dark:text-cyan-200">
          {notice}
          <button onClick={() => setNotice("")} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}

      <div className="grid gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950 md:grid-cols-[1fr_190px_190px_auto]">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            value={search}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder="Search products by name or SKU"
            className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-10 pr-3 text-sm outline-none focus:border-cyan-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(event) => handleCategoryChange(event.target.value)}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
        >
          <option value="all">All categories</option>
          {categories.map((category) => (
            <option key={category._id} value={category._id}>
              {category.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(event) => handleStatusChange(event.target.value)}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
        >
          <option value="active">Active</option>
          <option value="archived">Archived</option>
          <option value="all">All statuses</option>
        </select>

        <button
          onClick={() => refetch()}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-3 py-2.5 text-sm hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-900"
        >
          <RefreshCw size={16} className={isFetching ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <div className="flex items-center gap-2">
            <Package size={19} className="text-cyan-600" />
            <h2 className="font-semibold text-gray-900 dark:text-white">
              Product catalogue
            </h2>
          </div>
          <span className="text-xs text-gray-500">
            {pagination?.total ?? 0} products
          </span>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-sm text-gray-500">
            Loading products...
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-3 p-8 text-center">
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
              {getApiErrorMessage(error, "Unable to load products.")}
            </div>
            <button
              onClick={() => refetch()}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-900"
            >
              Try again
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="p-12 text-center">
            <Package className="mx-auto mb-3 text-gray-400" size={36} />
            <h3 className="font-semibold text-gray-900 dark:text-white">
              {hasActiveFilters ? "No matching products found" : "No products yet"}
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {hasActiveFilters
                ? "No products match your current search or filters. Try adjusting them."
                : "You haven't created any products yet. Create your first product to get started."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-900">
                <tr>
                  <th className="px-5 py-3 font-medium">Product</th>
                  <th className="px-5 py-3 font-medium">SKU</th>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 font-medium">Cost price</th>
                  <th className="px-5 py-3 font-medium">Selling price</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {products.map((product) => (
                  <tr
                    key={product._id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-900/60"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt=""
                            className="h-10 w-10 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-50 text-cyan-700 dark:bg-cyan-950">
                            <Package size={18} />
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">
                            {product.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {product.unit} · {product.productType}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 font-mono text-xs text-gray-600 dark:text-gray-300">
                      {product.sku}
                    </td>

                    <td className="px-5 py-4 text-gray-600 dark:text-gray-300">
                      {product.categoryId?.name || "Uncategorized"}
                    </td>

                    <td className="px-5 py-4 text-gray-600 dark:text-gray-300">
                      {formatPKR(product.costPrice)}
                    </td>

                    <td className="px-5 py-4 font-medium text-gray-900 dark:text-white">
                      {formatPKR(product.sellingPrice)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          product.status === "active"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                        }`}
                      >
                        {product.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => {
                            setEditingProduct(product);
                            setShowForm(true);
                            setNotice("");
                          }}
                          title="Edit product"
                          className="rounded-lg p-2 text-gray-500 hover:bg-cyan-50 hover:text-cyan-700 dark:hover:bg-cyan-950"
                        >
                          <Pencil size={16} />
                        </button>

                        {product.status === "active" && (
                          <button
                            onClick={() => handleArchive(product)}
                            disabled={archiveState.isLoading}
                            title="Archive product"
                            className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950"
                          >
                            <Archive size={16} />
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

        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-200 px-5 py-4 dark:border-gray-800">
            <p className="text-xs text-gray-500">
              Page {pagination.page} of {pagination.totalPages}
            </p>

            <div className="flex gap-2">
              <button
                disabled={!pagination.hasPreviousPage}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border border-gray-300 px-3 py-2 text-xs disabled:opacity-40 dark:border-gray-700"
              >
                Previous
              </button>

              <button
                disabled={!pagination.hasNextPage}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-gray-300 px-3 py-2 text-xs disabled:opacity-40 dark:border-gray-700"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {showForm && (
        <ProductForm
          product={editingProduct}
          categories={categories}
          onClose={closeForm}
          onSubmit={handleSubmit}
          isLoading={isSaving}
        />
      )}
    </div>
  );
}
