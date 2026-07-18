"use client";

import React, { useEffect, useRef, useState } from "react";
import { X, Wallet } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { GradientButton } from "./GradientButton";

const PRESETS = [10_000, 25_000, 50_000, 100_000, 250_000];
const DEFAULT_AMOUNT = "50000";

interface AddFundsModalProps {
  open: boolean;
  onClose: () => void;
}

function AddFundsForm({ onClose }: { onClose: () => void }) {
  const { addFunds, user } = useApp();
  const [amount, setAmount] = useState(DEFAULT_AMOUNT);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const parsed = Number(amount.replace(/,/g, ""));
  const valid = Number.isFinite(parsed) && parsed > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    addFunds(parsed);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-funds-title"
      className="relative z-10 w-full max-w-md glass !rounded-2xl !p-6 shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl grad-primary flex items-center justify-center text-white shadow-md shadow-violet-500/25">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <h2 id="add-funds-title" className="text-base font-extrabold font-display text-slate-900 dark:text-white">
              Add Funds (Simulated)
            </h2>
            <p className="text-[11px] text-slate-400 font-medium mt-0.5">
              Current balance: ₹{user.cashBalance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
            Amount (INR)
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">₹</span>
            <input
              ref={inputRef}
              type="text"
              inputMode="numeric"
              value={amount}
              onChange={e => setAmount(e.target.value.replace(/[^\d]/g, ""))}
              className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/40 rounded-xl pl-8 pr-4 py-3 text-sm font-bold font-mono focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500 text-slate-900 dark:text-white"
              placeholder="50000"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESETS.map(p => (
            <button
              key={p}
              type="button"
              onClick={() => setAmount(String(p))}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                Number(amount) === p
                  ? "border-violet-500 bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300"
                  : "border-slate-200/60 dark:border-slate-700/40 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/40"
              }`}
            >
              ₹{p.toLocaleString("en-IN")}
            </button>
          ))}
        </div>

        <p className="text-[10px] text-slate-400 leading-relaxed">
          This credits demo cash only. No real bank transfer or UPI payment is made.
        </p>

        <div className="flex gap-3 pt-1">
          <GradientButton type="button" variant="outline" size="md" className="flex-1" onClick={onClose}>
            Cancel
          </GradientButton>
          <GradientButton type="submit" variant="primary" size="md" className="flex-1" disabled={!valid}>
            Add Funds
          </GradientButton>
        </div>
      </form>
    </div>
  );
}

export function AddFundsModal({ open, onClose }: AddFundsModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close overlay"
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm cursor-default"
        onClick={onClose}
      />
      <AddFundsForm key="add-funds-form" onClose={onClose} />
    </div>
  );
}
