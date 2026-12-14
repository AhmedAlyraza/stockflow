
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";

const productSchema = z.object({
  name: z.string().trim().min(2, "Enter at least 2 characters").max(150),
  description: z.string().max(2000).optional(),
  sku: z.string().trim().min(1, "SKU is required").max(64),
  barcode: z.string().trim().max(100).optional(),
  categoryId: z.string().optional(),
  unit: z.enum(["piece", "kg", "gram", "litre", "metre", "box", "pack"]),
  productType: z.enum(["physical", "service"]),
  costPrice: z.coerce.number().int().min(0, "Price cannot be negative"),
  sellingPrice: z.coerce.number().int().min(0, "Price cannot be negative"),
  lowStockThreshold: z.coerce.number().int().min(0),
  imageUrl: z.union([
    z.literal(""),
    z.string().url("Enter a valid image URL"),
  ]).optional(),
});

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:ring-cyan-900";

const labelClass =
  "mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300";

export default function ProductForm({
  product,
  categories = [],
  onClose,
  onSubmit,
  isLoading = false,
}) {
  const isEditing = Boolean(product);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      description: "",
      sku: "",
      barcode: "",
      categoryId: "",
      unit: "piece",
      productType: "physical",
      costPrice: 0,
      sellingPrice: 0,
      lowStockThreshold: 5,
      imageUrl: "",
    },
  });

  useEffect(() => {
    if (product) {
      reset({
        name: product.name || "",
        description: product.description || "",
        sku: product.sku || "",
        barcode: product.barcode || "",
        categoryId: product.categoryId?._id || product.categoryId || "",
        unit: product.unit || "piece",
        productType: product.productType || "physical",
        costPrice: product.costPrice ?? 0,
        sellingPrice: product.sellingPrice ?? 0,
        lowStockThreshold: product.lowStockThreshold ?? 5,
        imageUrl: product.imageUrl || "",
      });
    }
  }, [product, reset]);

  const submit = async (values) => {
    await onSubmit({
      ...values,
      sku: values.sku.trim().toUpperCase(),
      barcode: values.barcode?.trim() || null,
      categoryId: values.categoryId || null,
      description: values.description || "",
      imageUrl: values.imageUrl || null,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-gray-950">
        <div className="sticky top-0 flex items-center justify-between border-b border-gray-200 bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-950">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              {isEditing ? "Edit product" : "Add new product"}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Enter the product information below.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
            aria-label="Close form"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit(submit)} className="space-y-5 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Product name *</label>
              <input {...register("name")} className={inputClass} placeholder="Gaming Laptop" />
              {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name.message}</p>}
            </div>

            <div>
              <label className={labelClass}>SKU *</label>
              <input {...register("sku")} className={inputClass} placeholder="LAPTOP-001" />
              {errors.sku && <p className="mt-1 text-xs text-red-500">{errors.sku.message}</p>}
            </div>

            <div>
              <label className={labelClass}>Barcode</label>
              <input {...register("barcode")} className={inputClass} placeholder="Optional barcode" />
              {errors.barcode && <p className="mt-1 text-xs text-red-500">{errors.barcode.message}</p>}
            </div>

            <div>
              <label className={labelClass}>Category</label>
              <select {...register("categoryId")} className={inputClass}>
                <option value="">Uncategorized</option>
                {categories.map((category) => (
                  <option key={category._id} value={category._id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Product type</label>
              <select {...register("productType")} className={inputClass}>
                <option value="physical">Physical product</option>
                <option value="service">Service</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Unit</label>
              <select {...register("unit")} className={inputClass}>
                <option value="piece">Piece</option>
                <option value="kg">Kilogram</option>
                <option value="gram">Gram</option>
                <option value="litre">Litre</option>
                <option value="metre">Metre</option>
                <option value="box">Box</option>
                <option value="pack">Pack</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Cost price (paisa) *</label>
              <input type="number" min="0" step="1" {...register("costPrice")} className={inputClass} />
              {errors.costPrice && <p className="mt-1 text-xs text-red-500">{errors.costPrice.message}</p>}
            </div>

            <div>
              <label className={labelClass}>Selling price (paisa) *</label>
              <input type="number" min="0" step="1" {...register("sellingPrice")} className={inputClass} />
              {errors.sellingPrice && <p className="mt-1 text-xs text-red-500">{errors.sellingPrice.message}</p>}
            </div>

            <div>
              <label className={labelClass}>Low-stock threshold</label>
              <input type="number" min="0" step="1" {...register("lowStockThreshold")} className={inputClass} />
            </div>

            <div>
              <label className={labelClass}>Image URL</label>
              <input {...register("imageUrl")} className={inputClass} placeholder="https://example.com/image.jpg" />
              {errors.imageUrl && <p className="mt-1 text-xs text-red-500">{errors.imageUrl.message}</p>}
            </div>
          </div>

          <div>
            <label className={labelClass}>Description</label>
            <textarea
              {...register("description")}
              rows={3}
              className={inputClass}
              placeholder="Describe this product..."
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-gray-200 pt-5 dark:border-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-900"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isLoading}
              className="rounded-lg bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? "Saving..." : isEditing ? "Save changes" : "Create product"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
