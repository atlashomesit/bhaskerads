"use client";

import React from "react";
import { useApp } from "../../context/AppContext";
import { getTop20FromInstruments } from "../../lib/market/symbols";
import { Radio } from "lucide-react";

export function LiveMarketTicker() {
  const { instruments, marketLive, marketUpdatedAt, refreshMarket } = useApp();
  const tickerItems = getTop20FromInstruments(instruments);

  const timeLabel = marketUpdatedAt
    ? new Date(marketUpdatedAt).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : null;

  return (
    <div className="relative z-10 w-full bg-white/80 dark:bg-slate-900/80 backdrop-blur border-y border-slate-200/80 dark:border-slate-700/50 select-none">
      <div className="flex items-center gap-3 px-4 py-1.5 border-b border-slate-100/80 dark:border-slate-800/80">
        <span
          className={`inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider ${
            marketLive ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"
          }`}
        >
          <Radio className={`w-3 h-3 ${marketLive ? "animate-pulse" : ""}`} />
          {marketLive ? "Live NSE · 3s" : "Updating market…"}
        </span>
        {timeLabel && (
          <span className="text-[10px] font-semibold text-slate-400">Updated {timeLabel}</span>
        )}
        <button
          type="button"
          onClick={() => refreshMarket("fast")}
          className="ml-auto text-[10px] font-bold text-violet-600 dark:text-violet-400 hover:underline cursor-pointer"
        >
          Refresh
        </button>
      </div>
      <div className="py-2.5 overflow-hidden">
        <div className="flex animate-marquee whitespace-nowrap gap-12 w-max items-center">
          {tickerItems.concat(tickerItems).map((item, idx) => {
            const isUp = item.dayChangePercent >= 0;
            return (
              <div key={`${item.id}-${idx}`} className="inline-flex items-center gap-2 px-2">
                <span className="font-extrabold text-xs text-slate-800 dark:text-slate-200 tracking-wider">
                  {item.ticker}
                </span>
                <span className="font-mono text-xs font-bold text-slate-600 dark:text-slate-400">
                  ₹{item.price.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className={`text-[10px] font-extrabold ${isUp ? "text-emerald-500" : "text-red-500"}`}>
                  {isUp ? "▲" : "▼"} {Math.abs(item.dayChangePercent).toFixed(2)}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
