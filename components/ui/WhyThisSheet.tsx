"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Sparkles, AlertTriangle, ShieldCheck, Calendar, Layers, TrendingUp } from "lucide-react";
import type { RecommendationResult } from "../../lib/recommendations/recommendationEngine";
import { FACTOR_MAX } from "../../lib/recommendations/recommendationEngine";

interface WhyThisSheetProps {
  isOpen: boolean;
  onClose: () => void;
  recommendation: RecommendationResult | null;
}

const FACTOR_META = [
  { key: "riskFit" as const, name: "Risk Profile Fit", icon: ShieldCheck, color: "bg-violet-500", desc: "Realised volatility vs. your risk appetite" },
  { key: "horizonFit" as const, name: "Investment Horizon", icon: Calendar, color: "bg-blue-500", desc: "Volatility vs. your stated timeline" },
  { key: "goalAlignment" as const, name: "Goal Alignment", icon: TrendingUp, color: "bg-pink-500", desc: "Growth trend or stability vs. your goals" },
  { key: "diversification" as const, name: "Diversification", icon: Layers, color: "bg-cyan-500", desc: "Reduces sector concentration" },
];

export function WhyThisSheet({ isOpen, onClose, recommendation }: WhyThisSheetProps) {
  if (!recommendation) return null;
  const { instrument, matchScore, reasons, factorBreakdown, confidence } = recommendation;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black z-50"
          />

          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 26, stiffness: 220 }}
            className="fixed bottom-0 left-0 right-0 z-50 max-h-[88vh] bg-white dark:bg-slate-900 rounded-t-3xl border-t border-slate-200/60 dark:border-slate-700/40 shadow-2xl overflow-y-auto no-scrollbar flex flex-col md:max-w-md md:left-auto md:right-4 md:bottom-4 md:rounded-2xl md:border"
          >
            <div className="w-10 h-1 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto mt-3 mb-1 md:hidden" />

            <div className="flex justify-between items-center px-6 pt-3 pb-4 border-b border-slate-200/60 dark:border-slate-700/40">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white font-display">
                  Match Score Breakdown
                </h3>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1">
              <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200/60 dark:border-slate-700/40">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full grad-primary flex items-center justify-center text-white font-bold text-sm">
                    {instrument.ticker.substring(0, 2)}
                  </div>
                  <div>
                    <h4 className="font-extrabold text-slate-900 dark:text-white leading-none">{instrument.name}</h4>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block mt-1">
                      {instrument.ticker} · {instrument.category}
                    </span>
                  </div>
                </div>
                <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
                  <svg className="w-full h-full -rotate-90">
                    <circle cx="28" cy="28" r="24" className="stroke-slate-100 dark:stroke-slate-700 fill-none" strokeWidth="4" />
                    <circle
                      cx="28" cy="28" r="24"
                      stroke="#7C3AED" fill="none" strokeWidth="4" strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 24}`}
                      strokeDashoffset={`${2 * Math.PI * 24 * (1 - matchScore / 100)}`}
                    />
                  </svg>
                  <span className="absolute text-sm font-extrabold text-violet-600 dark:text-violet-400 font-mono">
                    {matchScore}%
                  </span>
                </div>
              </div>

              <div
                className={`px-3 py-2 rounded-xl text-[10px] font-bold flex items-center gap-2 ${
                  confidence === "High"
                    ? "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300"
                    : confidence === "Medium"
                    ? "bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                }`}
              >
                {confidence} confidence — based on {instrument.history.length} days of price history
              </div>

              <div className="space-y-2.5">
                <h5 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Why this ranks here</h5>
                <ul className="space-y-2">
                  {reasons.map(reason => (
                    <li key={reason} className="flex gap-2.5 items-start text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
                      <span className="text-violet-600 dark:text-violet-400 shrink-0">✓</span>
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-4">
                <h5 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Scoring Factors</h5>
                <div className="space-y-4">
                  {FACTOR_META.map(factor => {
                    const Icon = factor.icon;
                    const score = factorBreakdown[factor.key];
                    const max = FACTOR_MAX[factor.key];
                    const pct = (score / max) * 100;
                    return (
                      <div key={factor.key} className="space-y-1.5">
                        <div className="flex justify-between items-center text-xs font-semibold">
                          <div className="flex items-center gap-2">
                            <Icon className="w-4 h-4 text-slate-400 shrink-0" />
                            <span className="text-slate-800 dark:text-white">{factor.name}</span>
                          </div>
                          <span className="font-bold font-mono text-slate-500">{score} / {max}</span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div className={`h-full ${factor.color} rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-[9px] text-slate-400 font-medium block">{factor.desc}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="p-3 bg-amber-50 dark:bg-amber-900/10 rounded-xl border border-amber-200/50 dark:border-amber-700/30 flex gap-2.5 items-start">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-[10px] text-amber-700 dark:text-amber-400 font-medium leading-relaxed">
                  This ranks suitability against your stated profile using realised volatility and price
                  trend. It is not a forecast, and past performance does not indicate future results.
                </p>
              </div>
            </div>

            <div className="p-5 border-t border-slate-200/60 dark:border-slate-700/40 bg-slate-50/80 dark:bg-slate-900/50">
              <button
                onClick={onClose}
                className="w-full py-2.5 rounded-full border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Close Details
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
