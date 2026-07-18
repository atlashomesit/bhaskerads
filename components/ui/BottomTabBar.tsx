"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, Sparkles, Briefcase, User } from "lucide-react";
import { cn } from "../../lib/theme/utils";

const tabs = [
  { name: "Home",     path: "/dashboard",       icon: Home },
  { name: "Discover", path: "/discover",        icon: Compass },
  { name: "Curated",  path: "/recommendations", icon: Sparkles, highlight: true },
  { name: "Portfolio",path: "/portfolio",       icon: Briefcase },
  { name: "Profile",  path: "/profile",        icon: User },
];

export default function BottomTabBar() {
  const pathname = usePathname();

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/90 dark:bg-slate-950/90 backdrop-blur-xl border-t border-slate-200/60 dark:border-slate-700/40 px-2">
      <div className="flex justify-around items-center h-16">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = pathname.startsWith(tab.path);

          if (tab.highlight) {
            return (
              <Link
                key={tab.path}
                href={tab.path}
                className="relative -top-4 flex flex-col items-center select-none"
              >
                <div className={cn(
                  "w-13 h-13 rounded-full flex items-center justify-center shadow-xl transition-all duration-200 active:scale-90",
                  isActive
                    ? "grad-primary text-white shadow-violet-500/30"
                    : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-violet-600 dark:text-violet-400 shadow-slate-200/50 dark:shadow-slate-900/50"
                )}>
                  <Icon className="w-6 h-6" />
                </div>
                <span className={cn(
                  "text-[9px] font-bold mt-1 tracking-wide uppercase",
                  isActive ? "text-violet-600 dark:text-violet-400" : "text-slate-400"
                )}>
                  {tab.name}
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={tab.path}
              href={tab.path}
              className="flex flex-col items-center justify-center w-12 h-full text-center select-none"
            >
              <Icon className={cn(
                "w-5 h-5 transition-colors duration-200",
                isActive ? "text-violet-600 dark:text-violet-400" : "text-slate-400"
              )} />
              <span className={cn(
                "text-[9px] font-bold mt-1.5 tracking-wide uppercase",
                isActive ? "text-violet-600 dark:text-violet-400" : "text-slate-400"
              )}>
                {tab.name}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
