import React from "react";
import { cn } from "../../lib/theme/utils";
import { EMPTY } from "../../lib/format";

interface DeltaChipProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Undefined renders as "—". A missing figure must not display as 0.00%. */
  value: number | undefined;
  showIcon?: boolean;
  prefix?: string;
  suffix?: string;
}

export function DeltaChip({
  value,
  showIcon = true,
  prefix = "",
  suffix = "%",
  className,
  ...props
}: DeltaChipProps) {
  const known = value !== undefined && Number.isFinite(value);

  const colorClass = !known
    ? "bg-slate-100 dark:bg-slate-800 text-slate-400"
    : value! > 0
    ? "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400"
    : value! < 0
    ? "bg-red-50 dark:bg-red-900/20 text-red-500 dark:text-red-400"
    : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold leading-none select-none",
        colorClass,
        className
      )}
      {...props}
    >
      {known && showIcon && value !== 0 && (
        <span className="text-[10px]">{value! > 0 ? "▲" : "▼"}</span>
      )}
      <span className="font-mono">
        {known ? `${prefix}${Math.abs(value!).toFixed(2)}${suffix}` : EMPTY}
      </span>
    </span>
  );
}
