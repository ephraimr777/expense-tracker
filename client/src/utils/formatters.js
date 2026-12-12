const CURRENCY_CONFIG = {
  INR: { symbol: "₹", locale: "en-IN", code: "INR" },
  USD: { symbol: "$", locale: "en-US", code: "USD" },
  EUR: { symbol: "€", locale: "de-DE", code: "EUR" },
  GBP: { symbol: "£", locale: "en-GB", code: "GBP" },
};

export function getCurrencySymbol(currency = "INR") {
  return (CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR).symbol;
}

export function formatCurrency(amount, currency = "INR", options = {}) {
  const num = Number(amount) || 0;
  const cfg = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR;
  return new Intl.NumberFormat(cfg.locale, {
    style: "currency",
    currency: cfg.code,
    minimumFractionDigits: options.decimals ?? 2,
    maximumFractionDigits: options.decimals ?? 2,
  }).format(num);
}

export function formatCompactCurrency(amount, currency = "INR") {
  const num = Number(amount) || 0;
  const symbol = getCurrencySymbol(currency);
  if (Math.abs(num) >= 10000000) {
    return `${symbol}${(num / 10000000).toFixed(2)}Cr`;
  }
  if (Math.abs(num) >= 100000) {
    return `${symbol}${(num / 100000).toFixed(2)}L`;
  }
  if (Math.abs(num) >= 1000) {
    return `${symbol}${(num / 1000).toFixed(1)}k`;
  }
  return formatCurrency(num, currency, { decimals: 0 });
}

export function formatDate(dateInput, pref = "YYYY-MM-DD") {
  if (!dateInput) return "—";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "—";

  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");

  if (pref === "DD/MM/YYYY") return `${dd}/${mm}/${yyyy}`;
  if (pref === "MM/DD/YYYY") return `${mm}/${dd}/${yyyy}`;
  return `${yyyy}-${mm}-${dd}`;
}

export function toDateInputValue(dateInput) {
  if (!dateInput) return new Date().toISOString().slice(0, 10);
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  return d.toISOString().slice(0, 10);
}

export const MONTH_OPTIONS = [
  { value: 1, label: "January" },
  { value: 2, label: "February" },
  { value: 3, label: "March" },
  { value: 4, label: "April" },
  { value: 5, label: "May" },
  { value: 6, label: "June" },
  { value: 7, label: "July" },
  { value: 8, label: "August" },
  { value: 9, label: "September" },
  { value: 10, label: "October" },
  { value: 11, label: "November" },
  { value: 12, label: "December" },
];

export function formatMonthYear(month, year) {
  const m = MONTH_OPTIONS.find((item) => item.value === Number(month));
  return `${m ? m.label : month} ${year}`;
}
