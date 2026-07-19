export const BRAND_NAME = "InvestBright";

/**
 * Client poll intervals.
 *
 * These only control how often the browser asks *our* API. The server cache
 * decides how often anything reaches the exchange feed, so raising these costs
 * bandwidth but never upstream quota. They match the cache TTLs in
 * lib/market/marketHours.ts — polling faster than the TTL just re-serves the
 * same cached bytes.
 */
export const MARKET_REFRESH_MS = 15_000;

/** Full history + derived-signal refresh. */
export const MARKET_FULL_REFRESH_MS = 10 * 60_000;

/** Poll interval outside the trading session, when prices cannot move. */
export const MARKET_CLOSED_REFRESH_MS = 5 * 60_000;

/**
 * Regulatory identity.
 *
 * This build is an educational simulator and is NOT registered with SEBI.
 * Operating a real investment recommendation service in India requires
 * registration under the SEBI (Investment Advisers) Regulations, 2013 or the
 * SEBI (Research Analysts) Regulations, 2014.
 *
 * Set this only once a genuine registration has been granted. The previous
 * placeholder ("MOCK-RA-0123456789") was rendered in the UI in the same
 * position a real number would occupy, which is exactly the kind of thing a
 * regulator treats as a misrepresentation.
 */
export const SEBI_REGISTRATION_NO: string | null = null;
