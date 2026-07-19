import React from "react";
import { cn } from "../../lib/theme/utils";

interface RiskMeterProps {
  /** Undefined while the instrument still lacks enough history to rate. */
  risk: "Low" | "Medium" | "High" | undefined;
  className?: string;
}

export function RiskMeter({ risk, className }: RiskMeterProps) {
  if (!risk) {
    return (
      <div className={cn("w-full select-none", className)}>
        <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
          <span>Risk Profile</span>
          <span className="font-bold text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-400">
            Awaiting data
          </span>
        </div>
        <div className="relative h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full" />
        <div className="flex justify-between text-[9px] text-slate-400 mt-1.5 font-bold">
          <span>Conservative</span>
          <span>Balanced</span>
          <span>Aggressive</span>
        </div>
      </div>
    );
  }

  const position = risk === "Low" ? "16.6%" : risk === "Medium" ? "50%" : "83.3%";
  const thumbColor = risk === "Low" ? "bg-emerald-500" : risk === "Medium" ? "bg-amber-500" : "bg-red-500";
  const badgeClass =
    risk === "Low"
      ? "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20"
      : risk === "Medium"
      ? "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20"
      : "text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/20";
  const label = `${risk} Risk`;

  return (
    <div className={cn("w-full select-none", className)}>
      <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
        <span>Risk Profile</span>
        <span className={cn("font-bold text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider", badgeClass)}>
          {label}
        </span>
      </div>

      <div className="relative h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-visible">
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-400 via-amber-400 to-red-500 rounded-full" />
        <div
          className={cn(
            "absolute -top-1 w-4.5 h-4.5 rounded-full border-2 border-white dark:border-slate-900 shadow-md transform -translate-x-1/2 transition-all duration-500 ease-out",
            thumbColor
          )}
          style={{ left: position }}
        />
      </div>

      <div className="flex justify-between text-[9px] text-slate-400 mt-1.5 font-bold">
        <span>Conservative</span>
        <span>Balanced</span>
        <span>Aggressive</span>
      </div>
    </div>
  );
}
