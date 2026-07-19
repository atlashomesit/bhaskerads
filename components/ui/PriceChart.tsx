"use client";

import React, { useState, useMemo } from "react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import type { PricePoint } from "../../lib/data/instruments";
import { DeltaChip } from "./DeltaChip";
import { formatCurrency, formatIstDate, formatIstTime } from "../../lib/format";

interface PriceChartProps {
  /** Daily closes, oldest first. */
  history: PricePoint[];
  /** Current-session closes, oldest first. */
  intraday: PricePoint[];
  currentPrice?: number;
  ticker: string;
}

type RangeOption = "1D" | "1W" | "1M" | "6M" | "1Y";

/**
 * Approximate trading days per range.
 *
 * The chart used to slice a flat number array and then label each point with a
 * consecutive *calendar* date, so the x-axis drifted from reality (90 trading
 * days is about 18 calendar weeks, not 90 days) and weekends appeared as
 * trading sessions. Every point now carries the exchange timestamp it came
 * from, so labels are correct by construction.
 *
 * The old "1D" range was worse still: it synthesised eight points by
 * interpolating between the previous close and the live price with a cosmetic
 * "wobble", and presented them as hourly prices. Real intraday closes replace it.
 */
const RANGE_TRADING_DAYS: Record<Exclude<RangeOption, "1D">, number> = {
  "1W": 5,
  "1M": 22,
  "6M": 126,
  "1Y": 252,
};

export function PriceChart({ history, intraday, currentPrice, ticker }: PriceChartProps) {
  const [range, setRange] = useState<RangeOption>("1M");

  /** Only offer ranges we hold enough real data to draw truthfully. */
  const availableRanges = useMemo(() => {
    const ranges: RangeOption[] = [];
    if (intraday.length > 1) ranges.push("1D");
    for (const key of ["1W", "1M", "6M", "1Y"] as const) {
      if (history.length >= RANGE_TRADING_DAYS[key] * 0.8) ranges.push(key);
    }
    return ranges;
  }, [history.length, intraday.length]);

  const activeRange = availableRanges.includes(range) ? range : availableRanges.at(-1);

  const points = useMemo(() => {
    if (!activeRange) return [];
    if (activeRange === "1D") return intraday;
    return history.slice(-RANGE_TRADING_DAYS[activeRange]);
  }, [activeRange, history, intraday]);

  const chartData = useMemo(
    () =>
      points.map(point => ({
        label: activeRange === "1D" ? formatIstTime(point.t).slice(0, 5) : formatIstDate(point.t),
        price: point.c,
        t: point.t,
      })),
    [points, activeRange]
  );

  const rangeReturnPercent = useMemo(() => {
    if (chartData.length < 2) return undefined;
    const start = chartData[0].price;
    const end = chartData[chartData.length - 1].price;
    return start > 0 ? ((end - start) / start) * 100 : undefined;
  }, [chartData]);

  const isUp = (rangeReturnPercent ?? 0) >= 0;
  const strokeColor = isUp ? "#10B981" : "#EF4444";
  const gradientId = `priceGrad-${ticker}-${activeRange ?? "none"}`;

  if (chartData.length < 2) {
    return (
      <div className="w-full">
        <div className="mb-5">
          <span className="text-sm font-semibold text-slate-400 tracking-wide uppercase">{ticker}</span>
          <h2 className="text-3xl font-bold font-display text-slate-900 dark:text-white font-mono mt-0.5">
            {formatCurrency(currentPrice)}
          </h2>
        </div>
        <div className="w-full h-64 md:h-80 flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700/60">
          <div className="w-6 h-6 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
          <p className="text-xs font-semibold text-slate-400">Loading price history…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col select-none">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-3 mb-5">
        <div>
          <span className="text-sm font-semibold text-slate-400 tracking-wide uppercase">{ticker}</span>
          <h2 className="text-3xl font-bold font-display text-slate-900 dark:text-white font-mono mt-0.5">
            {formatCurrency(currentPrice)}
          </h2>
          <div className="flex items-center gap-2 mt-1.5">
            <DeltaChip value={rangeReturnPercent} />
            <span className="text-xs text-slate-400 font-medium">over {activeRange}</span>
          </div>
        </div>

        <div className="flex bg-slate-100/80 dark:bg-slate-800/60 p-1 rounded-full border border-slate-200/60 dark:border-slate-700/40 self-start">
          {availableRanges.map(option => (
            <button
              key={option}
              onClick={() => setRange(option)}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all duration-200 cursor-pointer ${
                activeRange === option
                  ? "bg-white dark:bg-slate-700 text-slate-800 dark:text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-700 dark:hover:text-white"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="w-full h-64 md:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 5, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={strokeColor} stopOpacity={0.25} />
                <stop offset="95%" stopColor={strokeColor} stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148, 163, 184, 0.12)" />
            <XAxis
              dataKey="label"
              stroke="#94A3B8"
              fontSize={10}
              tickLine={false}
              axisLine={false}
              dy={10}
              minTickGap={28}
            />
            <YAxis
              domain={["dataMin", "dataMax"]}
              stroke="#94A3B8"
              fontSize={10}
              tickLine={false}
              axisLine={false}
              width={62}
              tickFormatter={value => `₹${Number(value).toFixed(0)}`}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const point = payload[0].payload as { t: number; price: number };
                return (
                  <div className="bg-white/95 dark:bg-slate-900/95 border border-slate-200/60 dark:border-slate-700/40 shadow-lg px-3 py-2 rounded-xl backdrop-blur-md">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      {activeRange === "1D"
                        ? `${formatIstDate(point.t)} · ${formatIstTime(point.t).slice(0, 5)} IST`
                        : formatIstDate(point.t)}
                    </p>
                    <p className="text-sm font-bold text-slate-900 dark:text-white font-mono mt-0.5">
                      {formatCurrency(point.price)}
                    </p>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="price"
              stroke={strokeColor}
              strokeWidth={2}
              fillOpacity={1}
              fill={`url(#${gradientId})`}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
