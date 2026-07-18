"use client";

import React, { useEffect, useState } from "react";
import { GlassCard } from "./GlassCard";
import { DeltaChip } from "./DeltaChip";
import { ResponsiveContainer, LineChart, Line } from "recharts";

interface KpiTileProps {
  label: string;
  value: number;
  delta: number;
  deltaPercent?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  history?: number[];
  className?: string;
}

export function CountUp({
  value,
  duration = 900,
  prefix = "",
  suffix = "",
  decimals = 2,
}: {
  value: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
}) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const totalSteps = 40;
    const stepTime = duration / totalSteps;
    let step = 0;

    const timer = setInterval(() => {
      step++;
      const progress = step / totalSteps;
      const currentVal = value * (progress * (2 - progress)); // ease-out quad
      if (step >= totalSteps) {
        setCurrent(value);
        clearInterval(timer);
      } else {
        setCurrent(currentVal);
      }
    }, stepTime);

    return () => clearInterval(timer);
  }, [value, duration]);

  return (
    <span className="font-mono">
      {prefix}
      {current.toLocaleString("en-IN", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  );
}

export function KpiTile({
  label,
  value,
  delta,
  deltaPercent,
  prefix = "",
  suffix = "",
  decimals = 2,
  history,
  className,
}: KpiTileProps) {
  const isPositive = delta >= 0;
  const chartData  = history ? history.map((val, idx) => ({ id: idx, value: val })) : [];

  return (
    <GlassCard className={className}>
      <div className="flex justify-between items-start">
        <div>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-wider uppercase">{label}</span>
          <h3 className="text-2xl font-bold font-display text-slate-900 dark:text-white mt-1 leading-none">
            <CountUp value={value} prefix={prefix} suffix={suffix} decimals={decimals} />
          </h3>
          <div className="mt-2 flex items-center gap-1.5">
            <DeltaChip value={deltaPercent !== undefined ? deltaPercent : delta} suffix={deltaPercent !== undefined ? "%" : ""} />
            <span className="text-xs text-slate-400 font-medium">today</span>
          </div>
        </div>

        {history && history.length > 0 && (
          <div className="w-20 h-10 self-center">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={isPositive ? "#10B981" : "#EF4444"}
                  strokeWidth={1.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </GlassCard>
  );
}
