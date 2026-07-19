"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, ArrowLeft, ShieldCheck } from "lucide-react";
import { BRAND_NAME, SEBI_REGISTRATION_NO } from "../../lib/config";

export default function SebiGuidelinesPage() {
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
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-50 dark:bg-violet-900/20 text-violet-600 dark:text-violet-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold font-display text-slate-900 dark:text-white">
              SEBI Guidelines (Demo)
            </h1>
          </div>
          <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
            <p>
              Indian securities markets are regulated by the Securities and Exchange Board of India (SEBI).
              {BRAND_NAME} is <strong className="text-slate-800 dark:text-slate-100">not registered with SEBI</strong> as
              an Investment Adviser or Research Analyst. Every match score and suitability rating in this app is a
              simulation for educational purposes, not a registered recommendation.
            </p>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white font-display">Key investor reminders</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>Equity and related investments are subject to market risks. Read all related documents carefully.</li>
              <li>Only deal with SEBI-registered intermediaries for real advice, research, or brokerage services.</li>
              <li>Past performance of any simulated instrument is not indicative of future returns.</li>
              <li>Verify registration status on the official SEBI website before acting on real-world recommendations.</li>
            </ul>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white font-display">Official resources</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <a
                  href="https://www.sebi.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-violet-600 dark:text-violet-400 font-bold hover:underline"
                >
                  SEBI official website
                </a>
              </li>
              <li>
                <a
                  href="https://scores.sebi.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-violet-600 dark:text-violet-400 font-bold hover:underline"
                >
                  SEBI SCORES (complaint redressal)
                </a>
              </li>
              <li>
                <a
                  href="https://investor.sebi.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-violet-600 dark:text-violet-400 font-bold hover:underline"
                >
                  SEBI Investor education
                </a>
              </li>
            </ul>
            <p>
              This page is educational context for the simulator. It does not replace legal or regulatory counsel.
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
