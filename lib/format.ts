/**
 * Display formatting.
 *
 * Every helper accepts `undefined` and renders an em dash for it. Unknown and
 * zero are different things — a price we have not fetched must never render as
 * "₹0.00", which reads as a real quote.
 */

export const EMPTY = "—";

export function formatCurrency(
  value: number | undefined,
  options: { decimals?: number; currency?: string } = {}
): string {
  if (value === undefined || !Number.isFinite(value)) return EMPTY;
  const { decimals = 2, currency = "₹" } = options;
  return `${currency}${value.toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

/** Signed currency, for P&L figures where direction matters. */
export function formatSignedCurrency(value: number | undefined, decimals = 2): string {
  if (value === undefined || !Number.isFinite(value)) return EMPTY;
  const sign = value >= 0 ? "+" : "−";
  return `${sign}₹${Math.abs(value).toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatPercent(value: number | undefined, decimals = 2): string {
  if (value === undefined || !Number.isFinite(value)) return EMPTY;
  return `${value >= 0 ? "+" : ""}${value.toFixed(decimals)}%`;
}

export function formatScore(value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) return EMPTY;
  return `${Math.round(value)} / 100`;
}

/** Indian numbering shorthand — 1.2 Cr, 3.4 L, 56.7 K. */
export function formatCompact(value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) return EMPTY;
  const abs = Math.abs(value);
  if (abs >= 1e7) return `${(value / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${(value / 1e5).toFixed(2)} L`;
  if (abs >= 1e3) return `${(value / 1e3).toFixed(1)} K`;
  return value.toLocaleString("en-IN");
}

export function formatRelativeTime(epochMs: number, now: number = Date.now()): string {
  const seconds = Math.max(0, Math.round((now - epochMs) / 1000));
  if (seconds < 60) return "just now";

  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.round(hours / 24);
  return days === 1 ? "yesterday" : `${days}d ago`;
}

/** Clock time in IST, which is the timezone the NSE session is quoted in. */
export function formatIstTime(value: string | number | Date): string {
  return new Date(value).toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

export function formatIstDate(value: string | number | Date): string {
  return new Date(value).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
  });
}
