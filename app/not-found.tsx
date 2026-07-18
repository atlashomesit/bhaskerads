"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, ArrowLeft, Home } from "lucide-react";
import { BRAND_NAME } from "../lib/config";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 relative overflow-hidden">
      <div className="mesh-bg" />
      <div className="relative z-10 max-w-md w-full text-center space-y-6">
        <div className="inline-flex items-center gap-2 mx-auto">
          <div className="w-10 h-10 rounded-xl grad-primary flex items-center justify-center text-white shadow-lg shadow-violet-500/30">
            <Sparkles className="w-5 h-5" />
          </div>
          <span className="text-xl font-black font-display text-grad-primary">{BRAND_NAME}</span>
        </div>

        <div className="glass p-8 space-y-4">
          <p className="text-6xl font-black font-display text-slate-900 dark:text-white tracking-tight">404</p>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white font-display">Page not found</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
            That route doesn&apos;t exist in this demo. Head back to the dashboard or explore markets.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full grad-primary text-white text-xs font-bold shadow-md shadow-violet-500/20"
            >
              <Home className="w-3.5 h-3.5" />
              Dashboard
            </Link>
            <Link
              href="/discover"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-900/60 text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Discover Markets
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
