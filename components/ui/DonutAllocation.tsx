"use client";

import React, { useMemo } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { useApp } from "../../context/AppContext";
import { allocationBySector } from "../../lib/portfolio";
import { formatCurrency } from "../../lib/format";

const COLORS = [
  "#7C3AED", "#2563EB", "#06B6D4", "#EC4899",
  "#F59E0B", "#10B981", "#8B5CF6", "#60A5FA",
];

/** A sector above this share of the portfolio is called out as concentrated. */
const CONCENTRATION_THRESHOLD = 35;

export function DonutAllocation() {
  const { holdings, instruments } = useApp();

  // Valued from live prices via the shared calculator, so this total always
  // agrees with the portfolio value shown elsewhere on the page.
  const data = useMemo(
    () => allocationBySector(holdings, instruments),
    [holdings, instruments]
  );

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-slate-400">
        <p className="text-sm font-semibold">No holdings yet</p>
        <p className="text-xs mt-1">Place a simulated order to see your allocation</p>
      </div>
    );
  }

  const totalValue = data.reduce((acc, d) => acc + d.value, 0);

  return (
    <div className="flex flex-col md:flex-row items-center justify-center gap-6 select-none">
      <div className="w-44 h-44 relative shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={58}
              outerRadius={78}
              paddingAngle={3}
              dataKey="value"
              nameKey="sector"
              isAnimationActive={false}
            >
              {data.map((entry, index) => (
                <Cell
                  key={entry.sector}
                  fill={COLORS[index % COLORS.length]}
                  stroke="rgba(255,255,255,0.08)"
                />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const item = payload[0].payload as { sector: string; value: number; percentage: number };
                return (
                  <div className="bg-white/95 dark:bg-slate-900/95 border border-slate-200/60 dark:border-slate-700/40 shadow-lg px-3 py-2 rounded-xl backdrop-blur-md">
                    <p className="text-xs font-bold text-slate-800 dark:text-white">{item.sector}</p>
                    <p className="text-xs font-mono text-slate-500 mt-0.5">
                      {formatCurrency(item.value, { decimals: 0 })} ({item.percentage.toFixed(1)}%)
                    </p>
                  </div>
                );
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Holdings</span>
          <span className="text-sm font-extrabold text-slate-900 dark:text-white font-mono mt-0.5">
            {formatCurrency(totalValue, { decimals: 0 })}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full grid grid-cols-2 md:grid-cols-1 gap-2.5 px-2 max-h-44 overflow-y-auto no-scrollbar">
        {data.map((item, index) => {
          const concentrated = item.percentage > CONCENTRATION_THRESHOLD;
          return (
            <div key={item.sector} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: COLORS[index % COLORS.length] }}
                />
                <span className="font-semibold text-slate-600 dark:text-slate-300 truncate">
                  {item.sector}
                </span>
              </div>
              <span
                className={`font-bold font-mono ml-2 shrink-0 ${
                  concentrated ? "text-amber-600 dark:text-amber-400" : "text-slate-400"
                }`}
                title={concentrated ? "Above the 35% concentration threshold" : undefined}
              >
                {item.percentage.toFixed(1)}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
