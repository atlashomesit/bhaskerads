"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useApp } from "../../../context/AppContext";
import type { RecommendationResult } from "../../../lib/recommendations/recommendationEngine";
import { GlassCard } from "../../../components/ui/GlassCard";
import { RiskMeter } from "../../../components/ui/RiskMeter";
import { DeltaChip } from "../../../components/ui/DeltaChip";
import { GradientButton } from "../../../components/ui/GradientButton";
import { WhyThisSheet } from "../../../components/ui/WhyThisSheet";
import { Disclaimer } from "../../../components/ui/Disclaimer";
import { Sparkles, RefreshCw, Scale } from "lucide-react";
import { largestConcentration } from "../../../lib/portfolio";
import { formatCurrency } from "../../../lib/format";

type FilterTab = "foryou" | "trending" | "growth" | "stable" | "diversifiers";

const TABS: { id: FilterTab; label: string; hint: string }[] = [
  { id: "foryou", label: "For You", hint: "Ranked by fit with your profile" },
  { id: "trending", label: "Trending", hint: "Strongest 1-month price trend" },
  { id: "growth", label: "High Growth", hint: "Strongest 1-year price trend" },
  { id: "stable", label: "Low Volatility", hint: "Lowest realised volatility" },
  { id: "diversifiers", label: "Diversifiers", hint: "Debt, gold and broad-market exposure" },
];

/** Sector share above which the rebalancer flags concentration. */
const CONCENTRATION_THRESHOLD = 35;

export default function RecommendationsPage() {
  const { user, holdings, recommendations, instruments, refreshMarket, marketStatus } = useApp();

  const [activeTab, setActiveTab] = useState<FilterTab>("foryou");
  const [selectedRec, setSelectedRec] = useState<RecommendationResult | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  /**
   * Refresh re-pulls market data, which re-derives every signal and re-runs
   * scoring. It used to just shuffle the already-computed list into a random
   * order — so the "Top Pick of the Day" changed on every click while the
   * underlying analysis stayed identical.
   */
  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      await refreshMarket("full");
    } finally {
      setIsRefreshing(false);
    }
  };

  const scored = useMemo(() => recommendations.filter(r => r.scored), [recommendations]);
  const topPick = scored[0];

  const filteredRecs = useMemo(() => {
    switch (activeTab) {
      case "trending":
        return [...scored]
          .filter(r => (r.instrument.momentumScore ?? 0) > 55)
          .sort((a, b) => (b.instrument.momentumScore ?? 0) - (a.instrument.momentumScore ?? 0));
      case "growth":
        return [...scored]
          .filter(r => (r.instrument.growthScore ?? 0) > 55)
          .sort((a, b) => (b.instrument.growthScore ?? 0) - (a.instrument.growthScore ?? 0));
      case "stable":
        return [...scored]
          .filter(r => r.instrument.volatilityScore !== undefined)
          .sort((a, b) => a.instrument.volatilityScore! - b.instrument.volatilityScore!);
      case "diversifiers":
        return scored.filter(
          r =>
            r.instrument.sector === "Precious Metals" ||
            r.instrument.sector === "Debt" ||
            r.instrument.sector === "Diversified"
        );
      default:
        return scored;
    }
  }, [activeTab, scored]);

  const rebalance = useMemo(() => {
    if (holdings.length === 0) {
      return {
        tone: "neutral" as const,
        message: "Your portfolio is empty. Adding a few positions will enable concentration analysis.",
        suggestion: null,
      };
    }

    const largest = largestConcentration(holdings, instruments);
    if (!largest) {
      return {
        tone: "neutral" as const,
        message: "Waiting for live prices before analysing concentration.",
        suggestion: null,
      };
    }

    if (largest.percentage > CONCENTRATION_THRESHOLD) {
      // Suggest the best-fitting instrument outside the concentrated sector.
      const candidate = scored.find(
        r =>
          r.instrument.sector !== largest.sector &&
          (r.instrument.sector === "Debt" ||
            r.instrument.sector === "Precious Metals" ||
            r.instrument.sector === "Diversified")
      );
      return {
        tone: "warning" as const,
        message: `${largest.sector} is ${largest.percentage.toFixed(0)}% of your portfolio, above the ${CONCENTRATION_THRESHOLD}% concentration threshold.`,
        suggestion: candidate
          ? {
              text: `${candidate.instrument.name} (${candidate.instrument.ticker}) sits outside ${largest.sector}.`,
              id: candidate.instrument.id,
            }
          : null,
      };
    }

    return {
      tone: "healthy" as const,
      message: `Largest sector exposure is ${largest.sector} at ${largest.percentage.toFixed(0)}%, within the ${CONCENTRATION_THRESHOLD}% threshold.`,
      suggestion: null,
    };
  }, [holdings, instruments, scored]);

  const activeHint = TABS.find(t => t.id === activeTab)?.hint;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start gap-4 select-none">
        <div>
          <h1 className="text-xl md:text-2xl font-black font-display text-slate-900 dark:text-white leading-none">
            Suitability Matches
          </h1>
          <span className="text-[10px] md:text-xs font-bold text-slate-400 mt-1.5 block uppercase tracking-wider">
            {/* "an aggressive" vs "a balanced" — the only vowel-initial appetite. */}
            Ranked for {user.riskAppetite === "aggressive" ? "an" : "a"} {user.riskAppetite},{" "}
            {user.horizon}-term profile
          </span>
        </div>
        <button
          onClick={handleRefresh}
          disabled={isRefreshing}
          aria-label="Refresh market data and re-rank"
          className="p-2 border border-slate-200/60 dark:border-slate-700/40 rounded-full hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer text-slate-400 hover:text-slate-700 dark:hover:text-white disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin text-violet-600" : ""}`} />
        </button>
      </div>

      {scored.length === 0 ? (
        <GlassCard className="py-14 text-center">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            {marketStatus === "offline"
              ? "Market data is unavailable right now"
              : "Loading market history…"}
          </p>
          <p className="text-xs text-slate-400 mt-1.5 max-w-md mx-auto">
            {marketStatus === "offline"
              ? "Instruments are ranked from live price history. Retry once the feed is reachable."
              : "Instruments are ranked once enough real price history has loaded to measure volatility and trend."}
          </p>
          {marketStatus === "offline" && (
            <GradientButton variant="primary" size="sm" className="mt-4" onClick={handleRefresh}>
              Retry
            </GradientButton>
          )}
        </GlassCard>
      ) : (
        <>
          {/* Top pick */}
          {topPick && (
            <div className="relative rounded-3xl overflow-hidden shadow-2xl shadow-violet-500/15 select-none">
              <div className="absolute inset-0 grad-primary" />
              <div className="absolute inset-0 bg-gradient-to-br from-violet-600/20 via-transparent to-pink-600/20" />
              <div className="relative p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 z-10 text-white">
                <div className="space-y-3 flex-1">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur text-[10px] font-extrabold uppercase tracking-widest">
                    <Sparkles className="w-3.5 h-3.5 text-pink-200" />
                    <span>Closest fit to your profile</span>
                  </div>
                  <h2 className="text-xl md:text-3xl font-black font-display leading-tight">
                    {topPick.instrument.name}{" "}
                    <span className="opacity-70">({topPick.instrument.ticker})</span>
                  </h2>
                  <p className="text-xs text-violet-100 font-semibold leading-relaxed max-w-lg">
                    {topPick.reasons[0]}
                  </p>
                  <div className="flex gap-2 flex-wrap">
                    {topPick.reasons.slice(1, 3).map(reason => (
                      <span key={reason} className="text-[9px] font-bold bg-white/10 px-2.5 py-1 rounded-full">
                        {reason}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-row md:flex-col items-center gap-4 shrink-0">
                  <div className="w-20 h-20 rounded-full bg-white/10 backdrop-blur border border-white/15 flex flex-col items-center justify-center">
                    <span className="text-xl font-extrabold font-mono">{topPick.matchScore}%</span>
                    <span className="text-[8px] font-bold uppercase tracking-wide opacity-80">Fit</span>
                  </div>
                  <Link href={`/instrument/${topPick.instrument.id}`}>
                    <button className="px-5 py-2.5 rounded-full bg-white text-violet-700 font-extrabold text-xs hover:bg-slate-100 transition-colors cursor-pointer">
                      View details
                    </button>
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="flex bg-slate-100/80 dark:bg-slate-800/60 p-1 rounded-xl border border-slate-200/60 dark:border-slate-700/40 overflow-x-auto no-scrollbar select-none w-max max-w-full">
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer whitespace-nowrap ${
                  activeTab === tab.id
                    ? "bg-white dark:bg-slate-700 text-slate-800 dark:text-white shadow-sm font-black"
                    : "text-slate-400 hover:text-slate-700 dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <p className="text-[11px] text-slate-400 font-medium px-1 -mt-3">
            {filteredRecs.length} instrument{filteredRecs.length === 1 ? "" : "s"} · {activeHint}
          </p>

          {/* Rebalancer */}
          <GlassCard className="select-none">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-violet-50 dark:bg-violet-900/20 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                <Scale className="w-5 h-5" />
              </div>
              <div className="flex-1 space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Concentration Check
                </span>
                <p
                  className={`text-xs font-bold leading-relaxed ${
                    rebalance.tone === "warning"
                      ? "text-amber-700 dark:text-amber-400"
                      : "text-slate-800 dark:text-white"
                  }`}
                >
                  {rebalance.message}
                </p>
                {rebalance.suggestion && (
                  <div className="flex items-center justify-between gap-4 mt-3 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-200/60 dark:border-slate-700/40">
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 leading-tight">
                      {rebalance.suggestion.text}
                    </span>
                    <Link href={`/instrument/${rebalance.suggestion.id}`} className="shrink-0">
                      <GradientButton variant="primary" size="sm" className="!px-3.5 !py-1.5 !text-[10px]">
                        View
                      </GradientButton>
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </GlassCard>

          {/* Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredRecs.length === 0 ? (
              <GlassCard className="md:col-span-2 lg:col-span-3 text-center py-10">
                <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  Nothing matches this filter today
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  These filters reflect live market conditions, so they can legitimately be empty.
                </p>
              </GlassCard>
            ) : (
              filteredRecs.map(rec => (
                <GlassCard
                  key={rec.instrument.id}
                  className="hover:border-violet-400/30 flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="flex justify-between items-start gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[10px] font-black text-slate-700 dark:text-white uppercase shrink-0">
                          {rec.instrument.ticker.substring(0, 2)}
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-black text-slate-900 dark:text-white block leading-none truncate">
                            {rec.instrument.ticker}
                          </span>
                          <span className="text-[9px] font-bold text-slate-400 block mt-1 uppercase tracking-wider">
                            {rec.instrument.category}
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] font-extrabold bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300 px-2 py-0.5 rounded-full font-mono shrink-0">
                        {rec.matchScore}% fit
                      </span>
                    </div>

                    <hr className="border-slate-200/60 dark:border-slate-700/40" />

                    <div className="space-y-2">
                      <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed block min-h-[26px]">
                        {rec.reasons[0]}
                      </span>
                      <RiskMeter risk={rec.instrument.riskRating} className="py-1" />
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-200/60 dark:border-slate-700/40 flex justify-between items-center gap-3 select-none">
                    <div className="min-w-0">
                      <span className="text-xs font-bold font-mono text-slate-800 dark:text-white">
                        {formatCurrency(rec.instrument.price)}
                      </span>
                      <DeltaChip
                        value={rec.instrument.dayChangePercent}
                        className="!py-0.5 !px-1.5 ml-2"
                      />
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={() => {
                          setSelectedRec(rec);
                          setIsSheetOpen(true);
                        }}
                        className="px-3 py-1.5 border border-slate-200/60 dark:border-slate-700/40 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-xs font-bold rounded-full text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer"
                      >
                        Why?
                      </button>
                      <Link href={`/instrument/${rec.instrument.id}`}>
                        <GradientButton variant="primary" size="sm" className="!px-4 !py-1.5 !text-xs">
                          View
                        </GradientButton>
                      </Link>
                    </div>
                  </div>
                </GlassCard>
              ))
            )}
          </div>
        </>
      )}

      <Disclaimer />

      <WhyThisSheet
        isOpen={isSheetOpen}
        onClose={() => setIsSheetOpen(false)}
        recommendation={selectedRec}
      />
    </div>
  );
}
