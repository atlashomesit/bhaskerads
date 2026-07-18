"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, ShieldCheck, PieChart, ArrowRight } from "lucide-react";
import { BRAND_NAME } from "../lib/config";
import { LiveMarketTicker } from "../components/ui/LiveMarketTicker";

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col text-slate-900 dark:text-white overflow-x-hidden">
      <div className="mesh-bg" />

      {/* ── Header ── */}
      <header className="relative z-10 flex justify-between items-center px-6 py-5 max-w-7xl w-full mx-auto">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl grad-primary flex items-center justify-center text-white shadow-lg shadow-violet-500/30">
            <Sparkles className="w-5 h-5" />
          </div>
          <span className="text-xl font-black font-display text-grad-primary">
            {BRAND_NAME}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="px-4 py-2 rounded-full text-sm font-bold text-violet-700 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-900/20 transition-all"
          >
            Login
          </Link>
          <Link
            href="/login"
            className="px-5 py-2 rounded-full border border-violet-600/30 bg-white/60 dark:bg-slate-900/60 backdrop-blur text-sm font-bold text-violet-700 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-900/20 transition-all"
          >
            Sign up
          </Link>
        </div>
      </header>

      {/* ── Live Top-20 NSE Ticker ── */}
      <LiveMarketTicker />

      {/* ── Hero Section ── */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-6 py-16 md:py-28 flex flex-col items-center justify-center text-center">

        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-violet-400/30 bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300 text-xs font-bold mb-8 select-none">
          <Sparkles className="w-3.5 h-3.5" />
          <span>AI-Powered Personal Investment Recommendations</span>
        </div>

        {/* Heading */}
        <h1 className="text-4xl md:text-7xl font-extrabold font-display leading-[1.1] tracking-tight max-w-4xl text-slate-900 dark:text-white">
          Invest{" "}
          <span className="text-grad-primary">brighter.</span>
        </h1>
        <p className="text-base md:text-xl text-slate-500 dark:text-slate-400 font-medium mt-6 max-w-2xl leading-relaxed">
          Cut through market noise. Get a customized, explainable, and fully transparent portfolio recommendation built for your specific financial goals.
        </p>

        {/* CTA Buttons */}
        <div className="mt-10 flex flex-col sm:flex-row gap-4 items-center justify-center select-none">
          <Link href="/login">
            <button className="group inline-flex items-center gap-2 px-8 py-4 rounded-full grad-primary text-white font-bold text-base shadow-xl shadow-violet-500/25 hover:opacity-90 active:scale-95 transition-all">
              Get Started Free
              <ArrowRight className="w-4.5 h-4.5 group-hover:translate-x-1 transition-transform" />
            </button>
          </Link>
          <a href="#features">
            <button className="inline-flex items-center gap-2 px-8 py-4 rounded-full border-2 border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-900/60 backdrop-blur text-slate-700 dark:text-slate-200 font-bold text-base hover:border-violet-400 transition-all">
              Explore Features
            </button>
          </a>
        </div>

        {/* Dashboard Preview Mockup */}
        <div className="mt-20 w-full max-w-4xl select-none">
          <div className="glass p-4 border-2 border-violet-400/15 relative overflow-hidden shadow-2xl shadow-violet-500/10">
            <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-violet-400/10 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-cyan-400/10 blur-3xl pointer-events-none" />
            <div className="bg-white/90 dark:bg-slate-950/90 rounded-2xl overflow-hidden border border-slate-200/60 dark:border-slate-700/40">
              <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-red-300" />
                  <div className="w-3 h-3 rounded-full bg-yellow-300" />
                  <div className="w-3 h-3 rounded-full bg-green-300" />
                </div>
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{BRAND_NAME} Dashboard</div>
                <div className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800" />
              </div>
              <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
                <div className="md:col-span-2 space-y-4">
                  <div className="h-9 bg-slate-100 dark:bg-slate-800 rounded-xl w-2/5" />
                  <div className="h-40 bg-gradient-to-tr from-violet-50 to-blue-50 dark:from-slate-900 dark:to-slate-800 border border-slate-200/60 dark:border-slate-700/40 rounded-2xl flex items-center justify-center">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Interactive Portfolio Chart</span>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="h-6 bg-slate-100 dark:bg-slate-800 rounded-lg w-2/3" />
                  <div className="p-4 bg-violet-50 dark:bg-violet-900/20 rounded-2xl border border-violet-200/40 dark:border-violet-700/30 space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-violet-700 dark:text-violet-400">TOP PICK</span>
                      <span className="text-[10px] font-bold bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300 px-2 py-0.5 rounded-full">94% Match</span>
                    </div>
                    <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded-full w-full" />
                    <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded-full w-4/5" />
                    <div className="h-8 grad-primary rounded-full" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ── Features Section ── */}
      <section id="features" className="relative z-10 py-24 bg-white/50 dark:bg-slate-900/30 border-t border-slate-200/60 dark:border-slate-700/40 select-none">
        <div className="max-w-6xl w-full mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl md:text-5xl font-extrabold font-display text-slate-900 dark:text-white">
              Why {BRAND_NAME}?
            </h2>
            <p className="text-sm md:text-base text-slate-500 dark:text-slate-400 font-medium mt-4">
              Everything you need to discover, simulate, and research retail investments on a single vibrant interface.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                icon: <Sparkles className="w-6 h-6" />,
                color: "text-violet-600 dark:text-violet-400",
                bg: "bg-violet-50 dark:bg-violet-900/20",
                title: "Explainable AI Matching",
                desc: "No black-box recommendations. Every suggestion details exactly how it aligns with your goals, timeline, and risk appetite.",
              },
              {
                icon: <PieChart className="w-6 h-6" />,
                color: "text-blue-600 dark:text-blue-400",
                bg: "bg-blue-50 dark:bg-blue-900/20",
                title: "Interactive Allocations",
                desc: "Monitor asset classes with beautiful Recharts visualizations. Track sector concentration and rebalance weightings instantly.",
              },
              {
                icon: <ShieldCheck className="w-6 h-6" />,
                color: "text-cyan-600 dark:text-cyan-400",
                bg: "bg-cyan-50 dark:bg-cyan-900/20",
                title: "Simulated Order Flow",
                desc: "Experience full order flow simulation. Buy and sell holdings with a test cash balance and track mock gains without risk.",
              },
            ].map((f, i) => (
              <div key={i} className="glass p-6 card-hover flex flex-col gap-4">
                <div className={`w-12 h-12 rounded-2xl ${f.bg} ${f.color} flex items-center justify-center`}>{f.icon}</div>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white font-display">{f.title}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section className="relative z-10 py-20 select-none">
        <div className="max-w-6xl w-full mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-extrabold font-display text-slate-900 dark:text-white">What Investors Are Saying</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[
              {
                quote: `"${BRAND_NAME} has completely changed how I think about my mutual fund allocations. Seeing the transparent factor breakdown made me realize I was heavily over-concentrated in tech!"`,
                name: "Amit Mishra", role: "Balanced Retail Investor", initials: "AM", grad: "grad-sunrise",
              },
              {
                quote: `"The interface is so vibrant and responsive. The real-time ticking simulator makes it feel like a real trading desk, but the education aspect is what really shines."`,
                name: "Kavita Verma", role: "Aggressive Wealth Accumulator", initials: "KV", grad: "grad-aqua",
              },
            ].map((t, i) => (
              <div key={i} className="glass p-6">
                <p className="text-sm text-slate-600 dark:text-slate-300 italic leading-relaxed">{t.quote}</p>
                <div className="mt-5 flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-full ${t.grad} flex items-center justify-center text-white font-bold text-xs`}>{t.initials}</div>
                  <div>
                    <span className="text-xs font-bold text-slate-900 dark:text-white block">{t.name}</span>
                    <span className="text-[10px] text-slate-500 block mt-0.5 uppercase tracking-wider">{t.role}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="relative z-10 mt-auto bg-white/80 dark:bg-slate-950/80 backdrop-blur border-t border-slate-200/60 dark:border-slate-700/40 py-12 px-6">
        <div className="max-w-6xl w-full mx-auto space-y-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg grad-primary flex items-center justify-center text-white">
                <Sparkles className="w-4 h-4" />
              </div>
              <span className="text-sm font-extrabold text-slate-900 dark:text-white tracking-wide font-display">{BRAND_NAME}</span>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400 font-bold">
              <Link href="/login" className="hover:text-violet-600 transition-colors">Get Started</Link>
              <Link href="/privacy" className="hover:text-violet-600 transition-colors">Privacy Policy</Link>
              <Link href="/terms" className="hover:text-violet-600 transition-colors">Terms of Service</Link>
              <Link href="/sebi-guidelines" className="hover:text-violet-600 transition-colors">SEBI Guidelines</Link>
            </div>
          </div>
          <hr className="border-slate-200/60 dark:border-slate-700/40" />
          <div className="text-[10px] text-slate-400 leading-relaxed space-y-3 font-medium">
            <p>
              <span className="font-extrabold text-slate-600 dark:text-slate-300 uppercase tracking-wider block mb-1">Regulatory Disclosure & Disclaimer:</span>
              {BRAND_NAME} is a conceptual demonstration and high-fidelity prototype. All financial calculations, price indexes, returns, match scores, sector allocations, and trade transactions are completely simulated for educational purposes only. No real money or actual trade orders are executed.
            </p>
            <p>
              This simulator does not constitute financial advice or an endorsement to buy or sell securities. Recommending specific financial assets in India requires SEBI registration. Past performance is not indicative of future returns. Equity investments are subject to market risks.
            </p>
            <div className="flex justify-between items-center flex-wrap gap-4 text-[9px] uppercase tracking-wider font-extrabold text-slate-400">
              <span>Prototype SEBI Reg No: MOCK-RA-0123456789</span>
              <span>© {new Date().getFullYear()} {BRAND_NAME}. All rights reserved.</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
