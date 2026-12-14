
export function getResponseData(response) {
  return response?.data?.data ?? response?.data ?? {};
}

export function getErrorMessage(error) {
  return (
    error?.data?.message ||
    error?.data?.error ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}

export function formatQuantity(value) {
  return new Intl.NumberFormat().format(Number(value || 0));
}

export function getStockStatus(item) {
  const available = Number(
    item.quantityAvailable ??
    (Number(item.quantityOnHand || 0) -
      Number(item.quantityReserved || 0))
  );

  const reorderLevel = Number(item.reorderLevel || 0);

  if (available <= 0) return "Out of stock";
  if (available <= reorderLevel) return "Low stock";
  return "In stock";
}

export function createIdempotencyKey() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
