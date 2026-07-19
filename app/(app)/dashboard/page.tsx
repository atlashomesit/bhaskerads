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
import { MarketStatusBadge } from "../../../components/ui/MarketStatusBadge";
import { Disclaimer } from "../../../components/ui/Disclaimer";
import { Sparkles, ArrowRight, TrendingUp, Star } from "lucide-react";
import { summarisePortfolio } from "../../../lib/portfolio";
import { formatCurrency } from "../../../lib/format";

/** Movers shown per column. */
const MOVER_COUNT = 3;

export default function DashboardPage() {
  const { user, holdings, watchlist, instruments, recommendations } = useApp();
  const [fundsOpen, setFundsOpen] = useState(false);

  const portfolio = useMemo(
    () => summarisePortfolio(holdings, instruments),
    [holdings, instruments]
  );

  const watchlistDetails = useMemo(
    () => watchlist.map(id => instruments.find(i => i.id === id)).filter(i => i !== undefined),
    [watchlist, instruments]
  );

  /**
   * Movers are ranked only over instruments we hold a live quote for.
   * Including unpriced ones sorted them as if flat, which pushed real losers
   * out of the "top losers" list.
   */
  const movers = useMemo(() => {
    const priced = instruments.filter(i => i.dayChangePercent !== undefined);
    const sorted = [...priced].sort((a, b) => b.dayChangePercent! - a.dayChangePercent!);
    return {
      gainers: sorted.filter(i => i.dayChangePercent! > 0).slice(0, MOVER_COUNT),
      losers: sorted.filter(i => i.dayChangePercent! < 0).slice(-MOVER_COUNT).reverse(),
    };
  }, [instruments]);

  const topRecs = useMemo(
    () => recommendations.filter(r => r.scored).slice(0, 3),
    [recommendations]
  );

  const hasHoldings = holdings.length > 0;

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-black font-display text-slate-900 dark:text-white leading-none">
            Welcome back, {user.name.split(" ")[0]}
          </h1>
          <span className="text-[10px] md:text-xs font-bold text-slate-400 mt-1.5 block uppercase tracking-wider">
            Live NSE prices · Simulated portfolio
          </span>
        </div>
        <div className="flex items-center gap-2">
          <MarketStatusBadge />
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-50 dark:bg-violet-900/20 border border-violet-200/50 dark:border-violet-700/30">
            <Sparkles className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
            <span className="text-xs font-bold text-violet-700 dark:text-violet-300 capitalize">
              {user.riskAppetite} · {user.horizon} term
            </span>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <KpiTile
          label="Portfolio Value"
          value={hasHoldings ? portfolio.currentValue : undefined}
          deltaPercent={hasHoldings ? portfolio.dayPlPercent : undefined}
          prefix="₹"
          footnote={
            hasHoldings
              ? `Invested ${formatCurrency(portfolio.investedValue, { decimals: 0 })}`
              : "No holdings yet"
          }
        />
        <KpiTile
          label="Today's P&L"
          value={hasHoldings ? portfolio.dayPl : undefined}
          deltaPercent={hasHoldings ? portfolio.dayPlPercent : undefined}
          prefix="₹"
          footnote={
            portfolio.unpricedCount > 0
              ? `${portfolio.unpricedCount} position(s) awaiting a live price`
              : undefined
          }
        />
        <GlassCard className="flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 tracking-wider uppercase">
              Simulated Balance
            </span>
            <h3 className="text-2xl font-extrabold font-display text-slate-900 dark:text-white font-mono mt-1 leading-none">
              {formatCurrency(user.cashBalance)}
            </h3>
            <span className="text-[10px] text-slate-400 font-medium mt-2 block">
              Available for simulated orders
            </span>
          </div>
          <div className="mt-4">
            <GradientButton variant="outline" size="sm" className="w-full" onClick={() => setFundsOpen(true)}>
              Add Funds (Simulated)
            </GradientButton>
          </div>
        </GlassCard>
      </div>

      <AddFundsModal open={fundsOpen} onClose={() => setFundsOpen(false)} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Recommendations */}
          <div className="space-y-3.5">
            <div className="flex justify-between items-center px-1">
              <h2 className="text-sm font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                Suitability Matches
              </h2>
              <Link
                href="/recommendations"
                className="text-xs font-bold text-violet-600 dark:text-violet-400 hover:underline flex items-center gap-1"
              >
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {topRecs.length === 0 ? (
              <GlassCard className="py-8 text-center">
                <p className="text-xs font-semibold text-slate-400">
                  Waiting for enough price history to rank instruments…
                </p>
              </GlassCard>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {topRecs.map(rec => (
                  <GlassCard
                    key={rec.instrument.id}
                    hoverEffect
                    className="flex flex-col justify-between min-h-[160px] !p-4"
                  >
                    <div>
                      <div className="flex justify-between items-start gap-2">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          {rec.instrument.category}
                        </span>
                        <span className="text-[10px] font-extrabold bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 px-2 py-0.5 rounded-md font-mono shrink-0">
                          {rec.matchScore}% fit
                        </span>
                      </div>
                      <h4 className="text-sm font-black text-slate-900 dark:text-white mt-2 leading-tight">
                        {rec.instrument.name}
                      </h4>
                      <p className="text-[10px] text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                        {rec.reasons[0]}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-xs font-bold font-mono text-slate-700 dark:text-slate-200">
                        {formatCurrency(rec.instrument.price)}
                      </span>
                      <Link href={`/instrument/${rec.instrument.id}`}>
                        <GradientButton variant="primary" size="sm" className="!px-3.5 !py-1.5 !text-[11px]">
                          View
                        </GradientButton>
                      </Link>
                    </div>
                  </GlassCard>
                ))}
              </div>
            )}
          </div>

          {/* Allocation */}
          <GlassCard>
            <h2 className="text-sm font-extrabold text-slate-400 uppercase tracking-wider mb-5">
              Sector Allocation
            </h2>
            <DonutAllocation />
          </GlassCard>
        </div>

        <div className="space-y-6">
          {/* Watchlist */}
          <GlassCard>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-sm font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                Watchlist
              </h2>
              <Link href="/discover" className="text-xs font-bold text-violet-600 dark:text-violet-400 hover:underline">
                Manage
              </Link>
            </div>
            <div className="space-y-1 max-h-[220px] overflow-y-auto no-scrollbar">
              {watchlistDetails.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-400">
                  Your watchlist is empty. Add instruments from Discover.
                </div>
              ) : (
                watchlistDetails.map(item => (
                  <Link
                    key={item.id}
                    href={`/instrument/${item.id}`}
                    className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[10px] font-black text-slate-700 dark:text-white uppercase shrink-0">
                        {item.ticker.substring(0, 2)}
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-extrabold text-slate-900 dark:text-white block truncate">
                          {item.ticker}
                        </span>
                        <span className="text-[9px] text-slate-400 block mt-0.5 uppercase tracking-wider">
                          {item.category}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs font-bold font-mono text-slate-800 dark:text-white block">
                        {formatCurrency(item.price)}
                      </span>
                      <div className="mt-1">
                        <DeltaChip value={item.dayChangePercent} showIcon={false} className="!py-0.5 !px-1.5" />
                      </div>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </GlassCard>

          {/* Movers */}
          <GlassCard>
            <h2 className="text-sm font-extrabold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              Market Movers
            </h2>
            {movers.gainers.length === 0 && movers.losers.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">Waiting for live prices…</p>
            ) : (
              <div className="space-y-4">
                {([
                  ["Top Gainers", movers.gainers, "text-emerald-500"],
                  ["Top Losers", movers.losers, "text-red-500"],
                ] as const).map(([title, list, colour], index) => (
                  <React.Fragment key={title}>
                    {index === 1 && <hr className="border-slate-200/60 dark:border-slate-700/40" />}
                    <div className="space-y-1">
                      <span className={`text-[10px] font-extrabold uppercase tracking-widest block px-1 ${colour}`}>
                        {title}
                      </span>
                      {list.length === 0 ? (
                        <p className="text-[10px] text-slate-400 px-1 py-2">None today</p>
                      ) : (
                        list.map(item => (
                          <Link
                            key={item.id}
                            href={`/instrument/${item.id}`}
                            className="flex justify-between items-center p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                          >
                            <span className="text-xs font-bold text-slate-900 dark:text-white">{item.ticker}</span>
                            <div className="flex items-center gap-3">
                              <span className="text-xs font-mono text-slate-500">
                                {formatCurrency(item.price)}
                              </span>
                              <DeltaChip value={item.dayChangePercent} className="!py-0.5 !px-1.5" />
                            </div>
                          </Link>
                        ))
                      )}
                    </div>
                  </React.Fragment>
                ))}
              </div>
            )}
          </GlassCard>
        </div>
      </div>

      <Disclaimer />
    </div>
  );
}
