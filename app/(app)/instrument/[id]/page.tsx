"use client";

import React, { useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { useApp } from "../../../../context/AppContext";
import { evaluateRecommendation } from "../../../../lib/recommendations/recommendationEngine";
import { GlassCard } from "../../../../components/ui/GlassCard";
import { PriceChart } from "../../../../components/ui/PriceChart";
import { DeltaChip } from "../../../../components/ui/DeltaChip";
import { GradientButton } from "../../../../components/ui/GradientButton";
import { Star, ShieldAlert, Sparkles, Plus, Minus, ArrowLeft, ArrowUpDown } from "lucide-react";
import { BRAND_NAME } from "../../../../lib/config";

export default function InstrumentDetailPage() {
  const { id } = useParams();
  const router  = useRouter();
  const { instruments, user, holdings, watchlist, toggleWatchlist, simulateBuy, simulateSell } = useApp();

  const [tradeType, setTradeType] = useState<"buy" | "sell">("buy");
  const [quantity,  setQuantity]  = useState(10);

  const instrument = useMemo(() => instruments.find(i => i.id === id), [instruments, id]);
  const rec = useMemo(
    () => (instrument ? evaluateRecommendation(instrument, user, holdings) : null),
    [instrument, user, holdings]
  );
  const sharesHeld = useMemo(
    () => (instrument ? holdings.find(h => h.instrumentId === instrument.id)?.quantity ?? 0 : 0),
    [holdings, instrument]
  );

  if (!instrument || !rec) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-center">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Instrument Not Found</h2>
        <button
          onClick={() => router.push("/discover")}
          className="mt-4 px-6 py-3 rounded-full grad-primary text-white font-semibold"
        >
          Back to Markets
        </button>
      </div>
    );
  }

  const isWl        = watchlist.includes(instrument.id);
  const totalCost   = quantity * instrument.price;
  const isStock     = instrument.category === "stock";

  const handleTradeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quantity <= 0) return;
    const fn = tradeType === "buy" ? simulateBuy : simulateSell;
    if (fn(instrument.id, quantity, instrument.price)) setQuantity(10);
  };

  const statRow = (label: string, value: string) => (
    <div key={label} className="space-y-1">
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</span>
      <span className="text-sm font-bold text-slate-900 dark:text-white font-mono block">{value}</span>
    </div>
  );

  return (
    <div className="space-y-6">

      {/* Back + Watchlist row */}
      <div className="flex justify-between items-center select-none">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <button
          onClick={() => toggleWatchlist(instrument.id)}
          className={`flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-bold transition-all cursor-pointer ${
            isWl
              ? "border-amber-300/50 bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400"
              : "border-slate-200/60 dark:border-slate-700/40 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-400"
          }`}
        >
          <Star className={`w-4 h-4 ${isWl ? "fill-amber-500 text-amber-500" : ""}`} />
          <span>{isWl ? "Watchlisted" : "Watchlist"}</span>
        </button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left: Chart + Info */}
        <div className="lg:col-span-2 space-y-6">

          {/* Title block */}
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl grad-primary flex items-center justify-center text-white font-black text-lg shadow-lg shadow-violet-500/15">
              {instrument.ticker.substring(0, 2)}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl md:text-2xl font-black font-display text-slate-900 dark:text-white leading-none">{instrument.name}</h1>
                <span className="text-[9px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded uppercase">
                  {instrument.category.replace("_", " ")}
                </span>
              </div>
              <div className="flex items-center gap-3 mt-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{instrument.ticker} · {instrument.sector}</span>
                <DeltaChip value={instrument.dayChangePercent} className="!text-[10px]" />
              </div>
            </div>
          </div>

          {/* Price Chart */}
          <GlassCard>
            <PriceChart
              history90D={instrument.history90D}
              currentPrice={instrument.price}
              prevPrice={instrument.prevPrice}
              ticker={instrument.ticker}
            />
          </GlassCard>

          {/* Match Analysis */}
          <GlassCard className="border border-violet-400/20 bg-violet-50/30 dark:bg-violet-900/10">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white font-display">{BRAND_NAME} Match Analysis</h3>
              </div>
              <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-700/40 px-3 py-1 rounded-full shadow-sm">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Match Score:</span>
                <span className="text-xs font-extrabold text-violet-700 dark:text-violet-300 font-mono">{rec.matchScore}%</span>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 font-semibold mb-4 leading-relaxed">
              Based on your <span className="text-violet-700 dark:text-violet-300 capitalize font-bold">{user.riskAppetite}</span> risk appetite and{" "}
              <span className="text-violet-700 dark:text-violet-300 capitalize font-bold">{user.horizon}</span> horizon:
            </p>
            <ul className="space-y-2.5">
              {rec.reasons.map((reason, i) => (
                <li key={i} className="flex gap-2 items-start text-xs font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                  <span className="text-violet-600 dark:text-violet-400 shrink-0 mt-0.5">✓</span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </GlassCard>

          {/* Key Stats */}
          <GlassCard>
            <h2 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-5">
              Key Stats {instrument.yahooSymbol ? "· Live market" : ""}
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
              {isStock ? (
                <>
                  {statRow("P/E Ratio", instrument.peRatio != null ? String(instrument.peRatio) : "N/A")}
                  {statRow("P/B Ratio", instrument.pbRatio != null ? String(instrument.pbRatio) : "N/A")}
                  {statRow(
                    "Dividend Yield",
                    instrument.dividendYield != null ? `${instrument.dividendYield}%` : "N/A"
                  )}
                </>
              ) : (
                <>
                  {statRow("Expense Ratio", instrument.expenseRatio != null ? `${instrument.expenseRatio}%` : "N/A")}
                  {statRow("AUM", instrument.aum ? `₹${instrument.aum.toLocaleString("en-IN")} Cr` : "N/A")}
                </>
              )}
              {statRow(
                "52W High",
                instrument.fiftyTwoWeekHigh
                  ? `₹${instrument.fiftyTwoWeekHigh.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`
                  : "N/A"
              )}
              {statRow(
                "52W Low",
                instrument.fiftyTwoWeekLow
                  ? `₹${instrument.fiftyTwoWeekLow.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`
                  : "N/A"
              )}
              {statRow("Prev Close", `₹${instrument.prevPrice.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`)}
              {statRow("Day Change", `${instrument.dayChangePercent >= 0 ? "+" : ""}${instrument.dayChangePercent.toFixed(2)}%`)}
              {statRow("Volatility", `${instrument.volatilityScore} / 100`)}
              {statRow("Risk Level", `${instrument.riskRating} Risk`)}
              {statRow("Momentum", `${instrument.momentumScore} / 100`)}
            </div>
            <p className="mt-4 text-[10px] text-slate-400 leading-relaxed">
              Prices, charts, 52-week range, risk and momentum are refreshed from live NSE data via Yahoo Finance.
              Cash balance and buy/sell orders remain a simulation.
            </p>
          </GlassCard>
        </div>

        {/* Right: Trade Panel */}
        <div className="space-y-5 select-none">

          <GlassCard>
            {/* Buy / Sell tabs */}
            <div className="flex bg-slate-100/80 dark:bg-slate-800/60 p-1 rounded-xl border border-slate-200/60 dark:border-slate-700/40 mb-6">
              {(["buy", "sell"] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setTradeType(t)}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer capitalize ${
                    tradeType === t
                      ? t === "buy"
                        ? "bg-white dark:bg-slate-700 text-emerald-600 shadow-sm font-black"
                        : "bg-white dark:bg-slate-700 text-red-500 shadow-sm font-black"
                      : "text-slate-400 hover:text-slate-700 dark:hover:text-white"
                  }`}
                >
                  Simulate {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>

            {/* Shares held info */}
            <div className="flex justify-between items-center text-xs mb-5 px-2 py-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200/50 dark:border-slate-700/30">
              <span className="text-slate-400 font-bold">Currently Holding:</span>
              <span className="font-extrabold text-slate-900 dark:text-white font-mono">{sharesHeld} shares</span>
            </div>

            {/* Order Form */}
            <form onSubmit={handleTradeSubmit} className="space-y-5">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Order Quantity</label>
                <div className="flex items-center justify-between border border-slate-200/60 dark:border-slate-700/40 rounded-xl p-2 bg-slate-50 dark:bg-slate-800/40">
                  <button type="button" onClick={() => setQuantity(q => Math.max(1, q - 1))}
                    className="p-2 rounded-lg border border-slate-200/60 dark:border-slate-700/40 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer transition-colors">
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    value={quantity}
                    onChange={e => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                    className="flex-1 text-center font-bold font-mono text-sm focus:outline-none text-slate-900 dark:text-white bg-transparent"
                  />
                  <button type="button" onClick={() => setQuantity(q => q + 1)}
                    className="p-2 rounded-lg border border-slate-200/60 dark:border-slate-700/40 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer transition-colors">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Cost breakdown */}
              <div className="space-y-2 border-t border-slate-200/60 dark:border-slate-700/40 pt-4">
                <div className="flex justify-between text-xs font-bold text-slate-400">
                  <span>Price per Share</span>
                  <span className="font-mono text-slate-700 dark:text-slate-200">₹{instrument.price.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm font-black text-slate-900 dark:text-white border-t border-slate-200/40 dark:border-slate-700/30 pt-3">
                  <span>Estimated {tradeType === "buy" ? "Cost" : "Proceeds"}</span>
                  <span className="font-mono text-violet-700 dark:text-violet-300">₹{totalCost.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                </div>
              </div>

              {/* Disclaimer */}
              <div className="p-3 bg-amber-50 dark:bg-amber-900/10 rounded-xl border border-amber-200/50 dark:border-amber-700/30 flex gap-2.5 items-start">
                <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-[10px] text-amber-700 dark:text-amber-400 font-medium leading-relaxed">
                  <span className="font-extrabold uppercase tracking-wide block mb-0.5">Simulated Trading Only</span>
                  No money or securities will move. Values update on your portfolio instantly.
                </p>
              </div>

              {/* Submit */}
              <GradientButton
                type="submit"
                variant={tradeType === "buy" ? "primary" : "ghost"}
                className={`w-full ${tradeType === "sell" ? "!border border-red-400/40 !text-red-500 hover:!bg-red-50 dark:hover:!bg-red-900/10" : ""}`}
                size="md"
              >
                Place Simulated {tradeType === "buy" ? "Buy" : "Sell"} Order
              </GradientButton>
            </form>
          </GlassCard>

          {/* Cash balance chip */}
          <GlassCard className="!p-4 flex items-center justify-between text-xs">
            <span className="text-slate-400 font-bold flex items-center gap-1.5">
              <ArrowUpDown className="w-4 h-4" />
              Available Cash:
            </span>
            <span className="font-extrabold font-mono text-slate-900 dark:text-white">
              ₹{Math.round(user.cashBalance).toLocaleString("en-IN")}
            </span>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
