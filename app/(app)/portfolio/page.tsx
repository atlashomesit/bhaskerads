"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useApp } from "../../../context/AppContext";
import { GlassCard } from "../../../components/ui/GlassCard";
import { DeltaChip } from "../../../components/ui/DeltaChip";
import { GradientButton } from "../../../components/ui/GradientButton";
import { Disclaimer } from "../../../components/ui/Disclaimer";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { summarisePortfolio } from "../../../lib/portfolio";
import { istDayKey } from "../../../lib/market/marketHours";
import {
  axisTickCount,
  formatCurrency,
  formatIstDate,
  formatPercent,
  formatSignedCurrency,
  makeCurrencyTickFormatter,
  EMPTY,
} from "../../../lib/format";

/** Trading days of portfolio history to reconstruct. */
const HISTORY_DAYS = 30;

export default function PortfolioPage() {
  const { holdings, instruments } = useApp();

  const portfolio = useMemo(
    () => summarisePortfolio(holdings, instruments),
    [holdings, instruments]
  );

  /**
   * Reconstruct what the *current* holdings would have been worth on each of
   * the last N sessions, by valuing today's quantities at each day's close.
   *
   * This is a back-cast, not a record of what the portfolio was actually worth
   * — it ignores when positions were opened. It is labelled as such in the UI.
   * The previous chart was worse: it multiplied a deterministic "wobble" by the
   * current value and presented the result as portfolio history.
   *
   * Series are aligned by exchange timestamp rather than by array index, since
   * different instruments can have different numbers of bars.
   */
  const chartData = useMemo(() => {
    const priced = portfolio.rows.filter(row => row.instrument && row.instrument.history.length > 0);
    if (priced.length === 0) return [];

    // Use the dates of the instrument with the most complete history.
    const reference = priced.reduce((longest, row) =>
      row.instrument!.history.length > longest.instrument!.history.length ? row : longest
    );
    const dates = reference.instrument!.history.slice(-HISTORY_DAYS).map(p => p.t);
    if (dates.length === 0) return [];

    // Keyed by IST trading day, not by raw timestamp. Bars for the same session
    // are normally stamped identically (09:15 IST), but a bar carrying a live
    // price is stamped at the trade instant instead. Matching on the exact
    // timestamp would miss those and silently carry the previous close forward,
    // understating the most recent point.
    const lookups = priced.map(row => ({
      quantity: row.holding.quantity,
      closes: new Map(row.instrument!.history.map(p => [istDayKey(p.t), p.c])),
      ordered: row.instrument!.history,
    }));

    return dates.map(t => {
      let total = 0;
      for (const { quantity, closes, ordered } of lookups) {
        const exact = closes.get(istDayKey(t));
        if (exact !== undefined) {
          total += exact * quantity;
          continue;
        }
        // No bar at this timestamp (holiday, differing listing calendar):
        // carry the most recent earlier close forward.
        let carried: number | undefined;
        for (const point of ordered) {
          if (point.t > t) break;
          carried = point.c;
        }
        if (carried !== undefined) total += carried * quantity;
      }
      return { t, label: formatIstDate(t), value: Number(total.toFixed(2)) };
    });
  }, [portfolio.rows]);

  /**
   * Tick precision follows the actual value span — see makeCurrencyTickFormatter.
   * Cheap enough to derive on each render (one pass over ~30 points).
   */
  const chartValues = chartData.map(point => point.value);
  const rawMin = chartValues.length ? Math.min(...chartValues) : 0;
  const rawMax = chartValues.length ? Math.max(...chartValues) : 0;
  // A perfectly flat series would collapse the axis to zero height and repeat
  // the same label on every gridline; give it a nominal spread instead.
  const flatPad = rawMax === rawMin ? Math.max(Math.abs(rawMin) * 0.001, 0.01) : 0;
  const chartMin = rawMin - flatPad;
  const chartMax = rawMax + flatPad;
  const valueTickFormatter = makeCurrencyTickFormatter(chartMin, chartMax);

  const summaryCards = [
    {
      label: "Total Value",
      value: formatCurrency(portfolio.currentValue),
      sub: `Invested ${formatCurrency(portfolio.investedValue, { decimals: 0 })}`,
      delta: undefined as number | undefined,
      colour: "text-slate-900 dark:text-white",
    },
    {
      label: "Unrealised P&L",
      value: formatSignedCurrency(portfolio.unrealisedPl),
      sub: undefined,
      delta: portfolio.unrealisedPlPercent,
      colour: portfolio.unrealisedPl >= 0 ? "text-emerald-500" : "text-red-500",
    },
    {
      label: "Today's P&L",
      value: formatSignedCurrency(portfolio.dayPl),
      sub: undefined,
      delta: portfolio.dayPlPercent,
      colour: portfolio.dayPl >= 0 ? "text-emerald-500" : "text-red-500",
    },
  ];

  const hasHoldings = holdings.length > 0;

  return (
    <div className="space-y-6 select-none">
      <div>
        <h1 className="text-xl md:text-2xl font-black font-display text-slate-900 dark:text-white leading-none">
          My Portfolio
        </h1>
        <span className="text-[10px] md:text-xs font-bold text-slate-400 mt-1.5 block uppercase tracking-wider">
          Holdings valued at live NSE prices
        </span>
      </div>

      {hasHoldings && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {summaryCards.map(card => (
              <GlassCard key={card.label}>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  {card.label}
                </span>
                <h3 className={`text-xl font-extrabold font-display font-mono mt-1 leading-none ${card.colour}`}>
                  {card.value}
                </h3>
                {card.delta !== undefined ? (
                  <div className="mt-2">
                    <DeltaChip value={card.delta} className="!py-0.5" />
                  </div>
                ) : (
                  <span className="text-[9px] text-slate-400 font-bold block mt-2">{card.sub}</span>
                )}
              </GlassCard>
            ))}
          </div>

          {portfolio.unpricedCount > 0 && (
            <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 px-1">
              {portfolio.unpricedCount} position(s) have no live price yet and are excluded from
              the totals above.
            </p>
          )}

          <GlassCard>
            <h2 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-1">
              Value of Current Holdings ({HISTORY_DAYS} sessions)
            </h2>
            <p className="text-[10px] text-slate-400 mb-4 leading-relaxed">
              What today&apos;s quantities would have been worth at each session&apos;s close.
              This is a back-cast for context — it does not reflect when you opened each position.
            </p>
            <div className="w-full h-52">
              {chartData.length < 2 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  Loading price history…
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 5, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="portGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.18} />
                        <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="label" stroke="#94A3B8" fontSize={9} tickLine={false} axisLine={false} dy={5} minTickGap={24} />
                    <YAxis
                      domain={[chartMin, chartMax]}
                      stroke="#94A3B8"
                      fontSize={9}
                      tickLine={false}
                      axisLine={false}
                      width={62}
                      tickCount={axisTickCount(chartMin, chartMax)}
                      tickFormatter={valueTickFormatter}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const point = payload[0].payload as { label: string; value: number };
                        return (
                          <div className="bg-white/95 dark:bg-slate-900/95 border border-slate-200/60 dark:border-slate-700/40 shadow-lg px-3 py-2 rounded-xl backdrop-blur-md">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{point.label}</p>
                            <p className="text-xs font-bold text-slate-900 dark:text-white font-mono mt-0.5">
                              {formatCurrency(point.value)}
                            </p>
                          </div>
                        );
                      }}
                    />
                    <Area type="monotone" dataKey="value" stroke="#7C3AED" strokeWidth={2} fillOpacity={1} fill="url(#portGrad)" isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </GlassCard>
        </>
      )}

      <div className="space-y-3">
        <h2 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider px-1">
          Current Holdings
        </h2>

        {!hasHoldings ? (
          <GlassCard className="py-12 flex flex-col items-center justify-center text-center">
            <span className="text-sm font-semibold text-slate-500 dark:text-slate-300">
              You don&apos;t hold anything yet
            </span>
            <span className="text-xs text-slate-400 mt-1 max-w-sm">
              Browse the market and place a simulated order to start building a portfolio.
            </span>
            <Link href="/discover" className="mt-4">
              <GradientButton variant="primary" size="sm">Explore Markets</GradientButton>
            </Link>
          </GlassCard>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200/60 dark:border-slate-700/40 bg-white/40 dark:bg-slate-900/10 backdrop-blur-md">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/60 dark:border-slate-700/40 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider bg-slate-50/80 dark:bg-slate-900/30">
                    {["Instrument", "Qty", "Avg Cost", "Market Price", "Value", "Unrealised P&L", ""].map(
                      (header, index) => (
                        <th key={header || index} className={`p-4 ${index === 0 ? "" : "text-right"}`}>
                          {header}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/40 dark:divide-slate-700/30 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {portfolio.rows.map(row => (
                    <tr
                      key={row.holding.instrumentId}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/20 transition-colors"
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg grad-primary flex items-center justify-center text-white font-bold text-[10px] shrink-0">
                            {(row.instrument?.ticker ?? row.holding.instrumentId).substring(0, 2)}
                          </div>
                          <div>
                            <Link
                              href={`/instrument/${row.holding.instrumentId}`}
                              className="font-extrabold text-slate-900 dark:text-white hover:underline block leading-none"
                            >
                              {row.instrument?.name ?? row.holding.instrumentId}
                            </Link>
                            <span className="text-[9px] text-slate-400 block mt-1 uppercase tracking-wide">
                              {row.instrument?.ticker ?? EMPTY}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-right font-mono">{row.holding.quantity}</td>
                      <td className="p-4 text-right font-mono">
                        {formatCurrency(row.holding.avgBuyPrice)}
                      </td>
                      <td className="p-4 text-right font-mono">{formatCurrency(row.marketPrice)}</td>
                      <td className="p-4 text-right font-mono text-slate-900 dark:text-white">
                        {formatCurrency(row.currentValue)}
                      </td>
                      <td className="p-4 text-right">
                        <span
                          className={`font-mono block ${
                            (row.unrealisedPl ?? 0) >= 0 ? "text-emerald-500" : "text-red-500"
                          }`}
                        >
                          {formatSignedCurrency(row.unrealisedPl)}
                        </span>
                        <span className="font-mono text-[9px] text-slate-400 block mt-0.5">
                          {formatPercent(row.unrealisedPlPercent)}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <Link href={`/instrument/${row.holding.instrumentId}`}>
                          <GradientButton variant="outline" size="sm" className="!px-3 !py-1 !text-[10px]">
                            Trade
                          </GradientButton>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden space-y-3">
              {portfolio.rows.map(row => (
                <GlassCard key={row.holding.instrumentId} className="!p-4 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg grad-primary flex items-center justify-center text-white font-bold text-[10px] shrink-0">
                      {(row.instrument?.ticker ?? row.holding.instrumentId).substring(0, 2)}
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/instrument/${row.holding.instrumentId}`}
                        className="font-extrabold text-slate-900 dark:text-white block leading-none truncate"
                      >
                        {row.instrument?.name ?? row.holding.instrumentId}
                      </Link>
                      <span className="text-[9px] text-slate-400 block mt-1 uppercase tracking-wide">
                        {row.instrument?.ticker ?? EMPTY}
                      </span>
                    </div>
                  </div>

                  <hr className="border-slate-200/60 dark:border-slate-700/40" />

                  <div className="grid grid-cols-3 gap-3 text-[10px] font-semibold text-slate-400">
                    {([
                      ["Qty", String(row.holding.quantity)],
                      ["Avg Cost", formatCurrency(row.holding.avgBuyPrice, { decimals: 0 })],
                      ["Market", formatCurrency(row.marketPrice, { decimals: 0 })],
                    ] as const).map(([label, value]) => (
                      <div key={label}>
                        <span>{label}</span>
                        <span className="block font-mono text-xs font-bold text-slate-900 dark:text-white mt-1">
                          {value}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-between items-end bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-200/50 dark:border-slate-700/30">
                    <div>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Value</span>
                      <span className="block font-mono text-xs font-extrabold text-slate-900 dark:text-white mt-0.5">
                        {formatCurrency(row.currentValue, { decimals: 0 })}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
                        Unrealised P&L
                      </span>
                      <span
                        className={`font-mono text-xs font-extrabold block mt-0.5 ${
                          (row.unrealisedPl ?? 0) >= 0 ? "text-emerald-500" : "text-red-500"
                        }`}
                      >
                        {formatSignedCurrency(row.unrealisedPl, 0)} ({formatPercent(row.unrealisedPlPercent, 1)})
                      </span>
                    </div>
                  </div>

                  <Link href={`/instrument/${row.holding.instrumentId}`} className="block">
                    <GradientButton variant="outline" size="sm" className="w-full">
                      Simulate Trade
                    </GradientButton>
                  </Link>
                </GlassCard>
              ))}
            </div>
          </>
        )}
      </div>

      <Disclaimer />
    </div>
  );
}
