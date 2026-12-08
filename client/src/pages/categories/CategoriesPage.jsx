
import { useState } from "react";
import {
  Plus,
  Pencil,
  Archive,
  FolderTree,
  RefreshCw,
  ChevronRight,
} from "lucide-react";

import {
  useGetCategoriesQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useArchiveCategoryMutation,
} from "../../features/catalog/catalogApi.js";

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-cyan-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white";

function CategoryForm({
  category,
  categories,
  onClose,
  onSubmit,
  loading,
}) {
  const [name, setName] = useState(category?.name || "");
  const [description, setDescription] = useState(category?.description || "");
  const [parentId, setParentId] = useState(
    category?.parentId?._id || category?.parentId || ""
  );
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    if (name.trim().length < 2) {
      setError("Category name must contain at least 2 characters.");
      return;
    }

    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim(),
        parentId: parentId || null,
      });
    } catch (requestError) {
      setError(
        requestError?.data?.message ||
        requestError?.message ||
        "Unable to save category."
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl dark:bg-gray-950">
        <div className="border-b border-gray-200 px-6 py-4 dark:border-gray-800">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            {category ? "Edit category" : "Create category"}
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Organize products into meaningful groups.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4 p-6">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Category name *
            </label>
            <input
              className={inputClass}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Electronics"
              maxLength={100}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Parent category
            </label>
            <select
              className={inputClass}
              value={parentId}
              onChange={(event) => setParentId(event.target.value)}
            >
              <option value="">No parent (top-level)</option>

              {categories
                .filter((item) => item._id !== category?._id)
                .map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.name}
                  </option>
                ))}
            </select>
            <p className="mt-1 text-xs text-gray-500">
              You can leave this empty to create a top-level category.
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Description
            </label>
            <textarea
              className={inputClass}
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe this category..."
              maxLength={1000}
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950/30 dark:text-red-300">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 border-t border-gray-200 pt-4 dark:border-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm dark:border-gray-700"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-60"
            >
              {loading ? "Saving..." : category ? "Save changes" : "Create category"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CategoriesPage() {
  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [status, setStatus] = useState("active");
  const [notice, setNotice] = useState("");

  const {
    data,
    error,
    isLoading,
    isFetching,
    refetch,
  } = useGetCategoriesQuery({
    page: 1,
    limit: 100,
    ...(status ? { status } : {}),
  });

  const [createCategory, createState] = useCreateCategoryMutation();
  const [updateCategory, updateState] = useUpdateCategoryMutation();
  const [archiveCategory, archiveState] = useArchiveCategoryMutation();

  const categories = data?.categories || [];
  const isSaving = createState.isLoading || updateState.isLoading;

  const closeForm = () => {
    setShowForm(false);
    setEditingCategory(null);
  };

  const handleSubmit = async (values) => {
    try {
      if (editingCategory) {
        await updateCategory({
          categoryId: editingCategory._id,
          ...values,
        }).unwrap();

        setNotice("Category updated successfully.");
      } else {
        await createCategory(values).unwrap();
        setNotice("Category created successfully.");
      }

      closeForm();
    } catch (requestError) {
      throw requestError;
    }
  };

  const handleArchive = async (category) => {
    if (
      !window.confirm(
        `Archive "${category.name}"? The backend will reject this if it still has active products or child categories.`
      )
    ) {
      return;
    }

    try {
      await archiveCategory(category._id).unwrap();
      setNotice("Category archived successfully.");
    } catch (requestError) {
      setNotice(
        requestError?.data?.message ||
        "Unable to archive this category."
      );
    }
  };

  const parentName = (category) => {
    if (!category.parentId) return "Top-level category";

    if (typeof category.parentId === "object") {
      return category.parentId.name || "Parent category";
    }

    return (
      categories.find((item) => item._id === category.parentId)?.name ||
      "Parent category"
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Categories
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Organize your products using category hierarchies.
          </p>
        </div>

        <button
          onClick={() => {
            setEditingCategory(null);
            setShowForm(true);
            setNotice("");
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700"
        >
          <Plus size={18} />
          Add category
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

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {error.data?.message || "Unable to load categories."}
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <FolderTree className="text-cyan-600" size={20} />
          <span className="font-semibold text-gray-900 dark:text-white">
            Category catalogue
          </span>
          <span className="text-xs text-gray-500">
            ({data?.pagination?.total ?? 0})
          </span>
        </div>

        <div className="flex gap-2">
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className={inputClass}
          >
            <option value="active">Active categories</option>
            <option value="archived">Archived categories</option>
            <option value="">All categories</option>
          </select>

          <button
            onClick={() => refetch()}
            className="rounded-lg border border-gray-300 px-3 py-2 text-gray-600 dark:border-gray-700 dark:text-gray-300"
            title="Refresh"
          >
            <RefreshCw
              size={17}
              className={isFetching ? "animate-spin" : ""}
            />
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950">
        {isLoading ? (
          <div className="p-12 text-center text-sm text-gray-500">
            Loading categories...
          </div>
        ) : categories.length === 0 ? (
          <div className="p-12 text-center">
            <FolderTree className="mx-auto mb-3 text-gray-400" size={36} />
            <h3 className="font-semibold text-gray-900 dark:text-white">
              No categories found
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Create your first category to organize products.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {categories.map((category) => (
              <div
                key={category._id}
                className="flex flex-col justify-between gap-3 px-5 py-4 hover:bg-gray-50 dark:hover:bg-gray-900/60 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-cyan-50 p-2 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300">
                    <FolderTree size={20} />
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-medium text-gray-900 dark:text-white">
                        {category.name}
                      </h3>

                      {category.parentId && (
                        <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                          <ChevronRight size={13} />
                          {parentName(category)}
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-xs text-gray-500">
                      {category.slug}
                    </p>

                    {category.description && (
                      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                        {category.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    category.status === "active"
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                      : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                  }`}>
                    {category.status}
                  </span>

                  <button
                    onClick={() => {
                      setEditingCategory(category);
                      setShowForm(true);
                      setNotice("");
                    }}
                    className="rounded-lg p-2 text-gray-500 hover:bg-cyan-50 hover:text-cyan-700 dark:hover:bg-cyan-950"
                    title="Edit category"
                  >
                    <Pencil size={16} />
                  </button>

                  {category.status === "active" && (
                    <button
                      onClick={() => handleArchive(category)}
                      disabled={archiveState.isLoading}
                      className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950"
                      title="Archive category"
                    >
                      <Archive size={16} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <CategoryForm
          category={editingCategory}
          categories={categories}
          onClose={closeForm}
          onSubmit={handleSubmit}
          loading={isSaving}
        />
      )}
    </div>
  );
}
