import type { Instrument } from "../mock/mockData";

/** Every instrument the app prices live from Yahoo Finance (NSE). */
export const LIVE_MARKET_SYMBOLS: { id: string; yahoo: string; ticker: string }[] = [
  // Top equities
  { id: "reliance", yahoo: "RELIANCE.NS", ticker: "RELIANCE" },
  { id: "tcs", yahoo: "TCS.NS", ticker: "TCS" },
  { id: "hdfcbank", yahoo: "HDFCBANK.NS", ticker: "HDFCBANK" },
  { id: "infy", yahoo: "INFY.NS", ticker: "INFY" },
  { id: "icicibank", yahoo: "ICICIBANK.NS", ticker: "ICICIBANK" },
  { id: "tatamotors", yahoo: "TMPV.NS", ticker: "TMPV" },
  { id: "itc", yahoo: "ITC.NS", ticker: "ITC" },
  { id: "airtel", yahoo: "BHARTIARTL.NS", ticker: "BHARTIARTL" },
  { id: "sbi", yahoo: "SBIN.NS", ticker: "SBIN" },
  { id: "larsentoubro", yahoo: "LT.NS", ticker: "LT" },
  { id: "sunpharma", yahoo: "SUNPHARMA.NS", ticker: "SUNPHARMA" },
  { id: "wipro", yahoo: "WIPRO.NS", ticker: "WIPRO" },
  { id: "tatasteel", yahoo: "TATASTEEL.NS", ticker: "TATASTEEL" },
  { id: "titan", yahoo: "TITAN.NS", ticker: "TITAN" },
  { id: "adanigreen", yahoo: "ADANIGREEN.NS", ticker: "ADANIGREEN" },
  { id: "axisbank", yahoo: "AXISBANK.NS", ticker: "AXISBANK" },
  { id: "bajfinance", yahoo: "BAJFINANCE.NS", ticker: "BAJFINANCE" },
  { id: "hindunilvr", yahoo: "HINDUNILVR.NS", ticker: "HINDUNILVR" },
  { id: "kotakbank", yahoo: "KOTAKBANK.NS", ticker: "KOTAKBANK" },
  { id: "maruti", yahoo: "MARUTI.NS", ticker: "MARUTI" },
  // NSE ETFs (replaces simulated mutual-fund NAVs)
  { id: "niftybees", yahoo: "NIFTYBEES.NS", ticker: "NIFTYBEES" },
  { id: "hdfcnifty50", yahoo: "HDFCNIFTY.NS", ticker: "HDFCNIFTY" },
  { id: "setfnifty50", yahoo: "SETFNIF50.NS", ticker: "SETFNIF50" },
  { id: "juniorbees", yahoo: "JUNIORBEES.NS", ticker: "JUNIORBEES" },
  { id: "mid150bees", yahoo: "MID150BEES.NS", ticker: "MID150BEES" },
  { id: "bankbees", yahoo: "BANKBEES.NS", ticker: "BANKBEES" },
  { id: "itbees", yahoo: "ITBEES.NS", ticker: "ITBEES" },
  { id: "infrabees", yahoo: "INFRABEES.NS", ticker: "INFRABEES" },
  { id: "goldbees", yahoo: "GOLDBEES.NS", ticker: "GOLDBEES" },
  { id: "silverbees", yahoo: "SILVERBEES.NS", ticker: "SILVERBEES" },
  { id: "liquidbees", yahoo: "LIQUIDBEES.NS", ticker: "LIQUIDBEES" },
  { id: "sdl26bees", yahoo: "SDL26BEES.NS", ticker: "SDL26BEES" },
  { id: "mon100", yahoo: "MON100.NS", ticker: "MON100" },
  { id: "cpseetf", yahoo: "CPSEETF.NS", ticker: "CPSEETF" },
  { id: "autobees", yahoo: "AUTOBEES.NS", ticker: "AUTOBEES" },
  { id: "pharmabees", yahoo: "PHARMABEES.NS", ticker: "PHARMABEES" },
  { id: "consumbees", yahoo: "CONSUMBEES.NS", ticker: "CONSUMBEES" },
  { id: "psubank", yahoo: "PSUBANK.NS", ticker: "PSUBANK" },
];

/** @deprecated use LIVE_MARKET_SYMBOLS */
export const LIVE_STOCK_SYMBOLS = LIVE_MARKET_SYMBOLS.filter(s =>
  ![
    "niftybees", "hdfcnifty50", "setfnifty50", "juniorbees", "mid150bees", "bankbees",
    "itbees", "infrabees", "goldbees", "silverbees", "liquidbees", "sdl26bees", "mon100",
    "cpseetf", "autobees", "pharmabees", "consumbees", "psubank",
  ].includes(s.id)
);

export const TOP_20_STOCK_IDS = LIVE_STOCK_SYMBOLS.map(s => s.id);

export interface LiveQuote {
  id: string;
  ticker: string;
  yahoo: string;
  price: number;
  prevPrice: number;
  dayChangePercent: number;
  history90D: number[];
  name?: string;
  fiftyTwoWeekHigh?: number;
  fiftyTwoWeekLow?: number;
  volume?: number;
  momentumScore: number;
  volatilityScore: number;
  growthScore: number;
  valuationScore: number;
  riskRating: "Low" | "Medium" | "High";
  updatedAt: string;
}

export interface QuotesApiResponse {
  ok: boolean;
  source: "yahoo-finance-nse";
  mode?: "fast" | "full";
  updatedAt: string;
  quotes: LiveQuote[];
  errors?: string[];
}

export function getTop20FromInstruments(instruments: Instrument[]): Instrument[] {
  const order = new Map(TOP_20_STOCK_IDS.map((id, i) => [id, i]));
  return instruments
    .filter(i => order.has(i.id))
    .sort((a, b) => (order.get(a.id)! - order.get(b.id)!));
}
