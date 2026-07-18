"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useApp } from "../../../context/AppContext";
import { GlassCard } from "../../../components/ui/GlassCard";
import { DeltaChip } from "../../../components/ui/DeltaChip";
import { GradientButton } from "../../../components/ui/GradientButton";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { AlertTriangle } from "lucide-react";

function statusStyle(score: number) {
  if (score >= 80) return { text: "Consider Adding", cls: "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20" };
  if (score >= 50) return { text: "Hold",            cls: "text-amber-600  dark:text-amber-400  bg-amber-50  dark:bg-amber-900/20"  };
  return               { text: "Review",             cls: "text-red-500    dark:text-red-400    bg-red-50    dark:bg-red-900/20"    };
}

export default function PortfolioPage() {
  const { holdings, instruments, recommendations } = useApp();

  const portfolioMetrics = useMemo(() => {
    const list = holdings.map(h => {
      const inst  = instruments.find(i => i.id === h.instrumentId);
      const rec   = recommendations.find(r => r.instrument.id === h.instrumentId);
      const price = inst ? inst.price : h.currentPrice;
      const val   = h.quantity * price;
      const inv   = h.quantity * h.avgBuyPrice;
      const pl    = val - inv;
      const dayContribution = inst ? val * (inst.dayChangePercent / 100) : 0;
      const score  = rec ? rec.matchScore : 50;
      const status = statusStyle(score);
      return {
        ...h,
        instrument: inst ?? { name: h.instrumentId, ticker: h.instrumentId, category: "stock" as const, price },
        value: val,
        invested: inv,
        profitLoss: pl,
        dayContribution,
        profitLossPercent: inv > 0 ? (pl / inv) * 100 : 0,
        ...status,
      };
    });
    const currentVal = list.reduce((s, row) => s + row.value, 0);
    const investedVal = list.reduce((s, row) => s + row.invested, 0);
    const dayPl = list.reduce((s, row) => s + row.dayContribution, 0);
    const totalPl = currentVal - investedVal;
    return {
      holdingsList: list, currentVal, investedVal, totalPl,
      totalPlPercent: investedVal > 0 ? (totalPl / investedVal) * 100 : 0,
      dayPl, dayPlPercent: currentVal > 0 ? (dayPl / currentVal) * 100 : 0,
    };
  }, [holdings, instruments, recommendations]);

  const chartData = useMemo(() => {
    const list = portfolioMetrics.holdingsList;
    if (list.length === 0) {
      return Array.from({ length: 15 }, (_, idx) => ({
        name: `D${idx + 1}`,
        value: 0,
      }));
    }

    const series = list.map(row => {
      const hist = ("history90D" in row.instrument && Array.isArray((row.instrument as { history90D?: number[] }).history90D))
        ? (row.instrument as { history90D: number[] }).history90D
        : [row.value / Math.max(row.quantity, 1)];
      return { quantity: row.quantity, hist };
    });

    const len = Math.min(90, ...series.map(s => s.hist.length), 30);
    const today = new Date();
    const points: { name: string; value: number }[] = [];
    for (let i = 0; i < len; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - (len - 1 - i));
      let total = 0;
      for (const s of series) {
        const price = s.hist[s.hist.length - len + i] ?? s.hist[s.hist.length - 1] ?? 0;
        total += price * s.quantity;
      }
      points.push({
        name: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
        value: Number(total.toFixed(2)),
      });
    }
    // Ensure last point matches live portfolio value
    if (points.length > 0) {
      points[points.length - 1] = {
        ...points[points.length - 1],
        value: Number(portfolioMetrics.currentVal.toFixed(2)),
      };
    }
    return points;
  }, [portfolioMetrics]);

  const summaryCards: {
    label: string;
    value: string;
    sub?: string;
    delta: number | null;
    valueColor?: string;
  }[] = [
    {
      label: "Total Value",
      value: `₹${portfolioMetrics.currentVal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
      sub: `Invested: ₹${portfolioMetrics.investedVal.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`,
      delta: null,
    },
    {
      label: "Total Returns",
      value: `${portfolioMetrics.totalPl >= 0 ? "+" : ""}₹${portfolioMetrics.totalPl.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
      valueColor: portfolioMetrics.totalPl >= 0 ? "text-emerald-500" : "text-red-500",
      delta: portfolioMetrics.totalPlPercent,
    },
    {
      label: "Today's P&L",
      value: `${portfolioMetrics.dayPl >= 0 ? "+" : ""}₹${portfolioMetrics.dayPl.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
      valueColor: portfolioMetrics.dayPl >= 0 ? "text-emerald-500" : "text-red-500",
      delta: portfolioMetrics.dayPlPercent,
    },
  ];

  return (
    <div className="space-y-6 select-none">
      <div>
        <h1 className="text-xl md:text-2xl font-black font-display text-slate-900 dark:text-white leading-none">My Portfolio</h1>
        <span className="text-[10px] md:text-xs font-bold text-slate-400 mt-1.5 block uppercase tracking-wider">
          Track holdings, unrealized returns, and rebalancing signals
        </span>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {summaryCards.map((c, i) => (
          <GlassCard key={i}>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{c.label}</span>
            <h3 className={`text-xl font-extrabold font-display font-mono mt-1 leading-none ${c.valueColor || "text-slate-900 dark:text-white"}`}>
              {c.value}
            </h3>
            {c.delta !== null && c.delta !== undefined ? (
              <div className="mt-2"><DeltaChip value={c.delta} className="!py-0.5" /></div>
            ) : (
              <span className="text-[9px] text-slate-400 font-bold block mt-2">{c.sub}</span>
            )}
          </GlassCard>
        ))}
      </div>

      {/* Performance Chart */}
      <GlassCard>
        <h2 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-4">Portfolio Value Growth (15 Days)</h2>
        <div className="w-full h-52">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 5, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="portGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#7C3AED" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#7C3AED" stopOpacity={0.0}  />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.12)" />
              <XAxis dataKey="name" stroke="#94A3B8" fontSize={9} tickLine={false} axisLine={false} dy={5} />
              <YAxis domain={["dataMin - 1000", "dataMax + 1000"]} stroke="#94A3B8" fontSize={9} tickLine={false} axisLine={false} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
              <Tooltip
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <div className="bg-white/95 dark:bg-slate-900/95 border border-slate-200/60 dark:border-slate-700/40 shadow-lg px-3 py-2 rounded-xl backdrop-blur-md">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{payload[0].payload.name}</p>
                      <p className="text-xs font-bold text-slate-900 dark:text-white font-mono mt-0.5">
                        ₹{Number(payload[0].value).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                  ) : null
                }
              />
              <Area type="monotone" dataKey="value" stroke="#7C3AED" strokeWidth={2} fillOpacity={1} fill="url(#portGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      {/* Holdings List */}
      <div className="space-y-3">
        <h2 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider px-1">Current Holdings</h2>

        {portfolioMetrics.holdingsList.length === 0 ? (
          <GlassCard className="py-12 flex flex-col items-center justify-center text-center">
            <span className="text-sm font-semibold text-slate-400">No holdings currently</span>
            <span className="text-xs text-slate-400/80 mt-1">Explore Discover or Recommendations to simulate buys!</span>
            <Link href="/discover" className="mt-4">
              <GradientButton variant="primary" size="sm">Explore Markets</GradientButton>
            </Link>
          </GlassCard>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200/60 dark:border-slate-700/40 bg-white/40 dark:bg-slate-900/10 backdrop-blur-md">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/60 dark:border-slate-700/40 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider bg-slate-50/80 dark:bg-slate-900/30">
                    {["Instrument","Qty","Avg Price","Market Price","Current Value","Unrealized P&L","Rec Status","Actions"].map(h => (
                      <th key={h} className={`p-4 ${h === "Instrument" ? "" : "text-right"} ${h === "Rec Status" ? "!text-center" : ""}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/40 dark:divide-slate-700/30 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {portfolioMetrics.holdingsList.map(item => (
                    <tr key={item.instrumentId} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/20 transition-colors">
                      <td className="p-4 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg grad-primary flex items-center justify-center text-white font-bold text-[10px] shrink-0">
                          {item.instrument.ticker.substring(0, 2)}
                        </div>
                        <div>
                          <Link href={`/instrument/${item.instrumentId}`} className="font-extrabold text-slate-900 dark:text-white hover:underline block leading-none">
                            {item.instrument.name}
                          </Link>
                          <span className="text-[9px] text-slate-400 block mt-1 uppercase tracking-wide">{item.instrument.ticker}</span>
                        </div>
                      </td>
                      <td className="p-4 text-right font-mono">{item.quantity}</td>
                      <td className="p-4 text-right font-mono">₹{item.avgBuyPrice.toFixed(2)}</td>
                      <td className="p-4 text-right font-mono">₹{item.instrument.price.toFixed(2)}</td>
                      <td className="p-4 text-right font-mono text-slate-900 dark:text-white">₹{item.value.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                      <td className="p-4 text-right">
                        <span className={`font-mono block ${item.profitLoss >= 0 ? "text-emerald-500" : "text-red-500"}`}>
                          {item.profitLoss >= 0 ? "+" : ""}₹{item.profitLoss.toFixed(2)}
                        </span>
                        <span className="font-mono text-[9px] text-slate-400 block mt-0.5">({item.profitLossPercent.toFixed(2)}%)</span>
                      </td>
                      <td className="p-4 text-center">
                        <span className={`inline-block text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full ${item.cls}`}>{item.text}</span>
                      </td>
                      <td className="p-4 text-right">
                        <Link href={`/instrument/${item.instrumentId}`}>
                          <GradientButton variant="outline" size="sm" className="!px-3 !py-1 !text-[10px]">Trade</GradientButton>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-3">
              {portfolioMetrics.holdingsList.map(item => (
                <GlassCard key={item.instrumentId} className="!p-4 space-y-4">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg grad-primary flex items-center justify-center text-white font-bold text-[10px]">
                        {item.instrument.ticker.substring(0, 2)}
                      </div>
                      <div>
                        <Link href={`/instrument/${item.instrumentId}`} className="font-extrabold text-slate-900 dark:text-white block leading-none">{item.instrument.name}</Link>
                        <span className="text-[9px] text-slate-400 block mt-1 uppercase tracking-wide">{item.instrument.ticker}</span>
                      </div>
                    </div>
                    <span className={`inline-block text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full ${item.cls}`}>{item.text}</span>
                  </div>

                  <hr className="border-slate-200/60 dark:border-slate-700/40" />

                  <div className="grid grid-cols-3 gap-3 text-[10px] font-semibold text-slate-400">
                    {[["Qty", item.quantity], ["Avg Price", `₹${item.avgBuyPrice.toFixed(0)}`], ["Market Price", `₹${item.instrument.price.toFixed(0)}`]].map(([l, v]) => (
                      <div key={String(l)}>
                        <span>{l}</span>
                        <span className="block font-mono text-xs font-bold text-slate-900 dark:text-white mt-1">{v}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-between items-end bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-200/50 dark:border-slate-700/30">
                    <div>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Current Value</span>
                      <span className="block font-mono text-xs font-extrabold text-slate-900 dark:text-white mt-0.5">₹{item.value.toLocaleString("en-IN", { minimumFractionDigits: 0 })}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Unrealized P&L</span>
                      <span className={`font-mono text-xs font-extrabold block mt-0.5 ${item.profitLoss >= 0 ? "text-emerald-500" : "text-red-500"}`}>
                        {item.profitLoss >= 0 ? "+" : ""}₹{Math.round(item.profitLoss).toLocaleString("en-IN")} ({item.profitLossPercent.toFixed(1)}%)
                      </span>
                    </div>
                  </div>

                  <Link href={`/instrument/${item.instrumentId}`} className="block">
                    <GradientButton variant="outline" size="sm" className="w-full">Simulate Trade</GradientButton>
                  </Link>
                </GlassCard>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Disclaimer */}
      <div className="p-4 bg-white/50 dark:bg-slate-900/30 rounded-2xl border border-slate-200/60 dark:border-slate-700/40 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
        <p className="text-[10px] text-slate-400 leading-relaxed">
          <span className="font-extrabold text-slate-600 dark:text-slate-300 uppercase tracking-wider block mb-0.5">Educational Simulator Notice</span>
          Calculations are simulated. No actual trade order executions or cash movements are made. Prototype SEBI Reg No: MOCK-RA-0123456789.
        </p>
      </div>
    </div>
  );
}
