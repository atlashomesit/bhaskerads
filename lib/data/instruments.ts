/**
 * The tradable universe.
 *
 * This file defines *what* each instrument is — identity, listing venue,
 * classification. It deliberately holds no prices, no history and no
 * fundamentals: every number the UI shows is fetched live from the exchange
 * feed at runtime. An instrument with no live data yet renders as "—" rather
 * than as a plausible-looking placeholder.
 */

export type InstrumentCategory = "stock" | "etf";

export type Sector =
  | "Technology"
  | "Telecom"
  | "Energy"
  | "Financial Services"
  | "Consumer Goods"
  | "Healthcare"
  | "Automobile"
  | "Green Energy"
  | "Infrastructure"
  | "Metals"
  | "Debt"
  | "Precious Metals"
  | "Diversified";

/** A single close, tagged with the epoch-ms timestamp the exchange reported. */
export interface PricePoint {
  t: number;
  c: number;
}

/** Static identity of a listed instrument. */
export interface InstrumentDefinition {
  id: string;
  ticker: string;
  name: string;
  category: InstrumentCategory;
  sector: Sector;
  /** Yahoo Finance symbol used to price this instrument. */
  yahooSymbol: string;
}

/**
 * Live market state, merged onto the definition at runtime.
 *
 * Every field is optional because a feed outage must degrade to "unknown"
 * rather than to a wrong number.
 */
export interface InstrumentQuote {
  price?: number;
  prevPrice?: number;
  dayChangePercent?: number;
  dayHigh?: number;
  dayLow?: number;
  volume?: number;
  fiftyTwoWeekHigh?: number;
  fiftyTwoWeekLow?: number;
  currency?: string;
  /** Daily closes, oldest first. Empty until the first full refresh lands. */
  history: PricePoint[];
  /** Intraday closes for the current session, oldest first. */
  intraday: PricePoint[];
  /** Exchange timestamp of the last trade, epoch ms. */
  lastTradeAt?: number;
  /**
   * True when the instrument is no longer actively trading, so `price` is a
   * historical last trade rather than a current quote. Such instruments are
   * shown with their real last-traded price but cannot be traded, and their
   * day change is suppressed rather than displayed as today's move.
   */
  isStale?: boolean;

  // Signals derived from real price history. See lib/market/signals.ts.
  volatilityScore?: number;
  momentumScore?: number;
  valuationScore?: number;
  growthScore?: number;
  riskRating?: "Low" | "Medium" | "High";

  /** False until a successful quote has been merged in. */
  hasLiveData: boolean;
}

export type Instrument = InstrumentDefinition & InstrumentQuote;

export interface UserPortfolioHolding {
  instrumentId: string;
  quantity: number;
  /** Weighted-average cost basis. Current value is always derived live. */
  avgBuyPrice: number;
}

export type RiskAppetite = "conservative" | "balanced" | "aggressive";
export type Horizon = "short" | "medium" | "long";
export type Goal = "wealth" | "income" | "diversification";

export interface UserProfile {
  name: string;
  email?: string;
  image?: string;
  authProvider?: "google" | "demo";
  riskAppetite: RiskAppetite;
  horizon: Horizon;
  goals: Goal[];
  cashBalance: number;
}

/**
 * NSE-listed equities and ETFs priced by the app.
 *
 * Note on Tata Motors: the company demerged in 2025. `TATAMOTORS.NS` no longer
 * resolves; passenger vehicles now list as `TMPV.NS`.
 */
export const INSTRUMENT_DEFINITIONS: InstrumentDefinition[] = [
  // ── Equities ──
  { id: "reliance",     ticker: "RELIANCE",   name: "Reliance Industries Ltd.",            category: "stock", sector: "Energy",             yahooSymbol: "RELIANCE.NS" },
  { id: "tcs",          ticker: "TCS",        name: "Tata Consultancy Services Ltd.",      category: "stock", sector: "Technology",         yahooSymbol: "TCS.NS" },
  { id: "hdfcbank",     ticker: "HDFCBANK",   name: "HDFC Bank Ltd.",                      category: "stock", sector: "Financial Services", yahooSymbol: "HDFCBANK.NS" },
  { id: "infy",         ticker: "INFY",       name: "Infosys Ltd.",                        category: "stock", sector: "Technology",         yahooSymbol: "INFY.NS" },
  { id: "icicibank",    ticker: "ICICIBANK",  name: "ICICI Bank Ltd.",                     category: "stock", sector: "Financial Services", yahooSymbol: "ICICIBANK.NS" },
  { id: "tmpv",         ticker: "TMPV",       name: "Tata Motors Passenger Vehicles Ltd.", category: "stock", sector: "Automobile",         yahooSymbol: "TMPV.NS" },
  { id: "itc",          ticker: "ITC",        name: "ITC Ltd.",                            category: "stock", sector: "Consumer Goods",     yahooSymbol: "ITC.NS" },
  { id: "airtel",       ticker: "BHARTIARTL", name: "Bharti Airtel Ltd.",                  category: "stock", sector: "Telecom",            yahooSymbol: "BHARTIARTL.NS" },
  { id: "adanigreen",   ticker: "ADANIGREEN", name: "Adani Green Energy Ltd.",             category: "stock", sector: "Green Energy",       yahooSymbol: "ADANIGREEN.NS" },
  { id: "larsentoubro", ticker: "LT",         name: "Larsen & Toubro Ltd.",                category: "stock", sector: "Infrastructure",     yahooSymbol: "LT.NS" },
  { id: "sunpharma",    ticker: "SUNPHARMA",  name: "Sun Pharmaceutical Industries Ltd.",  category: "stock", sector: "Healthcare",         yahooSymbol: "SUNPHARMA.NS" },
  { id: "wipro",        ticker: "WIPRO",      name: "Wipro Ltd.",                          category: "stock", sector: "Technology",         yahooSymbol: "WIPRO.NS" },
  { id: "tatasteel",    ticker: "TATASTEEL",  name: "Tata Steel Ltd.",                     category: "stock", sector: "Metals",             yahooSymbol: "TATASTEEL.NS" },
  { id: "sbi",          ticker: "SBIN",       name: "State Bank of India",                 category: "stock", sector: "Financial Services", yahooSymbol: "SBIN.NS" },
  { id: "titan",        ticker: "TITAN",      name: "Titan Company Ltd.",                  category: "stock", sector: "Consumer Goods",     yahooSymbol: "TITAN.NS" },
  { id: "axisbank",     ticker: "AXISBANK",   name: "Axis Bank Ltd.",                      category: "stock", sector: "Financial Services", yahooSymbol: "AXISBANK.NS" },
  { id: "bajfinance",   ticker: "BAJFINANCE", name: "Bajaj Finance Ltd.",                  category: "stock", sector: "Financial Services", yahooSymbol: "BAJFINANCE.NS" },
  { id: "hindunilvr",   ticker: "HINDUNILVR", name: "Hindustan Unilever Ltd.",             category: "stock", sector: "Consumer Goods",     yahooSymbol: "HINDUNILVR.NS" },
  { id: "kotakbank",    ticker: "KOTAKBANK",  name: "Kotak Mahindra Bank Ltd.",            category: "stock", sector: "Financial Services", yahooSymbol: "KOTAKBANK.NS" },
  { id: "maruti",       ticker: "MARUTI",     name: "Maruti Suzuki India Ltd.",            category: "stock", sector: "Automobile",         yahooSymbol: "MARUTI.NS" },

  // ── ETFs ──
  { id: "niftybees",   ticker: "NIFTYBEES",  name: "Nippon India ETF Nifty 50 BeES",              category: "etf", sector: "Diversified",         yahooSymbol: "NIFTYBEES.NS" },
  { id: "hdfcnifty50", ticker: "HDFCNIFTY",  name: "HDFC Nifty 50 ETF",                           category: "etf", sector: "Diversified",         yahooSymbol: "HDFCNIFTY.NS" },
  { id: "setfnifty50", ticker: "SETFNIF50",  name: "SBI Nifty 50 ETF",                            category: "etf", sector: "Diversified",         yahooSymbol: "SETFNIF50.NS" },
  { id: "juniorbees",  ticker: "JUNIORBEES", name: "Nippon India ETF Nifty Next 50 Junior BeES",  category: "etf", sector: "Diversified",         yahooSymbol: "JUNIORBEES.NS" },
  { id: "mid150bees",  ticker: "MID150BEES", name: "Nippon India ETF Nifty Midcap 150",           category: "etf", sector: "Diversified",         yahooSymbol: "MID150BEES.NS" },
  { id: "bankbees",    ticker: "BANKBEES",   name: "Nippon India ETF Nifty Bank BeES",            category: "etf", sector: "Financial Services",  yahooSymbol: "BANKBEES.NS" },
  { id: "itbees",      ticker: "ITBEES",     name: "Nippon India ETF Nifty IT",                   category: "etf", sector: "Technology",          yahooSymbol: "ITBEES.NS" },
  { id: "infrabees",   ticker: "INFRABEES",  name: "Nippon India ETF Nifty Infrastructure BeES",  category: "etf", sector: "Infrastructure",      yahooSymbol: "INFRABEES.NS" },
  { id: "goldbees",    ticker: "GOLDBEES",   name: "Nippon India ETF Gold BeES",                  category: "etf", sector: "Precious Metals",     yahooSymbol: "GOLDBEES.NS" },
  { id: "silverbees",  ticker: "SILVERBEES", name: "Nippon India Silver ETF",                     category: "etf", sector: "Precious Metals",     yahooSymbol: "SILVERBEES.NS" },
  { id: "liquidbees",  ticker: "LIQUIDBEES", name: "Nippon India ETF Nifty 1D Rate Liquid BeES",  category: "etf", sector: "Debt",                yahooSymbol: "LIQUIDBEES.NS" },
  // SDL26BEES (Nifty SDL Apr 2026 Top 20) is deliberately absent: it is a
  // target-maturity ETF that matured in April 2026 and last traded 2026-04-27.
  // Yahoo still returns its final trade as `regularMarketPrice`, so listing it
  // put a months-old price on the board as though it were live.
  { id: "mon100",      ticker: "MON100",     name: "Motilal Oswal NASDAQ 100 ETF",                category: "etf", sector: "Technology",          yahooSymbol: "MON100.NS" },
  { id: "cpseetf",     ticker: "CPSEETF",    name: "CPSE ETF",                                    category: "etf", sector: "Energy",              yahooSymbol: "CPSEETF.NS" },
  { id: "autobees",    ticker: "AUTOBEES",   name: "Nippon India Nifty Auto ETF",                 category: "etf", sector: "Automobile",          yahooSymbol: "AUTOBEES.NS" },
  { id: "pharmabees",  ticker: "PHARMABEES", name: "Nippon India Nifty Pharma ETF",               category: "etf", sector: "Healthcare",          yahooSymbol: "PHARMABEES.NS" },
  { id: "consumbees",  ticker: "CONSUMBEES", name: "Nippon India ETF Nifty India Consumption",    category: "etf", sector: "Consumer Goods",      yahooSymbol: "CONSUMBEES.NS" },
  { id: "psubank",     ticker: "PSUBANK",    name: "Kotak Nifty PSU Bank ETF",                    category: "etf", sector: "Financial Services",  yahooSymbol: "PSUBANK.NS" },
];

/** Definitions widened to the runtime shape, with no live data yet. */
export const INITIAL_INSTRUMENTS: Instrument[] = INSTRUMENT_DEFINITIONS.map(def => ({
  ...def,
  history: [],
  intraday: [],
  hasLiveData: false,
}));

export const EQUITY_IDS = INSTRUMENT_DEFINITIONS.filter(d => d.category === "stock").map(d => d.id);

export function findDefinition(id: string): InstrumentDefinition | undefined {
  return INSTRUMENT_DEFINITIONS.find(d => d.id === id);
}

/**
 * Starting state for a new account.
 *
 * A fresh investor holds nothing — the portfolio fills up as they place
 * simulated orders. Seeding demo holdings made the portfolio page show
 * positions the user never opened, and made "total returns" a fiction.
 */
export const STARTING_CASH_BALANCE = 500_000;

export function createProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    name: "Investor",
    riskAppetite: "balanced",
    horizon: "medium",
    goals: ["wealth"],
    cashBalance: STARTING_CASH_BALANCE,
    authProvider: "demo",
    ...overrides,
  };
}
