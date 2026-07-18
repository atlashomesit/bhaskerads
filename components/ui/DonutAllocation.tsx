"use client";

import React, { useMemo } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { useApp } from "../../context/AppContext";

const COLORS = [
  "#7C3AED", "#2563EB", "#06B6D4", "#EC4899",
  "#F59E0B", "#10B981", "#8B5CF6", "#60A5FA",
];

export function DonutAllocation() {
  const { holdings, instruments } = useApp();

  const data = useMemo(() => {
    if (holdings.length === 0) return [];
    const sectorTotals: Record<string, number> = {};
    let total = 0;
    holdings.forEach(h => {
      const inst = instruments.find(i => i.id === h.instrumentId);
      if (inst) {
        const val = h.quantity * h.currentPrice;
        total += val;
        sectorTotals[inst.sector] = (sectorTotals[inst.sector] || 0) + val;
      }
    });
    if (total === 0) return [];
    return Object.entries(sectorTotals)
      .map(([name, value]) => ({
        name,
        value: Number(value.toFixed(2)),
        percentage: Number(((value / total) * 100).toFixed(1)),
      }))
      .sort((a, b) => b.value - a.value);
  }, [holdings, instruments]);

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-slate-400">
        <p className="text-sm font-semibold">No assets held currently</p>
        <p className="text-xs mt-1">Simulate purchases to see allocation</p>
      </div>
    );
  }

  const totalValue = data.reduce((acc, d) => acc + d.value, 0);

  return (
    <div className="flex flex-col md:flex-row items-center justify-center gap-6 select-none">
      {/* Chart */}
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
            >
              {data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="rgba(255,255,255,0.08)" />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const item = payload[0].payload;
                  return (
                    <div className="bg-white/95 dark:bg-slate-900/95 border border-slate-200/60 dark:border-slate-700/40 shadow-lg px-3 py-2 rounded-xl backdrop-blur-md">
                      <p className="text-xs font-bold text-slate-800 dark:text-white">{item.name}</p>
                      <p className="text-xs font-mono text-slate-500 mt-0.5">
                        ₹{item.value.toLocaleString("en-IN")} ({item.percentage}%)
                      </p>
                    </div>
                  );
                }
                return null;
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Holdings</span>
          <span className="text-sm font-extrabold text-slate-900 dark:text-white font-mono mt-0.5">
            ₹{Math.round(totalValue).toLocaleString("en-IN")}
          </span>
        </div>
      </div>

      {/* Legend */}
      <div className="flex-1 w-full grid grid-cols-2 md:grid-cols-1 gap-2.5 px-2 max-h-44 overflow-y-auto no-scrollbar">
        {data.map((item, index) => (
          <div key={item.name} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
              <span className="font-semibold text-slate-600 dark:text-slate-300 truncate max-w-[90px] md:max-w-none">{item.name}</span>
            </div>
            <span className="font-bold text-slate-400 font-mono ml-2">{item.percentage}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
