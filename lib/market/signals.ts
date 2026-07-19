import type { PricePoint } from "../data/instruments";

/**
 * Signals derived from observed price history.
 *
 * Everything here is computed from real closes the exchange actually printed.
 * Nothing is invented, and nothing depends on fundamentals (P/E, dividend
 * yield, market cap) because no free, unauthenticated source for those exists
 * — Yahoo's quoteSummary endpoint requires a crumb and returns 401 without one.
 * If a licensed fundamentals feed is added later, extend this module rather
 * than sprinkling ratios through the UI.
 */

export interface DerivedSignals {
  /** Annualised volatility, rescaled to 0–100. Higher = more volatile. */
  volatilityScore: number;
  /** 1-month price trend, rescaled to 0–100. 50 = flat. */
  momentumScore: number;
  /** Full-window price trend, rescaled to 0–100. 50 = flat. */
  growthScore: number;
  /** Position in the 52-week range, inverted. 100 = at the 52w low. */
  valuationScore: number;
  riskRating: "Low" | "Medium" | "High";
  /** Number of closes the signals were computed from. */
  sampleSize: number;
}

const TRADING_DAYS_PER_YEAR = 252;
const TRADING_DAYS_PER_MONTH = 22;

/** Minimum closes before the derived signals mean anything. */
export const MIN_HISTORY_FOR_SIGNALS = 20;

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, n));
}

/**
 * Annualised standard deviation of daily log returns, as a percentage.
 *
 * Log returns rather than simple returns so that a +10% day and a -10% day
 * contribute symmetrically, and the sample (n-1) denominator so short windows
 * are not biased low.
 */
function annualisedVolatilityPct(closes: number[]): number {
  const returns: number[] = [];
  for (let i = 1; i < closes.length; i++) {
    if (closes[i - 1] > 0 && closes[i] > 0) {
      returns.push(Math.log(closes[i] / closes[i - 1]));
    }
  }
  if (returns.length < 2) return 0;

  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance =
    returns.reduce((acc, r) => acc + (r - mean) ** 2, 0) / (returns.length - 1);

  return Math.sqrt(variance) * Math.sqrt(TRADING_DAYS_PER_YEAR) * 100;
}

/**
 * Derive scoring signals from a price history.
 *
 * Returns `null` when there is not enough history to say anything honest —
 * callers must render "—" rather than substituting a default like 50, which
 * would read as a real measurement.
 */
export function deriveSignals(
  history: PricePoint[],
  price: number,
  fiftyTwoWeekHigh?: number,
  fiftyTwoWeekLow?: number
): DerivedSignals | null {
  const closes = history.map(p => p.c).filter(c => Number.isFinite(c) && c > 0);
  if (closes.length < MIN_HISTORY_FOR_SIGNALS) return null;

  const last = price > 0 ? price : closes[closes.length - 1];
  const first = closes[0];
  const monthAgo = closes[Math.max(0, closes.length - 1 - TRADING_DAYS_PER_MONTH)];

  const monthReturnPct = monthAgo > 0 ? ((last - monthAgo) / monthAgo) * 100 : 0;
  const windowReturnPct = first > 0 ? ((last - first) / first) * 100 : 0;

  const volPct = annualisedVolatilityPct(closes);

  // A ~45% annualised vol maps to the top of the scale; Indian large caps
  // typically sit in the 15–35% band, so this keeps the scale discriminating.
  const volatilityScore = clamp((volPct / 45) * 100);

  // ±12% over a month spans most of the scale.
  const momentumScore = clamp(50 + (monthReturnPct / 12) * 50);
  // ±30% over the full window spans most of the scale.
  const growthScore = clamp(50 + (windowReturnPct / 30) * 50);

  let valuationScore = 50;
  if (
    fiftyTwoWeekHigh !== undefined &&
    fiftyTwoWeekLow !== undefined &&
    fiftyTwoWeekHigh > fiftyTwoWeekLow
  ) {
    const positionInRange = (last - fiftyTwoWeekLow) / (fiftyTwoWeekHigh - fiftyTwoWeekLow);
    // Near the 52-week low scores high: cheaper relative to its own range.
    // This is a range position, not a valuation multiple — see the caveat in
    // the UI copy.
    valuationScore = clamp(100 - positionInRange * 100);
  }

  let riskRating: "Low" | "Medium" | "High" = "Medium";
  if (volatilityScore < 30) riskRating = "Low";
  else if (volatilityScore > 60) riskRating = "High";

  return {
    volatilityScore: Math.round(volatilityScore),
    momentumScore: Math.round(momentumScore),
    growthScore: Math.round(growthScore),
    valuationScore: Math.round(valuationScore),
    riskRating,
    sampleSize: closes.length,
  };
}
