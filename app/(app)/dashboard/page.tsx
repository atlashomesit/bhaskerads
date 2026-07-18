"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useApp } from "../../../context/AppContext";
import { KpiTile } from "../../../components/ui/KpiTile";
import { GlassCard } from "../../../components/ui/GlassCard";
import { DeltaChip } from "../../../components/ui/DeltaChip";
import { DonutAllocation } from "../../../components/ui/DonutAllocation";
import { GradientButton } from "../../../components/ui/GradientButton";
import { AddFundsModal } from "../../../components/ui/AddFundsModal";
import { Sparkles, ArrowRight, TrendingUp, AlertTriangle, Star } from "lucide-react";
import { BRAND_NAME } from "../../../lib/config";

export default function DashboardPage() {
  const { user, holdings, watchlist, instruments, recommendations } = useApp();
  const [fundsOpen, setFundsOpen] = useState(false);

  const portfolioMetrics = useMemo(() => {
    let currentVal = 0, investedVal = 0, dayPl = 0;
    holdings.forEach(h => {
      const inst = instruments.find(i => i.id === h.instrumentId);
      if (inst) {
        const itemVal = h.quantity * inst.price;
        currentVal  += itemVal;
        investedVal += h.quantity * h.avgBuyPrice;
        dayPl       += itemVal * (inst.dayChangePercent / 100);
      }
    });
    const totalPl        = currentVal - investedVal;
    const totalPlPercent = investedVal > 0 ? (totalPl / investedVal) * 100 : 0;
    const dayPlPercent   = currentVal  > 0 ? (dayPl  / currentVal)  * 100 : 0;

    const historyPoints: number[] = [];
    let seed = currentVal || 500_000;
    for (let i = 0; i < 15; i++) {
      // Deterministic wobble (avoid impure Math.random during render)
      const wobble = 1 + (((i * 37) % 11) - 5) * 0.0004;
      seed = seed * wobble;
      historyPoints.push(Number(seed.toFixed(2)));
    }
    if (currentVal > 0) historyPoints.push(currentVal);

    return { currentVal, investedVal, totalPl, totalPlPercent, dayPl, dayPlPercent, historyPoints };
  }, [holdings, instruments]);

  const watchlistDetails = useMemo(() =>
    watchlist.map(id => instruments.find(i => i.id === id)).filter(Boolean) as typeof instruments,
    [watchlist, instruments]
  );

  const movers = useMemo(() => {
    const sorted = [...instruments].sort((a, b) => b.dayChangePercent - a.dayChangePercent);
    return { gainers: sorted.slice(0, 3), losers: sorted.slice(-3).reverse() };
  }, [instruments]);

  const topRecs = recommendations.slice(0, 3);

  return (
    <div className="space-y-6">

      {/* Greeting */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-black font-display text-slate-900 dark:text-white leading-none">
            Welcome back, {user.name.split(" ")[0]}! 👋
          </h1>
          <span className="text-[10px] md:text-xs font-bold text-slate-400 mt-1.5 block uppercase tracking-wider">
            {BRAND_NAME} · Live NSE prices · Simulated portfolio
          </span>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-50 dark:bg-violet-900/20 border border-violet-200/50 dark:border-violet-700/30">
          <Sparkles className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
          <span className="text-xs font-bold text-violet-700 dark:text-violet-300 capitalize">
            {user.riskAppetite} Appetite · {user.horizon} Horizon
          </span>
        </div>
      </div>

      {/* KPI Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <KpiTile
          label="Portfolio Value"
          value={portfolioMetrics.currentVal}
          delta={portfolioMetrics.totalPl}
          deltaPercent={portfolioMetrics.totalPlPercent}
          prefix="₹"
          history={portfolioMetrics.currentVal > 0 ? portfolioMetrics.historyPoints : undefined}
        />
        <KpiTile
          label="Today's P&L"
          value={portfolioMetrics.dayPl}
          delta={portfolioMetrics.dayPl}
          deltaPercent={portfolioMetrics.dayPlPercent}
          prefix="₹"
        />
        <GlassCard className="flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 tracking-wider uppercase">Simulated Balance</span>
            <h3 className="text-2xl font-extrabold font-display text-slate-900 dark:text-white font-mono mt-1 leading-none">
              ₹{user.cashBalance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </h3>
            <span className="text-[10px] text-slate-400 font-medium mt-2 block">Available cash for simulated buys</span>
          </div>
          <div className="mt-4">
            <GradientButton
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => setFundsOpen(true)}
            >
              Add Funds (Simulated)
            </GradientButton>
          </div>
        </GlassCard>
      </div>

      <AddFundsModal open={fundsOpen} onClose={() => setFundsOpen(false)} />

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left: Recs + Allocation */}
        <div className="lg:col-span-2 space-y-6">

          {/* Recommendations */}
          <div className="space-y-3.5">
            <div className="flex justify-between items-center px-1">
              <h2 className="text-sm font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                Curated Recommendations
              </h2>
              <Link href="/recommendations" className="text-xs font-bold text-violet-600 dark:text-violet-400 hover:underline flex items-center gap-1">
                View All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {topRecs.map((rec) => (
                <GlassCard key={rec.instrument.id} hoverEffect className="flex flex-col justify-between min-h-[160px] !p-4">
                  <div>
                    <div className="flex justify-between items-start">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{rec.instrument.category.replace("_", " ")}</span>
                      <span className="text-[10px] font-extrabold bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 px-2 py-0.5 rounded-md font-mono">
                        {rec.matchScore}% Match
                      </span>
                    </div>
                    <h4 className="text-sm font-black text-slate-900 dark:text-white mt-2 leading-tight">{rec.instrument.name}</h4>
                    <p className="text-[10px] text-slate-400 line-clamp-2 mt-1 leading-relaxed">{rec.reasons[0]}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-xs font-bold font-mono text-slate-700 dark:text-slate-200">₹{rec.instrument.price.toFixed(2)}</span>
                    <Link href={`/instrument/${rec.instrument.id}`}>
                      <GradientButton variant="primary" size="sm" className="!px-3.5 !py-1.5 !text-[11px]">View</GradientButton>
                    </Link>
                  </div>
                </GlassCard>
              ))}
            </div>
          </div>

          {/* Allocation Donut */}
          <GlassCard>
            <h2 className="text-sm font-extrabold text-slate-400 uppercase tracking-wider mb-5">Portfolio Sector Allocation</h2>
            <DonutAllocation />
          </GlassCard>
        </div>

        {/* Right: Watchlist + Movers */}
        <div className="space-y-6">

          {/* Watchlist */}
          <GlassCard>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-sm font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                My Watchlist
              </h2>
              <Link href="/discover" className="text-xs font-bold text-violet-600 dark:text-violet-400 hover:underline">Manage</Link>
            </div>
            <div className="space-y-1 max-h-[220px] overflow-y-auto no-scrollbar">
              {watchlistDetails.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-400">Your watchlist is empty. Add items from Discover.</div>
              ) : watchlistDetails.map(item => (
                <Link
                  key={item.id}
                  href={`/instrument/${item.id}`}
                  className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[10px] font-black text-slate-700 dark:text-white uppercase">
                      {item.ticker.substring(0, 2)}
                    </div>
                    <div>
                      <span className="text-xs font-extrabold text-slate-900 dark:text-white block">{item.ticker}</span>
                      <span className="text-[9px] text-slate-400 block mt-0.5 uppercase tracking-wider">{item.category.replace("_", " ")}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold font-mono text-slate-800 dark:text-white block">₹{item.price.toFixed(2)}</span>
                    <div className="mt-1"><DeltaChip value={item.dayChangePercent} showIcon={false} className="!py-0.5 !px-1.5" /></div>
                  </div>
                </Link>
              ))}
            </div>
          </GlassCard>

          {/* Market Movers */}
          <GlassCard>
            <h2 className="text-sm font-extrabold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              Market Movers
            </h2>
            <div className="space-y-4">
              <div className="space-y-1">
                <span className="text-[10px] font-extrabold text-emerald-500 uppercase tracking-widest block px-1">Top Gainers</span>
                {movers.gainers.map(item => (
                  <Link key={item.id} href={`/instrument/${item.id}`} className="flex justify-between items-center p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">{item.ticker}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono text-slate-500">₹{item.price.toFixed(2)}</span>
                      <DeltaChip value={item.dayChangePercent} className="!py-0.5 !px-1.5" />
                    </div>
                  </Link>
                ))}
              </div>
              <hr className="border-slate-200/60 dark:border-slate-700/40" />
              <div className="space-y-1">
                <span className="text-[10px] font-extrabold text-red-500 uppercase tracking-widest block px-1">Top Losers</span>
                {movers.losers.map(item => (
                  <Link key={item.id} href={`/instrument/${item.id}`} className="flex justify-between items-center p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">{item.ticker}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono text-slate-500">₹{item.price.toFixed(2)}</span>
                      <DeltaChip value={item.dayChangePercent} className="!py-0.5 !px-1.5" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </GlassCard>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="p-4 bg-white/50 dark:bg-slate-900/30 rounded-2xl border border-slate-200/60 dark:border-slate-700/40 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
        <p className="text-[10px] text-slate-400 leading-relaxed">
          <span className="font-extrabold text-slate-600 dark:text-slate-300 uppercase tracking-wider block mb-0.5">Educational Simulator Notice</span>
          All prices and charts use live NSE market data. Buy/sell orders and cash balance are simulated for education only. No real money is traded. Prototype SEBI Registration No: MOCK-RA-0123456789.
        </p>
      </div>
    </div>
  );
}
