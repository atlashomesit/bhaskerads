"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, ArrowLeft } from "lucide-react";
import { BRAND_NAME, SEBI_REGISTRATION_NO } from "../../lib/config";

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col relative">
      <div className="mesh-bg" />
      <header className="relative z-10 flex justify-between items-center px-6 py-5 max-w-3xl w-full mx-auto">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl grad-primary flex items-center justify-center text-white shadow-lg shadow-violet-500/30">
            <Sparkles className="w-5 h-5" />
          </div>
          <span className="text-xl font-black font-display text-grad-primary">{BRAND_NAME}</span>
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-violet-600 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Home
        </Link>
      </header>
      <main className="relative z-10 flex-1 max-w-3xl w-full mx-auto px-6 py-10">
        <div className="glass p-6 md:p-10 space-y-6">
          <h1 className="text-2xl md:text-3xl font-extrabold font-display text-slate-900 dark:text-white">
            Terms of Service
          </h1>
          <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
            <p>
              By using {BRAND_NAME}, you agree that this product is a <strong className="text-slate-800 dark:text-slate-100">high-fidelity educational simulator</strong>.
              It is not a registered trading platform and does not execute real orders.
            </p>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white font-display">Simulation only</h2>
            <p>
              Prices, match scores, P&amp;L figures, and cash balances are mock data. Simulated buys and sells only
              adjust local demo state. No contractual obligation to buy or sell securities arises from using this app.
            </p>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white font-display">No investment advice</h2>
            <p>
              Content shown here is for learning and UX demonstration. It does not constitute investment advice,
              research recommendations under SEBI regulations, or an offer of securities.
            </p>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white font-display">Acceptable use</h2>
            <p>
              Do not represent {BRAND_NAME} outputs as live market quotes or as advice from a SEBI-registered intermediary
              unless and until a production deployment with appropriate registrations is launched.
            </p>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white font-display">Liability</h2>
            <p>
              To the fullest extent permitted by law, the authors of this prototype disclaim liability for decisions
              made based on simulated information in this demo.
            </p>
          </div>
          <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold pt-4 border-t border-slate-200/60 dark:border-slate-700/40">
            Educational simulator · {SEBI_REGISTRATION_NO ? `SEBI Reg No: ${SEBI_REGISTRATION_NO}` : "Not SEBI registered"}
          </p>
        </div>
      </main>
    </div>
  );
}
