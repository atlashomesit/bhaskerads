import { NextRequest, NextResponse } from "next/server";
import { getQuotes } from "../../../../lib/market/quoteCache";
import { clientKey, rateLimit } from "../../../../lib/rateLimit";
import type { QuotesApiResponse } from "../../../../lib/market/symbols";
import { getUpstreamRequestCount, type QuoteFetchMode } from "../../../../lib/market/yahoo";

export const dynamic = "force-dynamic";

/**
 * Live NSE quotes.
 *
 * `?mode=fast` → current session prices.
 * `?mode=full` → plus a year of daily closes and derived signals.
 *
 * Responses are served from a shared server-side cache, so the number of
 * upstream requests is bounded by the cache TTL rather than by the number of
 * connected clients.
 */

/** Generous enough for normal polling, tight enough to stop a runaway tab. */
const REQUESTS_PER_MINUTE = 60;

export async function GET(req: NextRequest) {
  const limit = rateLimit(clientKey(req.headers), REQUESTS_PER_MINUTE, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }

  const mode: QuoteFetchMode =
    req.nextUrl.searchParams.get("mode") === "full" ? "full" : "fast";

  try {
    const snapshot = await getQuotes(mode);

    const body: QuotesApiResponse = {
      ok: true,
      source: "yahoo-finance-nse",
      mode,
      phase: snapshot.phase,
      fetchedAt: snapshot.fetchedAt,
      cached: snapshot.cached,
      stale: snapshot.stale,
      quotes: snapshot.quotes,
      errors: snapshot.errors.length ? snapshot.errors : undefined,
    };

    return NextResponse.json(body, {
      headers: {
        // The server cache is the source of truth; let shared caches help but
        // never serve a price that outlives a trading minute.
        "Cache-Control": "public, max-age=0, s-maxage=10, stale-while-revalidate=30",
        "X-Quote-Cache": snapshot.cached ? "HIT" : snapshot.coalesced ? "COALESCED" : "MISS",
        // Process-lifetime count of requests actually sent to the exchange
        // feed. Should track the cache TTL, never the client count.
        "X-Upstream-Requests": String(getUpstreamRequestCount()),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Market data unavailable";
    return NextResponse.json(
      { ok: false, source: "yahoo-finance-nse", mode, quotes: [], errors: [message] },
      { status: 503 }
    );
  }
}
