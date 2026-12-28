/** A number for the page: thousands separated by commas, fixed decimals, the same in both languages. */
export function formatNumber(value: number, decimals = 0): string {
  const s = value.toLocaleString("en-MY", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return /^-0(\.0+)?$/.test(s) ? s.slice(1) : s;
}
