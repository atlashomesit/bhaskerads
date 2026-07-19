"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, Sparkles, Briefcase, User, Sun, Moon, Wallet } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { cn } from "../../lib/theme/utils";
import { BRAND_NAME } from "../../lib/config";

const menuItems = [
  { name: "Dashboard",        path: "/dashboard",       icon: Home },
  { name: "Discover",         path: "/discover",        icon: Compass },
  { name: "Recommendations",  path: "/recommendations", icon: Sparkles, highlight: true },
  { name: "Portfolio",        path: "/portfolio",       icon: Briefcase },
  { name: "My Profile",       path: "/profile",         icon: User },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, theme, toggleTheme } = useApp();

  return (
    <aside className="hidden md:flex flex-col w-64 h-screen sticky top-0 bg-white/50 dark:bg-slate-900/50 backdrop-blur-xl border-r border-slate-200/60 dark:border-slate-700/40 px-5 py-7 select-none z-30 shrink-0">

      {/* Brand */}
      <div className="flex items-center gap-3 mb-9 px-2">
        <div className="w-9 h-9 rounded-xl grad-primary flex items-center justify-center text-white shadow-lg shadow-violet-500/25">
          <Sparkles className="w-5 h-5" />
        </div>
        <span className="text-xl font-black font-display text-grad-primary">
          {BRAND_NAME}
        </span>
      </div>

      {/* Wallet Balance */}
      <div className="mb-7 p-4 rounded-2xl bg-white/70 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/40 backdrop-blur flex items-center gap-3">
        <div className="w-9 h-9 rounded-full bg-violet-50 dark:bg-violet-900/20 flex items-center justify-center text-violet-600 dark:text-violet-400">
          <Wallet className="w-4 h-4" />
        </div>
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Simulated Cash</span>
          <span className="text-sm font-extrabold text-slate-900 dark:text-white font-mono leading-none mt-0.5 block">
            ₹{user.cashBalance.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
          </span>
        </div>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname.startsWith(item.path);

          return (
            <Link
              key={item.path}
              href={item.path}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200",
                isActive
                  ? item.highlight
                    ? "grad-primary text-white shadow-md shadow-violet-500/20"
                    : "bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/50"
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.name}</span>
              {item.highlight && !isActive && (
                <span className="ml-auto text-[9px] font-extrabold text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-900/20 px-1.5 py-0.5 rounded-full uppercase tracking-wide">
                  New
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Theme Toggle */}
      <div className="pt-4 border-t border-slate-200/60 dark:border-slate-700/40">
        <button
          onClick={toggleTheme}
          className="flex items-center justify-between w-full px-4 py-3 rounded-xl text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
        >
          <div className="flex items-center gap-3">
            {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            <span>{theme === "light" ? "Dark Mode" : "Light Mode"}</span>
          </div>
          <div
            className={cn(
              "w-9 h-5 rounded-full relative transition-colors duration-200 p-0.5 flex items-center",
              theme === "dark" ? "bg-violet-600" : "bg-slate-200 dark:bg-slate-700"
            )}
          >
            <div className={cn(
              "w-4 h-4 rounded-full bg-white shadow transition-transform duration-200",
              theme === "dark" ? "translate-x-4" : "translate-x-0"
            )} />
          </div>
        </button>
      </div>
    </aside>
  );
}
