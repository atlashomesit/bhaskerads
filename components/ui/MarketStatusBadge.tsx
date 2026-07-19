"use client";

import React from "react";
import { RefreshCw } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { marketPhaseLabel } from "../../lib/market/marketHours";
import { formatIstTime } from "../../lib/format";
import { cn } from "../../lib/theme/utils";

/**
 * Feed status.
 *
 * Distinguishes the four states that used to be collapsed into a single
 * "Live / Reconnect" badge: connecting, live, showing last-known-good data
 * after an upstream failure, and offline. It also reports the *exchange* state
 * — outside the NSE session prices genuinely cannot move, so a stale timestamp
 * then is correct rather than a fault.
 */
export function MarketStatusBadge({ className }: { className?: string }) {
  const { marketStatus, marketPhase, marketUpdatedAt, refreshMarket } = useApp();

  const config = {
    connecting: {
      label: "Connecting…",
      dot: "bg-slate-400",
      chip: "border-slate-300/60 bg-slate-50 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400",
      pulse: true,
    },
    live: {
      label: marketPhase ? marketPhaseLabel(marketPhase) : "Live",
      dot: marketPhase === "open" ? "bg-emerald-500" : "bg-slate-400",
      chip:
        marketPhase === "open"
          ? "border-emerald-300/60 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300"
          : "border-slate-300/60 bg-slate-50 dark:bg-slate-800/40 text-slate-600 dark:text-slate-300",
      pulse: marketPhase === "open",
    },
    stale: {
      label: "Last known prices",
      dot: "bg-amber-500",
      chip: "border-amber-300/60 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300",
      pulse: false,
    },
    offline: {
      label: "Feed unavailable · Retry",
      dot: "bg-red-500",
      chip: "border-red-300/60 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400",
      pulse: false,
    },
  }[marketStatus];

  return (
    <button
      type="button"
      onClick={() => void refreshMarket("fast")}
      title={marketUpdatedAt ? `Updated ${formatIstTime(marketUpdatedAt)} IST` : "Refresh prices"}
      className={cn(
        "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border cursor-pointer transition-colors",
        config.chip,
        className
      )}
    >
      <span className={cn("w-1.5 h-1.5 rounded-full", config.dot, config.pulse && "animate-pulse")} />
      {config.label}
      {marketStatus === "offline" && <RefreshCw className="w-3 h-3" />}
    </button>
  );
}
