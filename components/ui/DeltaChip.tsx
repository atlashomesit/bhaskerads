import React from "react";
import { cn } from "../../lib/theme/utils";

interface DeltaChipProps extends React.HTMLAttributes<HTMLSpanElement> {
  value: number;
  showIcon?: boolean;
  prefix?: string;
  suffix?: string;
}

export function DeltaChip({ value, showIcon = true, prefix = "", suffix = "%", className, ...props }: DeltaChipProps) {
  const isPositive = value > 0;
  const isNegative = value < 0;
  const isNeutral  = value === 0;

  const colorClass = isPositive
    ? "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400"
    : isNegative
    ? "bg-red-50 dark:bg-red-900/20 text-red-500 dark:text-red-400"
    : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400";

  const formatted = Math.abs(value).toFixed(2);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold leading-none select-none",
        colorClass,
        className
      )}
      {...props}
    >
      {showIcon && !isNeutral && (
        <span className="text-[10px]">{isPositive ? "▲" : "▼"}</span>
      )}
      <span className="font-mono">
        {prefix}{formatted}{suffix}
      </span>
    </span>
  );
}
