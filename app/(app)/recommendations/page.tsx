"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useApp } from "../../../context/AppContext";
import { RecommendationResult } from "../../../lib/recommendations/recommendationEngine";
import { GlassCard } from "../../../components/ui/GlassCard";
import { RiskMeter } from "../../../components/ui/RiskMeter";
import { DeltaChip } from "../../../components/ui/DeltaChip";
import { GradientButton } from "../../../components/ui/GradientButton";
import { WhyThisSheet } from "../../../components/ui/WhyThisSheet";
import { Sparkles, RefreshCw, Scale } from "lucide-react";

type FilterTab = "foryou" | "trending" | "growth" | "income" | "diversifiers";

function shuffleDeterministic(list: RecommendationResult[], seed: number): RecommendationResult[] {
  const arr = [...list];
  let s = seed || 1;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function RecommendationsPage() {
  const { user, holdings, recommendations, instruments } = useApp();

  const [activeTab, setActiveTab]   = useState<FilterTab>("foryou");
  const [selectedRec, setSelectedRec] = useState<RecommendationResult | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(1);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      setShuffleSeed(s => s + 1);
    }, 800);
  };

  const displayRecs = useMemo(
    () => (shuffleSeed <= 1 ? recommendations : shuffleDeterministic(recommendations, shuffleSeed)),
    [recommendations, shuffleSeed]
  );

  const topPick = recommendations[0];

  const filteredRecs = useMemo(() => {
    switch (activeTab) {
      case "trending":
        return [...displayRecs]
          .filter(r => r.instrument.momentumScore >= 55)
          .sort((a, b) => b.instrument.momentumScore - a.instrument.momentumScore);
      case "growth":
        return [...displayRecs]
          .filter(r => r.instrument.growthScore >= 55)
          .sort((a, b) => b.instrument.growthScore - a.instrument.growthScore);
      case "income":
        return [...displayRecs]
          .filter(r => r.instrument.dividendScore >= 40 || r.instrument.sector === "Debt")
          .sort((a, b) => b.instrument.dividendScore - a.instrument.dividendScore);
      case "diversifiers":
        return displayRecs.filter(
          r =>
            r.instrument.sector === "Precious Metals" ||
            r.instrument.sector === "Debt" ||
            r.instrument.category === "etf"
        );
      default:
        return displayRecs;
    }
  }, [activeTab, displayRecs]);

  const rebalanceConsole = useMemo(() => {
    if (holdings.length === 0) return { status: "empty", message: "Your portfolio is empty. Add recommended assets to start building diversified wealth.", suggestion: null };
    const sectorTotals: Record<string, number> = {};
    let totalVal = 0;
    holdings.forEach(h => {
      const inst = instruments.find(i => i.id === h.instrumentId);
      if (inst) { const v = h.quantity * inst.price; totalVal += v; sectorTotals[inst.sector] = (sectorTotals[inst.sector] || 0) + v; }
    });
    let maxSector = "", maxExposure = 0;
    Object.entries(sectorTotals).forEach(([sec, v]) => { const pct = (v / totalVal) * 100; if (pct > maxExposure) { maxExposure = pct; maxSector = sec; } });
    if (maxExposure > 35) {
      const candidate = instruments.find(i => i.sector !== maxSector && (i.sector === "Debt" || i.sector === "Precious Metals" || i.category === "mutual_fund"));
      return { status: "risk", message: `Your ${maxSector} exposure is ${maxExposure.toFixed(0)}%. Consider rebalancing.`, suggestion: candidate ? { text: `Add ${candidate.name} (${candidate.ticker}) to hedge concentration risk.`, id: candidate.id } : null };
    }
    return { status: "healthy", message: "Your portfolio sector concentration is well diversified. Maintain allocation thresholds.", suggestion: null };
  }, [holdings, instruments]);

  const tabs = [
    { id: "foryou",       label: "For You" },
    { id: "trending",     label: "Trending" },
    { id: "growth",       label: "High Growth" },
    { id: "income",       label: "Stable Income" },
    { id: "diversifiers", label: "Diversifiers" },
  ];

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex justify-between items-start select-none">
        <div>
          <h1 className="text-xl md:text-2xl font-black font-display text-slate-900 dark:text-white leading-none">Personalized Picks</h1>
          <span className="text-[10px] md:text-xs font-bold text-slate-400 mt-1.5 block uppercase tracking-wider">
            Curated for a {user.riskAppetite}, {user.horizon}-term investor
          </span>
        </div>
        <button
          onClick={handleRefresh}
          className="p-2 border border-slate-200/60 dark:border-slate-700/40 rounded-full hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer text-slate-400 hover:text-slate-700 dark:hover:text-white"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin text-violet-600" : ""}`} />
        </button>
      </div>

      {/* Top Pick Hero */}
      {topPick && (
        <div className="relative rounded-3xl overflow-hidden shadow-2xl shadow-violet-500/15 select-none group">
          <div className="absolute inset-0 grad-primary" />
          <div className="absolute inset-0 bg-gradient-to-br from-violet-600/20 via-transparent to-pink-600/20" />
          <div className="relative p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 z-10 text-white">
            <div className="space-y-3 flex-1">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur text-[10px] font-extrabold uppercase tracking-widest">
                <Sparkles className="w-3.5 h-3.5 text-pink-200" />
                <span>Top Pick of the Day</span>
              </div>
              <h2 className="text-xl md:text-3xl font-black font-display leading-tight">
                {topPick.instrument.name} ({topPick.instrument.ticker})
              </h2>
              <p className="text-xs text-violet-100 font-semibold leading-relaxed max-w-lg">
                Matches {topPick.matchScore}% of your profile. {topPick.reasons[0]}.
              </p>
              <div className="flex gap-2 flex-wrap">
                {topPick.reasons.slice(1, 3).map((r, i) => (
                  <span key={i} className="text-[9px] font-bold bg-white/10 px-2.5 py-1 rounded-full">✓ {r}</span>
                ))}
              </div>
            </div>
            <div className="flex flex-row md:flex-col items-center gap-4 shrink-0">
              <div className="w-20 h-20 rounded-full bg-white/10 backdrop-blur border border-white/15 flex flex-col items-center justify-center">
                <span className="text-xl font-extrabold font-mono">{topPick.matchScore}%</span>
                <span className="text-[8px] font-bold uppercase tracking-wide opacity-80">Match</span>
              </div>
              <Link href={`/instrument/${topPick.instrument.id}`}>
                <button className="px-5 py-2.5 rounded-full bg-white text-violet-700 font-extrabold text-xs hover:bg-slate-100 transition-colors">
                  Invest Now
                </button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Tab Switcher */}
      <div className="flex bg-slate-100/80 dark:bg-slate-800/60 p-1 rounded-xl border border-slate-200/60 dark:border-slate-700/40 overflow-x-auto no-scrollbar select-none w-max max-w-full">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as FilterTab)}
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
        Showing {filteredRecs.length} {activeTab === "foryou" ? "personalized" : activeTab} pick{filteredRecs.length === 1 ? "" : "s"}
      </p>

      {/* Rebalance Console */}
      <GlassCard className="select-none">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-violet-50 dark:bg-violet-900/20 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
            <Scale className="w-5 h-5" />
          </div>
          <div className="flex-1 space-y-1.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Portfolio Concentration Rebalancer</span>
            <p className={`text-xs font-bold leading-relaxed ${rebalanceConsole.status === "risk" ? "text-amber-700 dark:text-amber-400" : "text-slate-800 dark:text-white"}`}>
              {rebalanceConsole.message}
            </p>
            {rebalanceConsole.suggestion && (
              <div className="flex items-center justify-between gap-4 mt-3 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-200/60 dark:border-slate-700/40">
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 leading-tight">{rebalanceConsole.suggestion.text}</span>
                <Link href={`/instrument/${rebalanceConsole.suggestion.id}`}>
                  <GradientButton variant="primary" size="sm" className="!px-3.5 !py-1.5 !text-[10px]">Simulate Buy</GradientButton>
                </Link>
              </div>
            )}
          </div>
        </div>
      </GlassCard>

      {/* Recommendation Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredRecs.length === 0 ? (
          <GlassCard className="md:col-span-2 lg:col-span-3 text-center py-10">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">No matches for this filter</p>
            <p className="text-xs text-slate-400 mt-1">Try another tab or refresh recommendations.</p>
          </GlassCard>
        ) : filteredRecs.map(rec => {
          return (
            <GlassCard key={rec.instrument.id} className="hover:border-violet-400/30 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[10px] font-black text-slate-700 dark:text-white uppercase">
                      {rec.instrument.ticker.substring(0, 2)}
                    </div>
                    <div>
                      <span className="text-xs font-black text-slate-900 dark:text-white block leading-none">{rec.instrument.ticker}</span>
                      <span className="text-[9px] font-bold text-slate-400 block mt-1 uppercase tracking-wider">{rec.instrument.category.replace("_", " ")}</span>
                    </div>
                  </div>
                  <span className="text-[10px] font-extrabold bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300 px-2 py-0.5 rounded-full font-mono">
                    {rec.matchScore}% Match
                  </span>
                </div>

                <hr className="border-slate-200/60 dark:border-slate-700/40" />

                <div className="space-y-2">
                  <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed block">{rec.reasons[0]}</span>
                  <RiskMeter risk={rec.instrument.riskRating} className="py-1" />
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-200/60 dark:border-slate-700/40 flex justify-between items-center gap-3 select-none">
                <div>
                  <span className="text-xs font-bold font-mono text-slate-800 dark:text-white">₹{rec.instrument.price.toFixed(2)}</span>
                  <DeltaChip value={rec.instrument.dayChangePercent} className="!py-0.5 !px-1.5 ml-2" />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => { setSelectedRec(rec); setIsSheetOpen(true); }}
                    className="px-3 py-1.5 border border-slate-200/60 dark:border-slate-700/40 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-xs font-bold rounded-full text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    Why This?
                  </button>
                  <Link href={`/instrument/${rec.instrument.id}`}>
                    <GradientButton variant="primary" size="sm" className="!px-4 !py-1.5 !text-xs">Invest</GradientButton>
                  </Link>
                </div>
              </div>
            </GlassCard>
          );
        })}
      </div>

      {/* WhyThis Sheet */}
      <WhyThisSheet isOpen={isSheetOpen} onClose={() => setIsSheetOpen(false)} recommendation={selectedRec} />
    </div>
  );
}
