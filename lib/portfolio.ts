import type { Instrument, UserPortfolioHolding } from "./data/instruments";

/**
 * Portfolio valuation.
 *
 * One implementation, used by every surface that shows a portfolio number.
 * The dashboard, the portfolio table and the allocation donut each used to
 * compute this independently — and disagreed, because the donut valued
 * positions at a stale `currentPrice` snapshot stored on the holding while the
 * others used the live instrument price. Holdings no longer carry a price at
 * all; value is always derived from the live quote.
 */

export interface HoldingValuation {
  holding: UserPortfolioHolding;
  instrument: Instrument | undefined;
  /** Undefined when the instrument has no live price yet. */
  marketPrice: number | undefined;
  currentValue: number | undefined;
  investedValue: number;
  unrealisedPl: number | undefined;
  unrealisedPlPercent: number | undefined;
  /** This position's contribution to today's P&L, in rupees. */
  dayPl: number | undefined;
}

export interface PortfolioSummary {
  rows: HoldingValuation[];
  /** Market value of positions we can price. */
  currentValue: number;
  investedValue: number;
  unrealisedPl: number;
  unrealisedPlPercent: number;
  dayPl: number;
  dayPlPercent: number;
  /** Positions still awaiting a live price; their value is excluded above. */
  unpricedCount: number;
}

export function valueHolding(
  holding: UserPortfolioHolding,
  instrument: Instrument | undefined
): HoldingValuation {
  const investedValue = holding.quantity * holding.avgBuyPrice;
  const marketPrice = instrument?.price;

  if (marketPrice === undefined) {
    return {
      holding,
      instrument,
      marketPrice: undefined,
      currentValue: undefined,
      investedValue,
      unrealisedPl: undefined,
      unrealisedPlPercent: undefined,
      dayPl: undefined,
    };
  }

  const currentValue = holding.quantity * marketPrice;
  const unrealisedPl = currentValue - investedValue;

  // Today's move in rupees, backed out of the day-change percentage:
  // value_now - value_at_prev_close.
  const dayChangePercent = instrument?.dayChangePercent;
  const dayPl =
    dayChangePercent === undefined
      ? undefined
      : currentValue - currentValue / (1 + dayChangePercent / 100);

  return {
    holding,
    instrument,
    marketPrice,
    currentValue,
    investedValue,
    unrealisedPl,
    unrealisedPlPercent: investedValue > 0 ? (unrealisedPl / investedValue) * 100 : undefined,
    dayPl,
  };
}

export function summarisePortfolio(
  holdings: UserPortfolioHolding[],
  instruments: Instrument[]
): PortfolioSummary {
  const byId = new Map(instruments.map(i => [i.id, i]));
  const rows = holdings.map(h => valueHolding(h, byId.get(h.instrumentId)));

  let currentValue = 0;
  let investedValue = 0;
  let dayPl = 0;
  let unpricedCount = 0;

  for (const row of rows) {
    if (row.currentValue === undefined) {
      unpricedCount++;
      continue;
    }
    currentValue += row.currentValue;
    investedValue += row.investedValue;
    dayPl += row.dayPl ?? 0;
  }

  const unrealisedPl = currentValue - investedValue;
  // Today's percentage is against the previous close, not the current value.
  const previousClose = currentValue - dayPl;

  return {
    rows,
    currentValue,
    investedValue,
    unrealisedPl,
    unrealisedPlPercent: investedValue > 0 ? (unrealisedPl / investedValue) * 100 : 0,
    dayPl,
    dayPlPercent: previousClose > 0 ? (dayPl / previousClose) * 100 : 0,
    unpricedCount,
  };
}

export interface SectorAllocation {
  sector: string;
  value: number;
  percentage: number;
}

export function allocationBySector(
  holdings: UserPortfolioHolding[],
  instruments: Instrument[]
): SectorAllocation[] {
  const { rows, currentValue } = summarisePortfolio(holdings, instruments);
  if (currentValue <= 0) return [];

  const totals = new Map<string, number>();
  for (const row of rows) {
    if (!row.instrument || row.currentValue === undefined) continue;
    totals.set(row.instrument.sector, (totals.get(row.instrument.sector) ?? 0) + row.currentValue);
  }

  return Array.from(totals, ([sector, value]) => ({
    sector,
    value,
    percentage: (value / currentValue) * 100,
  })).sort((a, b) => b.value - a.value);
}

/** Sector with the largest share, for the concentration warning. */
export function largestConcentration(
  holdings: UserPortfolioHolding[],
  instruments: Instrument[]
): SectorAllocation | null {
  return allocationBySector(holdings, instruments)[0] ?? null;
}
