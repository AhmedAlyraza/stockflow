export default function FormField({
  label,
  type = "text",
  autoComplete,
  placeholder,
  registration,
  error,
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      <input
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholder}
        {...registration}
        className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:ring-2 ${
          error
            ? "border-red-400 focus:border-red-500 focus:ring-red-200"
            : "border-slate-300 focus:border-cyan-600 focus:ring-cyan-100"
        }`}
      />
      {error?.message && (
        <p className="text-xs font-medium text-red-600">{error.message}</p>
      )}
    </div>
  );
}
