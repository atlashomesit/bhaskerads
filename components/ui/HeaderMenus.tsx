"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, ChevronDown, LogOut, User, Settings } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { signOut } from "next-auth/react";
import { formatRelativeTime } from "../../lib/format";

export function NotificationMenu() {
  const { notifications, unreadCount, markNotificationsRead, markNotificationRead } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", onClick);
    return () => window.removeEventListener("mousedown", onClick);
  }, [open]);

  const handleOpen = () => {
    setOpen(v => !v);
    if (!open && unreadCount > 0) markNotificationsRead();
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={handleOpen}
        aria-label="Notifications"
        aria-expanded={open}
        className="p-2 rounded-full border border-slate-200/60 dark:border-slate-700/40 text-slate-400 hover:text-slate-700 dark:hover:text-white bg-white/40 dark:bg-slate-900/40 cursor-pointer relative"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-red-500" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200/60 dark:border-slate-700/40 bg-white dark:bg-slate-900 shadow-xl shadow-slate-900/10 overflow-hidden z-50">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-900 dark:text-white">Notifications</span>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {unreadCount > 0 ? `${unreadCount} new` : "All caught up"}
            </span>
          </div>
          <div className="max-h-72 overflow-y-auto no-scrollbar">
            {notifications.length === 0 ? (
              <p className="p-4 text-xs text-slate-400 text-center">No notifications yet.</p>
            ) : (
              notifications.map(n => (
                <Link
                  key={n.id}
                  href={n.href || "/dashboard"}
                  onClick={() => {
                    markNotificationRead(n.id);
                    setOpen(false);
                  }}
                  className={`block px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors border-b border-slate-100/80 dark:border-slate-800/80 last:border-0 ${
                    !n.read ? "bg-violet-50/40 dark:bg-violet-900/10" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">{n.title}</span>
                    <span className="text-[9px] font-semibold text-slate-400 shrink-0">
                      {formatRelativeTime(n.createdAt)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{n.body}</p>
                </Link>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function AccountMenu() {
  const { user, logout } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", onClick);
    return () => window.removeEventListener("mousedown", onClick);
  }, [open]);

  const handleLogout = async () => {
    setOpen(false);
    logout();
    await signOut({ callbackUrl: "/" });
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-expanded={open}
        aria-label="Account menu"
        className="flex items-center gap-2.5 hover:opacity-90 transition-opacity cursor-pointer"
      >
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.image} alt="" className="w-8 h-8 rounded-full shadow-md shadow-violet-500/20 object-cover" />
        ) : (
          <div className="w-8 h-8 rounded-full grad-primary flex items-center justify-center text-white font-bold text-xs shadow-md shadow-violet-500/20">
            {user.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
          </div>
        )}
        <div className="text-left hidden lg:block">
          <span className="text-xs font-bold text-slate-800 dark:text-white block leading-none">{user.name}</span>
          <span className="text-[9px] font-semibold text-slate-400 block mt-0.5 uppercase tracking-wider">
            {user.authProvider === "google" ? "Google" : "Investor"}
          </span>
        </div>
        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200/60 dark:border-slate-700/40 bg-white dark:bg-slate-900 shadow-xl shadow-slate-900/10 overflow-hidden z-50">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{user.name}</p>
            <p className="text-[10px] text-slate-400 mt-0.5 truncate">
              {user.email || `${user.riskAppetite} · ${user.authProvider === "google" ? "Google" : "demo"}`}
            </p>
          </div>
          <div className="py-1.5">
            <Link
              href="/profile"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60"
            >
              <User className="w-3.5 h-3.5 text-slate-400" />
              Investor Profile
            </Link>
            <Link
              href="/profile"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60"
            >
              <Settings className="w-3.5 h-3.5 text-slate-400" />
              Preferences
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
