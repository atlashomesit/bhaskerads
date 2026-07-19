/**
 * NSE trading session helpers.
 *
 * The exchange runs 09:15–15:30 IST, Monday–Friday. Everything here works in
 * IST regardless of where the server is deployed, so a box in UTC or US/Pacific
 * still agrees with the exchange about whether the market is open.
 */

export type MarketPhase = "open" | "pre-open" | "closed" | "weekend";

const IST_OFFSET_MINUTES = 5 * 60 + 30;

/** Wall-clock fields for `date` as observed in IST. */
function istParts(date: Date): { weekday: number; minutesOfDay: number } {
  const istMillis = date.getTime() + IST_OFFSET_MINUTES * 60_000;
  const ist = new Date(istMillis);
  return {
    // getUTC* on the shifted timestamp yields IST wall-clock values.
    weekday: ist.getUTCDay(),
    minutesOfDay: ist.getUTCHours() * 60 + ist.getUTCMinutes(),
  };
}

const PRE_OPEN_START = 9 * 60;       // 09:00 IST
const SESSION_START = 9 * 60 + 15;   // 09:15 IST
const SESSION_END = 15 * 60 + 30;    // 15:30 IST

/**
 * Which phase the NSE session is in.
 *
 * Note: this deliberately does not model exchange trading holidays. Those come
 * from a published NSE calendar that changes yearly; on a holiday the app falls
 * back to serving the last cached close, which is the correct display anyway.
 */
export function getMarketPhase(now: Date = new Date()): MarketPhase {
  const { weekday, minutesOfDay } = istParts(now);

  if (weekday === 0 || weekday === 6) return "weekend";
  if (minutesOfDay >= SESSION_START && minutesOfDay < SESSION_END) return "open";
  if (minutesOfDay >= PRE_OPEN_START && minutesOfDay < SESSION_START) return "pre-open";
  return "closed";
}

export function isMarketOpen(now: Date = new Date()): boolean {
  return getMarketPhase(now) === "open";
}

/**
 * How long a quote stays fresh, in ms.
 *
 * Prices only move while the session is live, so once it closes the same
 * last-traded price is valid until the next open. Polling Yahoo every few
 * seconds overnight is pure waste and the fastest way to get rate limited.
 */
export function quoteTtlMs(mode: "fast" | "full", now: Date = new Date()): number {
  const phase = getMarketPhase(now);

  if (phase === "open") {
    return mode === "fast" ? 15_000 : 10 * 60_000;
  }
  if (phase === "pre-open") {
    return mode === "fast" ? 60_000 : 10 * 60_000;
  }
  // Closed or weekend: the close is final until the next session.
  return 15 * 60_000;
}

/** Human-facing label for the live/stale badge in the UI. */
export function marketPhaseLabel(phase: MarketPhase): string {
  switch (phase) {
    case "open":
      return "NSE Live";
    case "pre-open":
      return "NSE Pre-open";
    case "weekend":
      return "Market closed · Weekend";
    default:
      return "Market closed";
  }
}
