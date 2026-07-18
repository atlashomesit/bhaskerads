"use client";

import React, { useState, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useApp } from "../../../context/AppContext";
import { GlassCard } from "../../../components/ui/GlassCard";
import { DeltaChip } from "../../../components/ui/DeltaChip";
import { Search, Star, Filter } from "lucide-react";
import Link from "next/link";

function DiscoverContent() {
  const { instruments, watchlist, toggleWatchlist, marketLive, refreshMarket } = useApp();
  const searchParams = useSearchParams();

  const [searchQuery, setSearchQuery]     = useState(searchParams.get("search") || "");
  const [selectedCategory, setSelectedCategory] = useState<"all" | "stock" | "etf">("all");
  const [selectedSector, setSelectedSector]     = useState("all");

  const sectors = useMemo(() => ["all", ...Array.from(new Set(instruments.map(i => i.sector)))], [instruments]);

  const filtered = useMemo(() =>
    instruments.filter(inst => {
      const q = searchQuery.toLowerCase();
      return (
        (inst.name.toLowerCase().includes(q) || inst.ticker.toLowerCase().includes(q)) &&
        (selectedCategory === "all" || inst.category === selectedCategory) &&
        (selectedSector   === "all" || inst.sector   === selectedSector)
      );
    }),
    [instruments, searchQuery, selectedCategory, selectedSector]
  );

  const categories = [
    { id: "all",   label: "All Assets" },
    { id: "stock", label: "Stocks" },
    { id: "etf",   label: "ETFs" },
  ];

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-black font-display text-slate-900 dark:text-white leading-none">Discover Markets</h1>
          <span className="text-[10px] md:text-xs font-bold text-slate-400 mt-1.5 block uppercase tracking-wider">
            Top 20 NSE stocks + real ETFs · live updates every 3s
          </span>
        </div>
        <button
          type="button"
          onClick={() => refreshMarket("fast")}
          className={`self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border cursor-pointer ${
            marketLive
              ? "border-emerald-300/60 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300"
              : "border-amber-300/60 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300"
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${marketLive ? "bg-emerald-500 animate-pulse" : "bg-amber-500"}`} />
          {marketLive ? "NSE Live · 3s" : "Reconnect"}
        </button>
      </div>

      {/* Filters */}
      <GlassCard className="!p-4 space-y-4">
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, ticker, or fund..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/40 rounded-xl pl-12 pr-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500 transition-all text-slate-900 dark:text-white placeholder:text-slate-400"
          />
        </div>
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between select-none">
          <div className="flex bg-slate-100/80 dark:bg-slate-800/60 p-1 rounded-full border border-slate-200/60 dark:border-slate-700/40 self-start overflow-x-auto no-scrollbar">
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id as typeof selectedCategory)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  selectedCategory === cat.id
                    ? "bg-white dark:bg-slate-700 text-slate-800 dark:text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-700 dark:hover:text-white"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/40 rounded-xl px-3 py-2">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={selectedSector}
              onChange={e => setSelectedSector(e.target.value)}
              className="bg-transparent border-none text-xs font-bold text-slate-800 dark:text-white focus:outline-none cursor-pointer"
            >
              <option value="all">All Sectors</option>
              {sectors.filter(s => s !== "all").map(sec => (
                <option key={sec} value={sec}>{sec}</option>
              ))}
            </select>
          </div>
        </div>
      </GlassCard>

      {/* Results */}
      <div className="space-y-3">
        <div className="flex justify-between items-center px-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Showing {filtered.length} Assets</span>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Sorted by relevance</span>
        </div>

        {filtered.length === 0 ? (
          <GlassCard className="py-12 flex flex-col items-center justify-center text-center">
            <span className="text-sm font-semibold text-slate-400">No instruments matched your criteria</span>
            <span className="text-xs text-slate-400/80 mt-1">Try tweaking your search or filters</span>
          </GlassCard>
        ) : (
          <div className="space-y-2.5">
            {filtered.map(item => {
              const isWl = watchlist.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="w-full flex items-center justify-between p-4 rounded-2xl border border-slate-200/50 dark:border-slate-700/40 hover:border-violet-400/30 bg-white/50 dark:bg-slate-900/20 backdrop-blur-md hover:bg-white/80 dark:hover:bg-slate-900/40 transition-all select-none group"
                >
                  <Link href={`/instrument/${item.id}`} className="flex items-center gap-3.5 flex-1 min-w-0">
                    <div className="w-10 h-10 rounded-xl grad-primary flex items-center justify-center text-white font-bold text-sm shadow-md shadow-violet-500/10 group-hover:scale-105 transition-transform shrink-0">
                      {item.ticker.substring(0, 2)}
                    </div>
                    <div className="text-left min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-slate-900 dark:text-white truncate">{item.name}</span>
                        <span className="text-[9px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded uppercase shrink-0">
                          {item.category.replace("_", " ")}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-slate-400 block mt-1.5 truncate">
                        {item.ticker} · {item.sector}
                      </span>
                    </div>
                  </Link>

                  <div className="flex items-center gap-4 ml-4 shrink-0">
                    <Link href={`/instrument/${item.id}`} className="text-right">
                      <span className="text-sm font-bold font-mono text-slate-800 dark:text-white block">₹{item.price.toFixed(2)}</span>
                      <div className="mt-1"><DeltaChip value={item.dayChangePercent} className="!py-0.5 !px-1.5" /></div>
                    </Link>
                    <button
                      onClick={e => { e.stopPropagation(); toggleWatchlist(item.id); }}
                      className={`p-2 rounded-full border transition-all cursor-pointer ${
                        isWl
                          ? "border-amber-300/50 bg-amber-50 dark:bg-amber-900/20 text-amber-500"
                          : "border-slate-200/60 dark:border-slate-700/40 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-400"
                      }`}
                    >
                      <Star className={`w-4 h-4 ${isWl ? "fill-amber-500" : ""}`} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function DiscoverPage() {
  return (
    <Suspense fallback={
      <div className="py-12 flex flex-col items-center justify-center text-center text-slate-400">
        <p className="text-sm font-semibold">Loading Markets...</p>
      </div>
    }>
      <DiscoverContent />
    </Suspense>
  );
}
