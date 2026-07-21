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
import { formatCurrency, formatScore, formatIstDate, formatIstTime, EMPTY } from "../../../../lib/format";

export default function InstrumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { instruments, user, holdings, watchlist, toggleWatchlist, simulateBuy, simulateSell } = useApp();

  const [tradeType, setTradeType] = useState<"buy" | "sell">("buy");
  const [quantity, setQuantity] = useState(10);

  const instrument = useMemo(() => instruments.find(i => i.id === id), [instruments, id]);
  const rec = useMemo(
    () => (instrument ? evaluateRecommendation(instrument, user, holdings, instruments) : null),
    [instrument, user, holdings, instruments]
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
          className="mt-4 px-6 py-3 rounded-full grad-primary text-white font-semibold cursor-pointer"
        >
          Back to Markets
        </button>
      </div>
    );
  }

  const isWl = watchlist.includes(instrument.id);
  const hasPrice = instrument.price !== undefined;
  const canTrade = hasPrice && !instrument.isStale;
  const totalCost = hasPrice ? quantity * instrument.price! : undefined;

  const handleTradeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quantity <= 0) return;
    const fn = tradeType === "buy" ? simulateBuy : simulateSell;
    if (fn(instrument.id, quantity)) setQuantity(10);
  };

  const statRow = (label: string, value: string) => (
    <div key={label} className="space-y-1">
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</span>
      <span className="text-sm font-bold text-slate-900 dark:text-white font-mono block">{value}</span>
    </div>
  );

  return (
    <div className="space-y-6">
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl grad-primary flex items-center justify-center text-white font-black text-lg shadow-lg shadow-violet-500/15 shrink-0">
              {instrument.ticker.substring(0, 2)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl md:text-2xl font-black font-display text-slate-900 dark:text-white leading-none">
                  {instrument.name}
                </h1>
                <span className="text-[9px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded uppercase">
                  {instrument.category}
                </span>
              </div>
              <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  {instrument.ticker} · {instrument.sector}
                </span>
                <DeltaChip value={instrument.dayChangePercent} className="!text-[10px]" />
                {instrument.lastTradeAt !== undefined && (
                  <span className="text-[10px] font-semibold text-slate-400">
                    Last traded {formatIstDate(instrument.lastTradeAt)},{" "}
                    {formatIstTime(instrument.lastTradeAt).slice(0, 5)} IST
                  </span>
                )}
              </div>
            </div>
          </div>

          {instrument.isStale && (
            <div className="p-4 bg-amber-50 dark:bg-amber-900/10 rounded-2xl border border-amber-200/60 dark:border-amber-700/30 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <p className="text-[11px] text-amber-700 dark:text-amber-400 leading-relaxed">
                <span className="font-extrabold uppercase tracking-wide block mb-0.5">
                  Not currently trading
                </span>
                The price below is this instrument&apos;s last recorded trade
                {instrument.lastTradeAt !== undefined
                  ? ` on ${formatIstDate(instrument.lastTradeAt)}`
                  : ""}
                , not a current market quote. Trading is disabled.
              </p>
            </div>
          )}

          <GlassCard>
            <PriceChart
              history={instrument.history}
              intraday={instrument.intraday}
              currentPrice={instrument.price}
              prevClose={instrument.prevPrice}
              ticker={instrument.ticker}
            />
          </GlassCard>

          {rec.scored ? (
            <GlassCard className="border border-violet-400/20 bg-violet-50/30 dark:bg-violet-900/10">
              <div className="flex items-center justify-between mb-4 gap-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-violet-600 dark:text-violet-400 shrink-0" />
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white font-display">
                    Suitability Analysis
                  </h3>
                </div>
                <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-700/40 px-3 py-1 rounded-full shadow-sm shrink-0">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Fit:</span>
                  <span className="text-xs font-extrabold text-violet-700 dark:text-violet-300 font-mono">
                    {rec.matchScore}%
                  </span>
                </div>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 font-semibold mb-4 leading-relaxed">
                Based on your <span className="text-violet-700 dark:text-violet-300 capitalize font-bold">{user.riskAppetite}</span>{" "}
                risk appetite and{" "}
                <span className="text-violet-700 dark:text-violet-300 capitalize font-bold">{user.horizon}</span> horizon:
              </p>
              <ul className="space-y-2.5">
                {rec.reasons.map(reason => (
                  <li key={reason} className="flex gap-2 items-start text-xs font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                    <span className="text-violet-600 dark:text-violet-400 shrink-0 mt-0.5">✓</span>
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </GlassCard>
          ) : (
            <GlassCard className="text-center py-6">
              <p className="text-xs font-semibold text-slate-400">
                Not enough price history yet to assess suitability for this instrument.
              </p>
            </GlassCard>
          )}

          <GlassCard>
            <h2 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-5">
              Key Stats · Live NSE data
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
              {statRow(
                "52W High",
                instrument.fiftyTwoWeekHigh !== undefined ? formatCurrency(instrument.fiftyTwoWeekHigh) : EMPTY
              )}
              {statRow(
                "52W Low",
                instrument.fiftyTwoWeekLow !== undefined ? formatCurrency(instrument.fiftyTwoWeekLow) : EMPTY
              )}
              {statRow(
                "Day Range",
                instrument.dayLow !== undefined && instrument.dayHigh !== undefined
                  ? `${formatCurrency(instrument.dayLow)} – ${formatCurrency(instrument.dayHigh)}`
                  : EMPTY
              )}
              {statRow("Prev Close", instrument.prevPrice !== undefined ? formatCurrency(instrument.prevPrice) : EMPTY)}
              {statRow(
                "Day Change",
                instrument.dayChangePercent !== undefined
                  ? `${instrument.dayChangePercent >= 0 ? "+" : ""}${instrument.dayChangePercent.toFixed(2)}%`
                  : EMPTY
              )}
              {statRow("Volatility", formatScore(instrument.volatilityScore))}
              {statRow("Risk Level", instrument.riskRating ? `${instrument.riskRating} Risk` : EMPTY)}
              {statRow("Momentum", formatScore(instrument.momentumScore))}
            </div>
            <p className="mt-4 text-[10px] text-slate-400 leading-relaxed">
              Prices, ranges, volatility and momentum are derived from live NSE data via Yahoo Finance.
              Fundamentals like P/E or dividend yield are not shown because no unauthenticated, free
              source for them exists — displaying invented numbers would be worse than omitting them.
              Cash balance and orders remain a simulation.
            </p>
          </GlassCard>
        </div>

        <div className="space-y-5 select-none">
          <GlassCard>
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

            <div className="flex justify-between items-center text-xs mb-5 px-2 py-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200/50 dark:border-slate-700/30">
              <span className="text-slate-400 font-bold">Currently Holding:</span>
              <span className="font-extrabold text-slate-900 dark:text-white font-mono">{sharesHeld} units</span>
            </div>

            <form onSubmit={handleTradeSubmit} className="space-y-5">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Order Quantity
                </label>
                <div className="flex items-center justify-between border border-slate-200/60 dark:border-slate-700/40 rounded-xl p-2 bg-slate-50 dark:bg-slate-800/40">
                  <button
                    type="button"
                    onClick={() => setQuantity(q => Math.max(1, q - 1))}
                    className="p-2 rounded-lg border border-slate-200/60 dark:border-slate-700/40 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer transition-colors"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    value={quantity}
                    onChange={e => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="flex-1 text-center font-bold font-mono text-sm focus:outline-none text-slate-900 dark:text-white bg-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => setQuantity(q => q + 1)}
                    className="p-2 rounded-lg border border-slate-200/60 dark:border-slate-700/40 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-2 border-t border-slate-200/60 dark:border-slate-700/40 pt-4">
                <div className="flex justify-between text-xs font-bold text-slate-400">
                  <span>Price per Unit</span>
                  <span className="font-mono text-slate-700 dark:text-slate-200">
                    {hasPrice ? formatCurrency(instrument.price) : EMPTY}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-black text-slate-900 dark:text-white border-t border-slate-200/40 dark:border-slate-700/30 pt-3">
                  <span>Estimated {tradeType === "buy" ? "Cost" : "Proceeds"}</span>
                  <span className="font-mono text-violet-700 dark:text-violet-300">
                    {totalCost !== undefined ? formatCurrency(totalCost) : EMPTY}
                  </span>
                </div>
              </div>

              <div className="p-3 bg-amber-50 dark:bg-amber-900/10 rounded-xl border border-amber-200/50 dark:border-amber-700/30 flex gap-2.5 items-start">
                <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-[10px] text-amber-700 dark:text-amber-400 font-medium leading-relaxed">
                  <span className="font-extrabold uppercase tracking-wide block mb-0.5">Simulated Trading Only</span>
                  No money or securities move. Orders fill at the current live price.
                </p>
              </div>

              <GradientButton
                type="submit"
                variant={tradeType === "buy" ? "primary" : "ghost"}
                className={`w-full ${tradeType === "sell" ? "!border border-red-400/40 !text-red-500 hover:!bg-red-50 dark:hover:!bg-red-900/10" : ""}`}
                size="md"
                disabled={!canTrade}
              >
                {!hasPrice
                  ? "Waiting for a live price…"
                  : instrument.isStale
                  ? "Not currently trading"
                  : `Place Simulated ${tradeType === "buy" ? "Buy" : "Sell"} Order`}
              </GradientButton>
            </form>
          </GlassCard>

          <GlassCard className="!p-4 flex items-center justify-between text-xs">
            <span className="text-slate-400 font-bold flex items-center gap-1.5">
              <ArrowUpDown className="w-4 h-4" />
              Available Cash:
            </span>
            <span className="font-extrabold font-mono text-slate-900 dark:text-white">
              {formatCurrency(user.cashBalance, { decimals: 0 })}
            </span>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
