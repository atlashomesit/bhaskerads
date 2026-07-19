"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useApp } from "../../context/AppContext";
import { getEquities } from "../../lib/market/symbols";
import { MarketStatusBadge } from "./MarketStatusBadge";
import { formatCurrency, formatIstTime } from "../../lib/format";

export function LiveMarketTicker() {
  const { instruments, marketUpdatedAt } = useApp();

  // Only ticker instruments we have a real price for — an empty rail is
  // better than a rail of dashes.
  const items = useMemo(
    () => getEquities(instruments).filter(i => i.price !== undefined),
    [instruments]
  );

  return (
    <div className="relative z-10 w-full bg-white/80 dark:bg-slate-900/80 backdrop-blur border-y border-slate-200/80 dark:border-slate-700/50 select-none">
      <div className="flex items-center gap-3 px-4 py-1.5 border-b border-slate-100/80 dark:border-slate-800/80">
        <MarketStatusBadge className="!px-2 !py-1" />
        {marketUpdatedAt && (
          <span className="text-[10px] font-semibold text-slate-400">
            Updated {formatIstTime(marketUpdatedAt)} IST
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="py-3 px-4">
          <span className="text-[10px] font-semibold text-slate-400">Loading market prices…</span>
        </div>
      ) : (
        <div className="py-2.5 overflow-hidden">
          {/* Duplicated once so the marquee loops without a visible seam. */}
          <div className="flex animate-marquee whitespace-nowrap gap-12 w-max items-center">
            {[...items, ...items].map((item, index) => {
              const isUp = (item.dayChangePercent ?? 0) >= 0;
              return (
                <Link
                  key={`${item.id}-${index}`}
                  href={`/instrument/${item.id}`}
                  className="inline-flex items-center gap-2 px-2 hover:opacity-70 transition-opacity"
                  // The second copy is decorative; keep it out of the a11y tree.
                  aria-hidden={index >= items.length}
                  tabIndex={index >= items.length ? -1 : undefined}
                >
                  <span className="font-extrabold text-xs text-slate-800 dark:text-slate-200 tracking-wider">
                    {item.ticker}
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-600 dark:text-slate-400">
                    {formatCurrency(item.price)}
                  </span>
                  <span
                    className={`text-[10px] font-extrabold ${
                      isUp ? "text-emerald-500" : "text-red-500"
                    }`}
                  >
                    {isUp ? "▲" : "▼"} {Math.abs(item.dayChangePercent ?? 0).toFixed(2)}%
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
