"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Sparkles, AlertTriangle, ShieldCheck, Calendar, Layers, TrendingUp } from "lucide-react";
import { RecommendationResult } from "../../lib/recommendations/recommendationEngine";

interface WhyThisSheetProps {
  isOpen: boolean;
  onClose: () => void;
  recommendation: RecommendationResult | null;
}

const factorColors = ["bg-violet-500", "bg-blue-500", "bg-pink-500", "bg-cyan-500", "bg-amber-500"];

export function WhyThisSheet({ isOpen, onClose, recommendation }: WhyThisSheetProps) {
  if (!recommendation) return null;
  const { instrument, matchScore, reasons, factorBreakdown } = recommendation;

  const factors = [
    { name: "Risk Profile Fit",      score: factorBreakdown.riskFit,       max: 30, icon: ShieldCheck, color: factorColors[0], desc: "Matches your risk appetite" },
    { name: "Investment Horizon",    score: factorBreakdown.horizonFit,    max: 20, icon: Calendar,     color: factorColors[1], desc: "Volatility matches your timeline" },
    { name: "Goal Alignment",        score: factorBreakdown.goalAlignment, max: 25, icon: TrendingUp,   color: factorColors[2], desc: "Fits wealth growth or income goals" },
    { name: "Diversification",       score: factorBreakdown.diversification,max:10, icon: Layers,       color: factorColors[3], desc: "Reduces sector concentration" },
    { name: "Market Signals",        score: factorBreakdown.marketSignals, max: 15, icon: TrendingUp,   color: factorColors[4], desc: "Momentum & valuation margins" },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black z-50"
          />

          {/* Sheet */}
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 26, stiffness: 220 }}
            className="fixed bottom-0 left-0 right-0 z-50 max-h-[88vh] bg-white dark:bg-slate-900 rounded-t-3xl border-t border-slate-200/60 dark:border-slate-700/40 shadow-2xl overflow-y-auto no-scrollbar flex flex-col md:max-w-md md:left-auto md:right-4 md:bottom-4 md:rounded-2xl md:border"
          >
            {/* Drag handle */}
            <div className="w-10 h-1 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto mt-3 mb-1 md:hidden" />

            {/* Header */}
            <div className="flex justify-between items-center px-6 pt-3 pb-4 border-b border-slate-200/60 dark:border-slate-700/40">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white font-display">Match Score Breakdown</h3>
              </div>
              <button onClick={onClose} className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1">
              {/* Instrument snapshot */}
              <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200/60 dark:border-slate-700/40">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full grad-primary flex items-center justify-center text-white font-bold text-sm">
                    {instrument.ticker.substring(0, 2)}
                  </div>
                  <div>
                    <h4 className="font-extrabold text-slate-900 dark:text-white leading-none">{instrument.name}</h4>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block mt-1">
                      {instrument.ticker} · {instrument.category.replace("_", " ")}
                    </span>
                  </div>
                </div>
                {/* Score ring */}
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
                  <span className="absolute text-sm font-extrabold text-violet-600 dark:text-violet-400 font-mono">{matchScore}%</span>
                </div>
              </div>

              {/* Bullet points */}
              <div className="space-y-2.5">
                <h5 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Key Investment Thesis</h5>
                <ul className="space-y-2">
                  {reasons.map((r, i) => (
                    <li key={i} className="flex gap-2.5 items-start text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
                      <span className="text-violet-600 dark:text-violet-400 shrink-0">✓</span>
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Factor bars */}
              <div className="space-y-4">
                <h5 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Scoring Factors Breakdown</h5>
                <div className="space-y-4">
                  {factors.map((f) => {
                    const FactorIcon = f.icon;
                    const pct = (f.score / f.max) * 100;
                    return (
                      <div key={f.name} className="space-y-1.5">
                        <div className="flex justify-between items-center text-xs font-semibold">
                          <div className="flex items-center gap-2">
                            <FactorIcon className="w-4 h-4 text-slate-400 shrink-0" />
                            <span className="text-slate-800 dark:text-white">{f.name}</span>
                          </div>
                          <span className="font-bold font-mono text-slate-500">{f.score} / {f.max}</span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div className={`h-full ${f.color} rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-[9px] text-slate-400 font-medium block">{f.desc}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Disclaimer */}
              <div className="p-3 bg-amber-50 dark:bg-amber-900/10 rounded-xl border border-amber-200/50 dark:border-amber-700/30 flex gap-2.5 items-start">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-[10px] text-amber-700 dark:text-amber-400 font-medium leading-relaxed">
                  Recommendations are generated by mathematical models. Past performance is not indicative of future outcomes. Re-evaluate your profile regularly.
                </p>
              </div>
            </div>

            {/* Footer */}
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
