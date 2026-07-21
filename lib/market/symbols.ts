import type { Instrument, PricePoint } from "../data/instruments";
import { EQUITY_IDS } from "../data/instruments";
import type { MarketPhase } from "./marketHours";

/** A quote as returned by the market API. */
export interface LiveQuote {
  id: string;
  ticker: string;
  yahooSymbol: string;
  price: number;
  prevPrice: number;
  dayChangePercent: number;
  dayHigh?: number;
  dayLow?: number;
  volume?: number;
  fiftyTwoWeekHigh?: number;
  fiftyTwoWeekLow?: number;
  currency: string;
  lastTradeAt?: number;
  /**
   * True when the instrument has not traded recently enough for `price` to be
   * a current market price (delisted, suspended, or matured).
   */
  isStale: boolean;
  /** Daily closes. Populated on `full` refreshes only. */
  history: PricePoint[];
  /** Current-session closes. */
  intraday: PricePoint[];
  volatilityScore?: number;
  momentumScore?: number;
  growthScore?: number;
  valuationScore?: number;
  riskRating?: "Low" | "Medium" | "High";
  updatedAt: string;
}

export interface QuotesApiResponse {
  ok: boolean;
  source: "yahoo-finance-nse";
  mode: "fast" | "full";
  /** Trading phase at the time the response was built. */
  phase: MarketPhase;
  /** When the underlying data was fetched from upstream. */
  fetchedAt: string;
  /** True when this response came from the server cache. */
  cached: boolean;
  /** True when upstream failed and this is last-known-good data. */
  stale: boolean;
  quotes: LiveQuote[];
  errors?: string[];
}

/** Equities only, in universe order — used by the market ticker. */
export function getEquities(instruments: Instrument[]): Instrument[] {
  const order = new Map(EQUITY_IDS.map((id, index) => [id, index]));
  return instruments
    .filter(i => order.has(i.id))
    .sort((a, b) => order.get(a.id)! - order.get(b.id)!);
}
