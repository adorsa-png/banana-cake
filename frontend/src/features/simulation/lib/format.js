export function formatDate(iso) {
  return new Date(iso).toLocaleString();
}

export function formatNumber(value) {
  if (Number.isInteger(value)) return String(value);
  return Number(value.toFixed(2)).toString();
}
