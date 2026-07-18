import { LIVE_MARKET_SYMBOLS, type LiveQuote } from "./symbols";

export type QuoteFetchMode = "fast" | "full";

interface YahooChartResult {
  meta?: {
    regularMarketPrice?: number;
    chartPreviousClose?: number;
    previousClose?: number;
    shortName?: string;
    longName?: string;
    symbol?: string;
    fiftyTwoWeekHigh?: number;
    fiftyTwoWeekLow?: number;
    regularMarketVolume?: number;
  };
  timestamp?: number[];
  indicators?: {
    quote?: Array<{ close?: Array<number | null> }>;
  };
}

function num(n: unknown, fallback = 0): number {
  const v = typeof n === "number" ? n : Number(n);
  return Number.isFinite(v) ? v : fallback;
}

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, n));
}

/** Derive scoring signals from real daily closes (no invented fundamentals). */
function deriveScores(closes: number[], price: number, week52High?: number, week52Low?: number) {
  const returns: number[] = [];
  for (let i = 1; i < closes.length; i++) {
    if (closes[i - 1] > 0) returns.push((closes[i] - closes[i - 1]) / closes[i - 1]);
  }

  const mean = returns.length ? returns.reduce((a, b) => a + b, 0) / returns.length : 0;
  const variance = returns.length
    ? returns.reduce((a, r) => a + (r - mean) ** 2, 0) / returns.length
    : 0;
  const dailyVol = Math.sqrt(variance);
  const annualizedVolPct = dailyVol * Math.sqrt(252) * 100;

  const last = closes[closes.length - 1] || price;
  const monthAgo = closes[Math.max(0, closes.length - 22)] || last;
  const start = closes[0] || last;
  const monthReturn = monthAgo > 0 ? ((last - monthAgo) / monthAgo) * 100 : 0;
  const periodReturn = start > 0 ? ((last - start) / start) * 100 : 0;

  const momentumScore = clamp(50 + monthReturn * 4);
  const growthScore = clamp(50 + periodReturn * 2.5);
  const volatilityScore = clamp(annualizedVolPct * 2.2);

  let valuationScore = 50;
  if (week52High && week52Low && week52High > week52Low) {
    const pos = (price - week52Low) / (week52High - week52Low);
    valuationScore = clamp(100 - pos * 100);
  }

  let riskRating: "Low" | "Medium" | "High" = "Medium";
  if (volatilityScore < 28) riskRating = "Low";
  else if (volatilityScore > 55) riskRating = "High";

  return {
    momentumScore: Math.round(momentumScore),
    volatilityScore: Math.round(volatilityScore),
    growthScore: Math.round(growthScore),
    valuationScore: Math.round(valuationScore),
    riskRating,
  };
}

async function fetchYahooChart(
  yahoo: string,
  mode: QuoteFetchMode
): Promise<YahooChartResult | null> {
  // fast = light intraday poll for 3s updates; full = 3mo history for charts/scores
  const qs =
    mode === "fast"
      ? "range=1d&interval=1m"
      : "range=3mo&interval=1d";
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahoo)}?${qs}`;
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) return null;
  const json = (await res.json()) as { chart?: { result?: YahooChartResult[] | null; error?: unknown } };
  return json.chart?.result?.[0] ?? null;
}

function parseQuote(
  id: string,
  ticker: string,
  yahoo: string,
  chart: YahooChartResult,
  mode: QuoteFetchMode
): LiveQuote | null {
  const meta = chart.meta;
  if (!meta) return null;

  const closes = (chart.indicators?.quote?.[0]?.close ?? [])
    .filter((c): c is number => typeof c === "number" && Number.isFinite(c) && c > 0)
    .map(c => Number(c.toFixed(2)));

  const price = num(meta.regularMarketPrice, closes[closes.length - 1] ?? 0);
  if (price <= 0) return null;

  // On 1d charts, chartPreviousClose is the prior session close (correct for day %).
  // On 3mo charts, prefer previous daily bar.
  const prevPrice =
    mode === "fast"
      ? num(meta.chartPreviousClose ?? meta.previousClose, price)
      : (() => {
          const prevFromHistory = closes.length >= 2 ? closes[closes.length - 2] : 0;
          return prevFromHistory > 0
            ? prevFromHistory
            : num(meta.chartPreviousClose ?? meta.previousClose, price);
        })();

  const dayChangePercent =
    prevPrice > 0 ? Number((((price - prevPrice) / prevPrice) * 100).toFixed(2)) : 0;

  const week52High = num(meta.fiftyTwoWeekHigh) || undefined;
  const week52Low = num(meta.fiftyTwoWeekLow) || undefined;

  let history90D: number[] = [];
  let scores = {
    momentumScore: 50,
    volatilityScore: 40,
    growthScore: 50,
    valuationScore: 50,
    riskRating: "Medium" as "Low" | "Medium" | "High",
  };

  if (mode === "full") {
    history90D = closes.slice(-90);
    if (history90D.length === 0) history90D = [price];
    else history90D = [...history90D.slice(0, -1), price];
    scores = deriveScores(history90D, price, week52High, week52Low);
  } else {
    // Keep a short intraday trail for sparklines; client merges onto existing 90D history
    history90D = closes.slice(-30);
    if (history90D.length === 0) history90D = [price];
    else history90D = [...history90D.slice(0, -1), price];
    if (week52High && week52Low) {
      scores = deriveScores(history90D, price, week52High, week52Low);
    }
  }

  return {
    id,
    ticker,
    yahoo,
    price: Number(price.toFixed(2)),
    prevPrice: Number(prevPrice.toFixed(2)),
    dayChangePercent,
    history90D,
    name: meta.longName || meta.shortName,
    fiftyTwoWeekHigh: week52High,
    fiftyTwoWeekLow: week52Low,
    volume: num(meta.regularMarketVolume) || undefined,
    ...scores,
    updatedAt: new Date().toISOString(),
  };
}

/** Fetch live NSE quotes for every listed instrument. */
export async function fetchAllLiveQuotes(
  mode: QuoteFetchMode = "full"
): Promise<{ quotes: LiveQuote[]; errors: string[]; mode: QuoteFetchMode }> {
  const errors: string[] = [];
  const quotes: LiveQuote[] = [];

  // Larger batches for fast polls so a full cycle finishes within ~3s
  const batchSize = mode === "fast" ? 10 : 6;
  for (let i = 0; i < LIVE_MARKET_SYMBOLS.length; i += batchSize) {
    const batch = LIVE_MARKET_SYMBOLS.slice(i, i + batchSize);
    const results = await Promise.all(
      batch.map(async ({ id, yahoo, ticker }) => {
        try {
          const chart = await fetchYahooChart(yahoo, mode);
          if (!chart) {
            errors.push(`${ticker}: no data`);
            return null;
          }
          const quote = parseQuote(id, ticker, yahoo, chart, mode);
          if (!quote) {
            errors.push(`${ticker}: parse failed`);
            return null;
          }
          return quote;
        } catch {
          errors.push(`${ticker}: fetch failed`);
          return null;
        }
      })
    );
    for (const q of results) {
      if (q) quotes.push(q);
    }
  }

  return { quotes, errors, mode };
}
