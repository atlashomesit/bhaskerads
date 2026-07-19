import type { LiveQuote } from "./symbols";
import { getMarketPhase, quoteTtlMs, type MarketPhase } from "./marketHours";
import { fetchAllLiveQuotes, type QuoteFetchMode } from "./yahoo";

/**
 * Server-side quote cache.
 *
 * Without this, every open browser tab drove its own upstream fan-out: 38
 * symbols every 3 seconds, i.e. ~12 requests/second to Yahoo *per viewer*. Two
 * users was enough to get the deploy's IP throttled. Now the upstream fetch
 * happens at most once per TTL for the whole process, no matter how many
 * clients are connected, and concurrent misses share one in-flight request.
 */

export interface CachedSnapshot {
  quotes: LiveQuote[];
  /** When the upstream data was actually fetched. */
  fetchedAt: string;
  mode: QuoteFetchMode;
  phase: MarketPhase;
  errors: string[];
  /** True when served from cache rather than a fresh upstream call. */
  cached: boolean;
  /** True when upstream failed and this is the last known good data. */
  stale: boolean;
  /**
   * True when this request joined an already in-flight upstream fetch instead
   * of starting its own. Distinguished from a plain miss so the coalescing can
   * be observed in production rather than assumed.
   */
  coalesced: boolean;
}

interface CacheEntry {
  quotes: LiveQuote[];
  fetchedAt: number;
  errors: string[];
}

const cache = new Map<QuoteFetchMode, CacheEntry>();
const inFlight = new Map<QuoteFetchMode, Promise<CacheEntry>>();

/**
 * `full` carries 3-month history and derived scores; `fast` only carries the
 * live price. When a fast poll is a cache miss we still want history-bearing
 * fields to survive, so fast results are merged onto the newest full snapshot.
 */
function mergeOntoFull(fast: LiveQuote[]): LiveQuote[] {
  const full = cache.get("full");
  if (!full) return fast;

  const fullById = new Map(full.quotes.map(q => [q.id, q]));
  return fast.map(q => {
    const base = fullById.get(q.id);
    if (!base) return q;
    return {
      ...base,
      // Live fields win; history and derived scores come from the full pull.
      price: q.price,
      prevPrice: q.prevPrice,
      dayChangePercent: q.dayChangePercent,
      dayHigh: q.dayHigh ?? base.dayHigh,
      dayLow: q.dayLow ?? base.dayLow,
      volume: q.volume ?? base.volume,
      intraday: q.intraday ?? base.intraday,
      updatedAt: q.updatedAt,
    };
  });
}

async function refresh(mode: QuoteFetchMode): Promise<CacheEntry> {
  const { quotes, errors } = await fetchAllLiveQuotes(mode);

  if (quotes.length === 0) {
    // Upstream gave us nothing usable. Keep whatever we had rather than
    // blanking every price in the UI.
    const previous = cache.get(mode);
    if (previous) return previous;
    throw new Error(errors[0] ?? "Market data unavailable");
  }

  const entry: CacheEntry = {
    quotes: mode === "fast" ? mergeOntoFull(quotes) : quotes,
    fetchedAt: Date.now(),
    errors,
  };
  cache.set(mode, entry);
  return entry;
}

/**
 * Read quotes, fetching upstream only when the cached copy has aged past its
 * TTL. Concurrent callers that miss together await the same request.
 */
export async function getQuotes(mode: QuoteFetchMode): Promise<CachedSnapshot> {
  const now = new Date();
  const phase = getMarketPhase(now);
  const ttl = quoteTtlMs(mode, now);
  const entry = cache.get(mode);

  const fresh = entry !== undefined && Date.now() - entry.fetchedAt < ttl;
  if (fresh) {
    return {
      quotes: entry.quotes,
      fetchedAt: new Date(entry.fetchedAt).toISOString(),
      mode,
      phase,
      errors: entry.errors,
      cached: true,
      stale: false,
      coalesced: false,
    };
  }

  let pending = inFlight.get(mode);
  const coalesced = pending !== undefined;
  if (!pending) {
    pending = refresh(mode).finally(() => inFlight.delete(mode));
    inFlight.set(mode, pending);
  }

  try {
    const next = await pending;
    return {
      quotes: next.quotes,
      fetchedAt: new Date(next.fetchedAt).toISOString(),
      mode,
      phase,
      errors: next.errors,
      cached: false,
      stale: false,
      coalesced,
    };
  } catch (err) {
    // Upstream is down and we have no entry for this mode. A `full` snapshot
    // is still better than an empty screen.
    const fallback = entry ?? cache.get("full");
    if (!fallback) throw err;
    return {
      quotes: fallback.quotes,
      fetchedAt: new Date(fallback.fetchedAt).toISOString(),
      mode,
      phase,
      errors: [err instanceof Error ? err.message : "Market data unavailable"],
      cached: true,
      stale: true,
      coalesced,
    };
  }
}

/** Test/diagnostic hook — drops all cached quotes. */
export function clearQuoteCache(): void {
  cache.clear();
  inFlight.clear();
}
