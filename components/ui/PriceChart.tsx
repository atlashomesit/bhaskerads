"use client";

import React, { useState, useMemo } from "react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { DeltaChip } from "./DeltaChip";

interface PriceChartProps {
  history90D: number[];
  currentPrice: number;
  prevPrice: number;
  ticker: string;
}

type RangeOption = "1D" | "1W" | "1M" | "1Y" | "ALL";

export function PriceChart({ history90D, currentPrice, prevPrice, ticker }: PriceChartProps) {
  const [range, setRange] = useState<RangeOption>("1M");

  const chartData = useMemo(() => {
    let dataPoints: number[] = [];
    let labelCount = 90;

    switch (range) {
      case "1D":
        dataPoints = [];
        for (let i = 0; i < 8; i++) {
          const ratio = i / 7;
          const baseline = prevPrice + (currentPrice - prevPrice) * ratio;
          const wobble = (((i * 17) % 7) - 3) * (prevPrice * 0.0004);
          const val = i === 7 ? currentPrice : baseline + wobble;
          dataPoints.push(Number(val.toFixed(2)));
        }
        labelCount = 8;
        break;
      case "1W":
        dataPoints = history90D.slice(-7);
        labelCount = 7;
        break;
      case "1M":
        dataPoints = history90D.slice(-30);
        labelCount = 30;
        break;
      case "1Y":
      case "ALL":
      default:
        dataPoints = history90D;
        labelCount = history90D.length;
    }

    const today = new Date();
    return dataPoints.map((price, index) => {
      const date = new Date(today);
      if (range === "1D") {
        date.setHours(today.getHours() - (labelCount - 1 - index));
        return { name: date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false }), price };
      } else {
        date.setDate(today.getDate() - (labelCount - 1 - index));
        return { name: date.toLocaleDateString("en-IN", { day: "numeric", month: "short" }), price };
      }
    });
  }, [range, history90D, currentPrice, prevPrice]);

  const isUp = useMemo(() => {
    if (chartData.length < 2) return true;
    return chartData[chartData.length - 1].price >= chartData[0].price;
  }, [chartData]);

  const rangeReturnPercent = useMemo(() => {
    if (chartData.length < 2) return 0;
    const start = chartData[0].price;
    const end   = chartData[chartData.length - 1].price;
    return ((end - start) / start) * 100;
  }, [chartData]);

  const strokeColor = isUp ? "#10B981" : "#EF4444";
  const gradientId  = `chartGrad_${ticker}_${range}`;
  const ranges: RangeOption[] = ["1D", "1W", "1M", "1Y", "ALL"];

  return (
    <div className="w-full flex flex-col select-none">
      {/* Header */}
      <div className="flex justify-between items-end mb-5">
        <div>
          <span className="text-sm font-semibold text-slate-400 tracking-wide uppercase">{ticker} Index</span>
          <h2 className="text-3xl font-bold font-display text-slate-900 dark:text-white font-mono mt-0.5">
            ₹{currentPrice.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </h2>
          <div className="flex items-center gap-2 mt-1.5">
            <DeltaChip value={rangeReturnPercent} />
            <span className="text-xs text-slate-400 font-medium">for selected {range}</span>
          </div>
        </div>

        {/* Range pills */}
        <div className="flex bg-slate-100/80 dark:bg-slate-800/60 p-1 rounded-full border border-slate-200/60 dark:border-slate-700/40">
          {ranges.map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all duration-200 cursor-pointer ${
                range === r
                  ? "bg-white dark:bg-slate-700 text-slate-800 dark:text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-700 dark:hover:text-white"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Chart */}
      <div className="w-full h-64 md:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 5, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor={strokeColor} stopOpacity={0.25} />
                <stop offset="95%" stopColor={strokeColor} stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148, 163, 184, 0.12)" />
            <XAxis
              dataKey="name"
              stroke="#94A3B8"
              fontSize={10}
              tickLine={false}
              axisLine={false}
              dy={10}
              tickFormatter={(val) => (range === "1D" ? val : val.split(" ")[0])}
            />
            <YAxis
              domain={["dataMin - 1", "dataMax + 1"]}
              stroke="#94A3B8"
              fontSize={10}
              tickLine={false}
              axisLine={false}
              dx={-5}
              tickFormatter={(val) => `₹${val.toFixed(0)}`}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="bg-white/95 dark:bg-slate-900/95 border border-slate-200/60 dark:border-slate-700/40 shadow-lg px-3 py-2 rounded-xl backdrop-blur-md">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{payload[0].payload.name}</p>
                      <p className="text-sm font-bold text-slate-900 dark:text-white font-mono mt-0.5">
                        ₹{Number(payload[0].value).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Area
              type="monotone"
              dataKey="price"
              stroke={strokeColor}
              strokeWidth={2}
              fillOpacity={1}
              fill={`url(#${gradientId})`}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
