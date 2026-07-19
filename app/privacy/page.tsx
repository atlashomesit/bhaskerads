"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, ArrowLeft } from "lucide-react";
import { BRAND_NAME, SEBI_REGISTRATION_NO } from "../../lib/config";

function LegalShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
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
          <h1 className="text-2xl md:text-3xl font-extrabold font-display text-slate-900 dark:text-white">{title}</h1>
          <div className="prose-legal space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
            {children}
          </div>
          <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold pt-4 border-t border-slate-200/60 dark:border-slate-700/40">
            Educational simulator · {SEBI_REGISTRATION_NO ? `SEBI Reg No: ${SEBI_REGISTRATION_NO}` : "Not SEBI registered"}
          </p>
        </div>
      </main>
    </div>
  );
}

export default function PrivacyPage() {
  return (
    <LegalShell title="Privacy Policy">
      <p>
        {BRAND_NAME} is an educational simulation prototype. We do not operate a live brokerage or process real money.
        This policy describes how the demo handles information in your browser.
      </p>
      <h2 className="text-base font-extrabold text-slate-900 dark:text-white font-display !mt-6">What we store locally</h2>
      <p>
        Profile settings, theme preference, simulated holdings, watchlist, and demo notifications are saved in your
        browser&apos;s <strong className="text-slate-800 dark:text-slate-100">localStorage</strong> only. No account
        credentials or KYC documents are collected.
      </p>
      <h2 className="text-base font-extrabold text-slate-900 dark:text-white font-display !mt-6">What we do not collect</h2>
      <ul className="list-disc pl-5 space-y-1.5">
        <li>Bank account numbers, UPI IDs, or payment card details</li>
        <li>Government ID / PAN / Aadhaar for this demo</li>
        <li>Server-side analytics of your portfolio (this build is client-only)</li>
      </ul>
      <h2 className="text-base font-extrabold text-slate-900 dark:text-white font-display !mt-6">Your control</h2>
      <p>
        Use <strong className="text-slate-800 dark:text-slate-100">Sign out</strong> in the account menu to clear the
        demo session, or clear site data in your browser to remove all locally stored preferences.
      </p>
      <p>
        For a production product, a full privacy notice compliant with applicable Indian data-protection requirements
        would replace this prototype text.
      </p>
    </LegalShell>
  );
}
