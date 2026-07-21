import { INSTRUMENT_DEFINITIONS, type PricePoint } from "../data/instruments";
import { deriveSignals } from "./signals";
import { isQuoteStale } from "./marketHours";
import type { LiveQuote } from "./symbols";

export type QuoteFetchMode = "fast" | "full";

/**
 * Yahoo Finance chart client.
 *
 * Only the public `v8/finance/chart` endpoint is used — it needs no API key
 * and no crumb. Fundamentals (P/E, dividend yield, market cap) live behind
 * `v10/quoteSummary`, which returns 401 without a crumb, so this module
 * deliberately returns none. See lib/market/signals.ts.
 *
 * This module does no caching. Call it through lib/market/quoteCache.ts.
 */

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

/** Upstream can hang; without a deadline one slow symbol stalls the batch. */
const REQUEST_TIMEOUT_MS = 8_000;

/** Concurrent upstream requests. Kept low to stay a polite client. */
const CONCURRENCY = 6;

/**
 * Count of HTTP requests actually sent upstream, process-lifetime.
 *
 * This is the number that matters for staying within Yahoo's tolerance: it
 * must track the cache TTL, not the number of connected clients. Exposed so
 * the behaviour can be asserted rather than assumed.
 */
let upstreamRequestCount = 0;

export function getUpstreamRequestCount(): number {
  return upstreamRequestCount;
}

interface YahooChartMeta {
  currency?: string;
  symbol?: string;
  regularMarketPrice?: number;
  chartPreviousClose?: number;
  previousClose?: number;
  regularMarketTime?: number;
  regularMarketDayHigh?: number;
  regularMarketDayLow?: number;
  regularMarketVolume?: number;
  fiftyTwoWeekHigh?: number;
  fiftyTwoWeekLow?: number;
  shortName?: string;
  longName?: string;
}

interface YahooChartResult {
  meta?: YahooChartMeta;
  timestamp?: number[];
  indicators?: { quote?: Array<{ close?: Array<number | null> }> };
}

/**
 * Calendar day of an instant, in IST — the timezone the exchange trades in.
 *
 * Comparing raw timestamps or UTC days would put a 15:30 IST close and a
 * 09:15 IST open on the same UTC day in some cases and different ones in
 * others; the exchange's own calendar is the only correct frame here.
 */
function istDayKey(epochMs: number): string {
  return new Date(epochMs + (5 * 60 + 30) * 60_000).toISOString().slice(0, 10);
}

function finiteOrUndefined(n: unknown): number | undefined {
  const v = typeof n === "number" ? n : Number(n);
  return Number.isFinite(v) && v !== 0 ? v : undefined;
}

/** Pair up Yahoo's parallel timestamp/close arrays, dropping null gaps. */
function toPricePoints(chart: YahooChartResult): PricePoint[] {
  const stamps = chart.timestamp ?? [];
  const closes = chart.indicators?.quote?.[0]?.close ?? [];
  const points: PricePoint[] = [];

  for (let i = 0; i < stamps.length; i++) {
    const close = closes[i];
    const stamp = stamps[i];
    if (typeof close !== "number" || !Number.isFinite(close) || close <= 0) continue;
    if (typeof stamp !== "number" || !Number.isFinite(stamp)) continue;
    points.push({ t: stamp * 1000, c: Number(close.toFixed(2)) });
  }
  return points;
}

async function fetchChart(
  symbol: string,
  range: string,
  interval: string
): Promise<YahooChartResult | null> {
  const url =
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}` +
    `?range=${range}&interval=${interval}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  upstreamRequestCount++;

  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) return null;

    const json = (await res.json()) as {
      chart?: { result?: YahooChartResult[] | null };
    };
    return json.chart?.result?.[0] ?? null;
  } finally {
    clearTimeout(timeout);
  }
}

function buildQuote(
  def: (typeof INSTRUMENT_DEFINITIONS)[number],
  intradayChart: YahooChartResult,
  dailyChart: YahooChartResult | null
): LiveQuote | null {
  const meta = intradayChart.meta;
  if (!meta) return null;

  const intraday = toPricePoints(intradayChart);
  const price =
    finiteOrUndefined(meta.regularMarketPrice) ?? intraday[intraday.length - 1]?.c;
  if (price === undefined || price <= 0) return null;

  // `chartPreviousClose` on a 1d chart is the prior session's close, which is
  // what the exchange quotes the day change against.
  const prevPrice =
    finiteOrUndefined(meta.chartPreviousClose) ??
    finiteOrUndefined(meta.previousClose) ??
    price;

  const dayChangePercent =
    prevPrice > 0 ? Number((((price - prevPrice) / prevPrice) * 100).toFixed(2)) : 0;

  const fiftyTwoWeekHigh = finiteOrUndefined(meta.fiftyTwoWeekHigh);
  const fiftyTwoWeekLow = finiteOrUndefined(meta.fiftyTwoWeekLow);

  const lastTradeAt = meta.regularMarketTime ? meta.regularMarketTime * 1000 : undefined;

  // Daily history is only pulled on a full refresh.
  const history = dailyChart ? toPricePoints(dailyChart) : [];

  // Track the chart's right edge to the live price — but only onto a bar that
  // is genuinely the same trading day. Yahoo's daily series sometimes lags the
  // live quote by a session, and blindly overwriting the last bar then rewrites
  // a *previous* day's settled close with today's price, silently corrupting
  // history. When the days differ, append instead of overwrite.
  if (history.length > 0 && lastTradeAt !== undefined) {
    const lastBar = history[history.length - 1];
    if (istDayKey(lastBar.t) === istDayKey(lastTradeAt)) {
      history[history.length - 1] = { ...lastBar, c: price };
    } else if (lastTradeAt > lastBar.t) {
      history.push({ t: lastTradeAt, c: price });
    }
  }

  const signals = history.length > 0
    ? deriveSignals(history, price, fiftyTwoWeekHigh, fiftyTwoWeekLow)
    : null;

  // Not currently trading: the "price" is the instrument's last-ever trade, and
  // `dayChangePercent` compares two closes from months ago. Both are reported
  // as-is but flagged, so the UI can stop presenting them as today's market.
  const isStale = isQuoteStale(lastTradeAt);

  return {
    id: def.id,
    ticker: def.ticker,
    yahooSymbol: def.yahooSymbol,
    price: Number(price.toFixed(2)),
    prevPrice: Number(prevPrice.toFixed(2)),
    dayChangePercent,
    dayHigh: finiteOrUndefined(meta.regularMarketDayHigh),
    dayLow: finiteOrUndefined(meta.regularMarketDayLow),
    volume: finiteOrUndefined(meta.regularMarketVolume),
    fiftyTwoWeekHigh,
    fiftyTwoWeekLow,
    currency: meta.currency ?? "INR",
    lastTradeAt,
    isStale,
    history,
    intraday,
    volatilityScore: signals?.volatilityScore,
    momentumScore: signals?.momentumScore,
    growthScore: signals?.growthScore,
    valuationScore: signals?.valuationScore,
    riskRating: signals?.riskRating,
    updatedAt: new Date().toISOString(),
  };
}

/** Run `task` over `items` with at most `limit` in flight at once. */
async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  task: (item: T) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;

  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await task(items[index]);
    }
  });

  await Promise.all(workers);
  return results;
}

/**
 * Fetch quotes for the whole universe.
 *
 * `fast` pulls only the current session (one request per symbol). `full` also
 * pulls a year of daily closes so charts and derived signals have real history.
 */
export async function fetchAllLiveQuotes(
  mode: QuoteFetchMode = "full"
): Promise<{ quotes: LiveQuote[]; errors: string[] }> {
  const errors: string[] = [];

  const settled = await mapWithConcurrency(
    INSTRUMENT_DEFINITIONS,
    CONCURRENCY,
    async def => {
      try {
        // 5m intraday: enough resolution for a 1D chart without 375 points.
        const intradayChart = await fetchChart(def.yahooSymbol, "1d", "5m");
        if (!intradayChart) {
          errors.push(`${def.ticker}: no market data`);
          return null;
        }

        const dailyChart =
          mode === "full" ? await fetchChart(def.yahooSymbol, "1y", "1d") : null;

        const quote = buildQuote(def, intradayChart, dailyChart);
        if (!quote) errors.push(`${def.ticker}: unparseable response`);
        return quote;
      } catch (err) {
        const reason = err instanceof Error ? err.message : "request failed";
        errors.push(`${def.ticker}: ${reason}`);
        return null;
      }
    }
  );

  return { quotes: settled.filter((q): q is LiveQuote => q !== null), errors };
}
