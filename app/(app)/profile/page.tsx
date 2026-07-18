"use client";

import React, { useState } from "react";
import { useApp } from "../../../context/AppContext";
import { GlassCard } from "../../../components/ui/GlassCard";
import { GradientButton } from "../../../components/ui/GradientButton";
import { Moon, Sun, Bell, User, Scale, SlidersHorizontal, LogOut } from "lucide-react";
import { BRAND_NAME } from "../../../lib/config";
import Link from "next/link";
import { signOut } from "next-auth/react";

const activeStyle = "border-violet-500 bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300 font-bold";
const idleStyle   = "border-slate-200/60 dark:border-slate-700/40 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/40 font-semibold";

function ProfileEditor({
  user,
  onSave,
}: {
  user: ReturnType<typeof useApp>["user"];
  onSave: (data: {
    name: string;
    riskAppetite: typeof user.riskAppetite;
    horizon: typeof user.horizon;
    goals: typeof user.goals;
  }) => void;
}) {
  const [name, setName] = useState(user.name);
  const [riskAppetite, setRiskAppetite] = useState(user.riskAppetite);
  const [horizon, setHorizon] = useState(user.horizon);
  const [goals, setGoals] = useState(user.goals);

  const toggleGoal = (g: typeof goals[number]) =>
    setGoals(prev => prev.includes(g) ? prev.filter(x => x !== g) : [...prev, g]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ name, riskAppetite, horizon, goals });
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="space-y-1.5">
        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Display Name</label>
        <input
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/40 rounded-xl px-4 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500 transition-all text-slate-900 dark:text-white"
        />
      </div>

      <div className="space-y-2">
        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Risk Appetite</label>
        <div className="grid grid-cols-3 gap-2">
          {(["conservative", "balanced", "aggressive"] as const).map(r => (
            <button
              key={r}
              type="button"
              onClick={() => setRiskAppetite(r)}
              className={`p-3 rounded-xl border text-center text-xs capitalize transition-all cursor-pointer ${
                riskAppetite === r ? activeStyle : idleStyle
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Investment Horizon</label>
        <div className="grid grid-cols-3 gap-2">
          {([
            { id: "short" as const, label: "Short", desc: "< 2Y" },
            { id: "medium" as const, label: "Medium", desc: "2–5Y" },
            { id: "long" as const, label: "Long", desc: "> 5Y" },
          ]).map(opt => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setHorizon(opt.id)}
              className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                horizon === opt.id ? activeStyle : idleStyle
              }`}
            >
              <span className="text-xs block">{opt.label}</span>
              <span className="text-[9px] opacity-70 block mt-0.5">{opt.desc}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Goals</label>
        <div className="grid grid-cols-2 gap-2">
          {([
            { id: "wealth" as const, label: "Wealth Growth" },
            { id: "income" as const, label: "Regular Income" },
            { id: "tax" as const, label: "Tax Saving" },
            { id: "diversification" as const, label: "Diversification" },
          ]).map(g => (
            <button
              key={g.id}
              type="button"
              onClick={() => toggleGoal(g.id)}
              className={`p-3 rounded-xl border text-center text-xs transition-all cursor-pointer ${
                goals.includes(g.id) ? activeStyle : idleStyle
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      <GradientButton type="submit" variant="primary" size="md" className="w-full">
        Save Profile
      </GradientButton>
    </form>
  );
}

export default function ProfilePage() {
  const { user, updateUserProfile, theme, toggleTheme, logout } = useApp();
  const [notifsEnabled, setNotifsEnabled] = useState(true);

  const handleSave = (data: {
    name: string;
    riskAppetite: typeof user.riskAppetite;
    horizon: typeof user.horizon;
    goals: typeof user.goals;
  }) => {
    updateUserProfile(data, { swapPortfolio: data.riskAppetite !== user.riskAppetite });
  };

  const handleLogout = async () => {
    logout();
    await signOut({ callbackUrl: "/" });
  };

  const formKey = `${user.name}|${user.riskAppetite}|${user.horizon}|${user.goals.join(",")}`;

  return (
    <div className="space-y-6 select-none">
      <div>
        <h1 className="text-xl md:text-2xl font-black font-display text-slate-900 dark:text-white leading-none">Investor Profile</h1>
        <span className="text-[10px] md:text-xs font-bold text-slate-400 mt-1.5 block uppercase tracking-wider">
          Edit risk parameters, theme preferences, and review regulatory disclosures
        </span>
      </div>

      {/* User avatar header card */}
      <GlassCard className="flex items-center gap-5">
        <div className="w-16 h-16 rounded-2xl grad-primary flex items-center justify-center text-white font-black text-2xl shadow-xl shadow-violet-500/20 shrink-0">
          {user.name.split(" ").map(n => n[0]).join("")}
        </div>
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white font-display">{user.name}</h2>
          <p className="text-xs text-slate-400 font-semibold capitalize mt-0.5">
            {user.riskAppetite} Investor · {user.horizon}-term horizon
          </p>
          <p className="text-[10px] text-violet-600 dark:text-violet-400 font-bold mt-1 uppercase tracking-wider">
            {user.goals.join(" · ")}
          </p>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Settings Form */}
        <div className="lg:col-span-2 space-y-6">
          <GlassCard>
            <h2 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-5 flex items-center gap-2">
              <User className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              Account & Risk Settings
            </h2>

            <ProfileEditor key={formKey} user={user} onSave={handleSave} />
          </GlassCard>
        </div>

        {/* Right column */}
        <div className="space-y-6">

          {/* Preferences */}
          <GlassCard>
            <h2 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              App Preferences
            </h2>
            <div className="space-y-4">
              {/* Theme toggle */}
              <div className="flex justify-between items-center text-xs font-semibold">
                <div className="flex items-center gap-2.5">
                  {theme === "light" ? <Sun className="w-4 h-4 text-slate-400" /> : <Moon className="w-4 h-4 text-slate-400" />}
                  <span className="text-slate-800 dark:text-white">Dark Theme</span>
                </div>
                <button
                  onClick={toggleTheme}
                  className="px-4 py-1.5 border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full text-[10px] font-extrabold uppercase tracking-wide cursor-pointer transition-colors text-slate-700 dark:text-white"
                >
                  {theme === "light" ? "Light" : "Dark"}
                </button>
              </div>
              <hr className="border-slate-200/60 dark:border-slate-700/40" />
              {/* Notifications */}
              <div className="flex justify-between items-center text-xs font-semibold">
                <div className="flex items-center gap-2.5">
                  <Bell className="w-4 h-4 text-slate-400" />
                  <span className="text-slate-800 dark:text-white">Market Alerts</span>
                </div>
                <button
                  onClick={() => setNotifsEnabled(v => !v)}
                  className={`px-4 py-1.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide cursor-pointer transition-all ${
                    notifsEnabled
                      ? "bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300 border border-violet-300/40 dark:border-violet-700/30"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700"
                  }`}
                >
                  {notifsEnabled ? "ON" : "OFF"}
                </button>
              </div>
            </div>
          </GlassCard>

          {/* SEBI Compliance */}
          <GlassCard>
            <h2 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Scale className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              SEBI Compliance Info
            </h2>
            <div className="text-[10px] text-slate-400 leading-relaxed space-y-3 font-medium">
              <p>
                <span className="font-extrabold text-slate-600 dark:text-slate-300 uppercase tracking-wider block mb-0.5">Demo Scope:</span>
                {BRAND_NAME} is a retail-investing visual mockup. Match scores are driven by fixed algorithmic weight factors. No real advisory is provided.
              </p>
              <p>
                Operating investment recommendation platforms in India requires compliance with SEBI (Investment Advisers) Regulations, 2013 or SEBI (Research Analysts) Regulations, 2014.
              </p>
              <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/40 text-[9px] uppercase tracking-wider font-extrabold">
                <span className="text-violet-600 dark:text-violet-400">SEBI Reg: MOCK-RA-0123456789</span>
              </div>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link href="/privacy" className="text-[10px] font-bold text-violet-600 dark:text-violet-400 hover:underline normal-case tracking-normal">Privacy</Link>
                <Link href="/terms" className="text-[10px] font-bold text-violet-600 dark:text-violet-400 hover:underline normal-case tracking-normal">Terms</Link>
                <Link href="/sebi-guidelines" className="text-[10px] font-bold text-violet-600 dark:text-violet-400 hover:underline normal-case tracking-normal">SEBI Guidelines</Link>
              </div>
            </div>
          </GlassCard>

          <GradientButton variant="outline" size="md" className="w-full !text-red-600 dark:!text-red-400 !border-red-200 dark:!border-red-900/40" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Sign out of demo
          </GradientButton>
        </div>
      </div>
    </div>
  );
}
