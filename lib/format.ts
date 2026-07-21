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

/**
 * Finest precision any price in this app is known to. Quotes are rounded to
 * paisa on ingest, so rendering a third decimal would invent precision the
 * exchange never reported.
 */
const PRICE_DECIMALS = 2;

/**
 * Decimal places needed to keep axis ticks distinguishable.
 *
 * A fixed precision breaks at both ends of the price range this app covers.
 * Rounding to whole rupees turned LIQUIDBEES (which sits at ₹1000.00 and moves
 * by a paisa) into five identical "₹1000" ticks, and collapsed PHARMABEES
 * (~₹26) to three distinct labels across five gridlines. Precision is derived
 * from the step between ticks instead — but never beyond paisa.
 */
export function axisDecimals(min: number, max: number, tickCount = 4): number {
  const step = Math.abs(max - min) / Math.max(1, tickCount);
  if (!Number.isFinite(step) || step === 0) return PRICE_DECIMALS;
  if (step >= 10) return 0;
  if (step >= 1) return 1;
  return PRICE_DECIMALS;
}

/**
 * Number of gridlines that can carry distinct labels at the given precision.
 *
 * When a series barely moves, the honest fix is fewer ticks — not more
 * decimals. LIQUIDBEES spanning a single paisa supports exactly two distinct
 * labels; asking for five would either repeat them or fake sub-paisa detail.
 */
export function axisTickCount(min: number, max: number, max_ticks = 5): number {
  const span = Math.abs(max - min);
  if (!Number.isFinite(span) || span === 0) return 2;
  const smallestStep = Math.pow(10, -axisDecimals(min, max));
  const distinctSteps = Math.floor(span / smallestStep) + 1;
  return Math.max(2, Math.min(max_ticks, distinctSteps));
}

/**
 * Currency tick formatter scaled to the series it labels.
 *
 * Large values (portfolio totals) collapse to a "₹38k"-style short form, but
 * only when the span is wide enough that the rounding cannot produce repeated
 * labels; otherwise it falls back to full rupees.
 */
export function makeCurrencyTickFormatter(
  min: number,
  max: number
): (value: number | string) => string {
  const span = Math.abs(max - min);

  // Thousands shorthand is only safe when each tick step is >= ₹1000; below
  // that, two different values would render as the same "₹37k" label.
  if (min >= 100_000 && span / 4 >= 1_000) {
    return value => `₹${(Number(value) / 1000).toFixed(0)}k`;
  }

  const decimals = axisDecimals(min, max);
  return value =>
    `₹${Number(value).toLocaleString("en-IN", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}`;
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
