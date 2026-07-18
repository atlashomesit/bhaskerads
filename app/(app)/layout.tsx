"use client";

import React, { useState } from "react";
import Sidebar from "../../components/ui/Sidebar";
import BottomTabBar from "../../components/ui/BottomTabBar";
import { AuthGate } from "../../components/ui/AuthGate";
import { NotificationMenu, AccountMenu } from "../../components/ui/HeaderMenus";
import { useApp } from "../../context/AppContext";
import { Wallet, Search, Moon, Sun, Menu, X } from "lucide-react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { BRAND_NAME } from "../../lib/config";
import { Home, Compass, Sparkles, Briefcase, User } from "lucide-react";
import { cn } from "../../lib/theme/utils";

const mobileNav = [
  { name: "Dashboard", path: "/dashboard", icon: Home },
  { name: "Discover", path: "/discover", icon: Compass },
  { name: "Curated", path: "/recommendations", icon: Sparkles },
  { name: "Portfolio", path: "/portfolio", icon: Briefcase },
  { name: "Profile", path: "/profile", icon: User },
];

export default function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { user, updateUserProfile, theme, toggleTheme } = useApp();
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/discover?search=${encodeURIComponent(searchQuery)}`);
    }
  };

  return (
    <AuthGate>
      <div className="min-h-screen flex flex-col md:flex-row">
        <div className="mesh-bg" />

        <Sidebar />

        {/* Mobile slide-over menu */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <button
              type="button"
              aria-label="Close menu"
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="absolute left-0 top-0 bottom-0 w-72 bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 p-5 flex flex-col shadow-2xl">
              <div className="flex items-center justify-between mb-8">
                <span className="text-lg font-black font-display text-grad-primary">{BRAND_NAME}</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="flex-1 space-y-1">
                {mobileNav.map(item => {
                  const Icon = item.icon;
                  const active = pathname.startsWith(item.path);
                  return (
                    <Link
                      key={item.path}
                      href={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold",
                        active
                          ? "bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300"
                          : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      )}
                    >
                      <Icon className="w-4 h-4" />
                      {item.name}
                    </Link>
                  );
                })}
              </nav>
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-slate-500 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                  {theme === "light" ? "Dark Mode" : "Light Mode"}
                </button>
              </div>
            </aside>
          </div>
        )}

        <div className="flex-1 flex flex-col min-h-screen md:max-h-screen overflow-y-auto no-scrollbar pb-20 md:pb-0 relative z-10">
          {/* Desktop Top Header */}
          <header className="hidden md:flex items-center justify-between px-8 py-4 border-b border-slate-200/60 dark:border-slate-700/40 bg-white/50 dark:bg-slate-900/50 backdrop-blur-xl sticky top-0 z-20">
            <form onSubmit={handleSearchSubmit} className="relative w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search stocks, mutual funds, ETFs..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full bg-slate-100/80 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/40 rounded-full pl-10 pr-4 py-2 text-xs font-semibold focus:outline-none focus:border-violet-500 focus:bg-white dark:focus:bg-slate-800 transition-all text-slate-800 dark:text-white placeholder:text-slate-400"
              />
            </form>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 bg-slate-100/80 dark:bg-slate-800/60 px-3 py-2 rounded-full border border-slate-200/60 dark:border-slate-700/40">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Risk:</span>
                <select
                  value={user.riskAppetite}
                  onChange={e =>
                    updateUserProfile(
                      { riskAppetite: e.target.value as "conservative" | "balanced" | "aggressive" },
                      { swapPortfolio: true }
                    )
                  }
                  className="select-brand bg-transparent border-none text-xs font-bold text-slate-800 dark:text-white focus:outline-none cursor-pointer"
                >
                  <option value="conservative">Conservative</option>
                  <option value="balanced">Balanced</option>
                  <option value="aggressive">Aggressive</option>
                </select>
              </div>

              <NotificationMenu />

              <button
                type="button"
                onClick={toggleTheme}
                className="p-2 rounded-full border border-slate-200/60 dark:border-slate-700/40 text-slate-400 hover:text-slate-700 dark:hover:text-white bg-white/40 dark:bg-slate-900/40 cursor-pointer transition-colors"
              >
                {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </button>

              <AccountMenu />
            </div>
          </header>

          {/* Mobile Header */}
          <header className="md:hidden flex items-center justify-between px-5 py-4 border-b border-slate-200/60 dark:border-slate-700/40 bg-white/80 dark:bg-slate-950/80 backdrop-blur-xl sticky top-0 z-20">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                className="p-2 -ml-2 rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <span className="text-[10px] font-semibold text-slate-400 block leading-none">{BRAND_NAME}</span>
                <span className="text-xs font-extrabold text-slate-900 dark:text-white block mt-0.5">{user.name}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 bg-violet-50 dark:bg-violet-900/20 border border-violet-200/50 dark:border-violet-700/30 px-3 py-1.5 rounded-full">
                <Wallet className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                <span className="text-[11px] font-extrabold font-mono text-violet-700 dark:text-violet-300 leading-none">
                  ₹{Math.round(user.cashBalance).toLocaleString("en-IN")}
                </span>
              </div>
              <NotificationMenu />
              <AccountMenu />
            </div>
          </header>

          <main className="flex-1 p-5 md:p-8 max-w-7xl w-full mx-auto">{children}</main>
        </div>

        <BottomTabBar />
      </div>
    </AuthGate>
  );
}
