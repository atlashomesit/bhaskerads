"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from "react";
import { Instrument, UserPortfolioHolding, UserProfile, mockInstruments, seedProfiles, seedHoldings } from "../lib/mock/mockData";
import { RecommendationResult, getRecommendationsForUser } from "../lib/recommendations/recommendationEngine";
import type { QuotesApiResponse } from "../lib/market/symbols";
import { clientFetch } from "../lib/clientFetch";
import { MARKET_FULL_REFRESH_MS, MARKET_REFRESH_MS } from "../lib/config";

export interface ToastMessage {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  href?: string;
}

interface AppContextProps {
  user: UserProfile;
  holdings: UserPortfolioHolding[];
  watchlist: string[];
  instruments: Instrument[];
  theme: "light" | "dark";
  toasts: ToastMessage[];
  notifications: AppNotification[];
  unreadCount: number;
  isAuthenticated: boolean;
  isHydrated: boolean;
  profileComplete: boolean;
  marketLive: boolean;
  marketUpdatedAt: string | null;
  recommendations: RecommendationResult[];
  toggleTheme: () => void;
  updateUserProfile: (updates: Partial<UserProfile>, options?: { silent?: boolean; swapPortfolio?: boolean }) => void;
  completeOnboarding: (profile: Partial<UserProfile>) => void;
  loginWithGoogle: (account: { name: string; email?: string; image?: string }) => void;
  toggleWatchlist: (id: string) => void;
  simulateBuy: (id: string, quantity: number, price: number) => boolean;
  simulateSell: (id: string, quantity: number, price: number) => boolean;
  addFunds: (amount: number) => void;
  markNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  logout: () => void;
  refreshMarket: (mode?: "fast" | "full") => Promise<void>;
  addToast: (message: string, type?: "success" | "error" | "info") => void;
  removeToast: (id: string) => void;
}

const STORAGE_KEYS = {
  theme: "ib-theme",
  user: "ib-user",
  holdings: "ib-holdings",
  watchlist: "ib-watchlist",
  auth: "ib-auth",
  profileComplete: "ib-profile-complete",
  notifications: "ib-notifications",
} as const;

const DEFAULT_NOTIFICATIONS: AppNotification[] = [
  {
    id: "n1",
    title: "Portfolio update",
    body: "Your simulated holdings moved +0.8% today. Review movers on the dashboard.",
    time: "2m ago",
    read: false,
    href: "/dashboard",
  },
  {
    id: "n2",
    title: "New recommendation",
    body: "Fresh curated picks are ready based on your risk profile.",
    time: "1h ago",
    read: false,
    href: "/recommendations",
  },
  {
    id: "n3",
    title: "Watchlist alert",
    body: "An instrument on your watchlist saw elevated momentum.",
    time: "Yesterday",
    read: true,
    href: "/discover",
  },
];

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const AppContext = createContext<AppContextProps | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [user, setUser] = useState<UserProfile>(seedProfiles.balanced);
  const [holdings, setHoldings] = useState<UserPortfolioHolding[]>(seedHoldings.balanced);
  const [watchlist, setWatchlist] = useState<string[]>(["reliance", "niftybees", "goldbees"]);
  const [instruments, setInstruments] = useState<Instrument[]>(mockInstruments);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>(DEFAULT_NOTIFICATIONS);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const [profileComplete, setProfileComplete] = useState(false);
  const [marketLive, setMarketLive] = useState(false);
  const [marketUpdatedAt, setMarketUpdatedAt] = useState<string | null>(null);

  const applyThemeClass = useCallback((next: "light" | "dark") => {
    if (typeof window === "undefined") return;
    const root = document.documentElement;
    if (next === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
  }, []);

  // Hydrate from localStorage once on mount (intentional client restore)
  useEffect(() => {
    const savedTheme = (localStorage.getItem(STORAGE_KEYS.theme) as "light" | "dark" | null) ?? "light";
    const savedAuth = localStorage.getItem(STORAGE_KEYS.auth) === "1";
    const savedProfileComplete = localStorage.getItem(STORAGE_KEYS.profileComplete) === "1";
    const savedUser = readJson<UserProfile | null>(STORAGE_KEYS.user, null);
    const savedHoldings = readJson<UserPortfolioHolding[] | null>(STORAGE_KEYS.holdings, null);
    const savedWatchlist = readJson<string[] | null>(STORAGE_KEYS.watchlist, null);
    const savedNotifs = readJson<AppNotification[] | null>(STORAGE_KEYS.notifications, null);

    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate persisted session after mount
    setTheme(savedTheme);
    applyThemeClass(savedTheme);
    setIsAuthenticated(savedAuth);
    setProfileComplete(savedProfileComplete);
    if (savedUser) setUser(savedUser);
    if (savedHoldings) setHoldings(savedHoldings);
    if (savedWatchlist) setWatchlist(savedWatchlist);
    if (savedNotifs) setNotifications(savedNotifs);
    setIsHydrated(true);
  }, [applyThemeClass]);

  // Persist session slices
  useEffect(() => {
    if (!isHydrated) return;
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  }, [theme, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
  }, [user, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    localStorage.setItem(STORAGE_KEYS.holdings, JSON.stringify(holdings));
  }, [holdings, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    localStorage.setItem(STORAGE_KEYS.watchlist, JSON.stringify(watchlist));
  }, [watchlist, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    localStorage.setItem(STORAGE_KEYS.auth, isAuthenticated ? "1" : "0");
  }, [isAuthenticated, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    localStorage.setItem(STORAGE_KEYS.profileComplete, profileComplete ? "1" : "0");
  }, [profileComplete, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    localStorage.setItem(STORAGE_KEYS.notifications, JSON.stringify(notifications));
  }, [notifications, isHydrated]);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const addToast = useCallback((message: string, type: "success" | "error" | "info" = "info") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts(prev => {
      // Deduplicate identical message still visible
      if (prev.some(t => t.message === message)) return prev;
      return [...prev, { id, message, type }];
    });
    setTimeout(() => removeToast(id), 4000);
  }, [removeToast]);

  const toggleTheme = useCallback(() => {
    setTheme(prev => {
      const next = prev === "light" ? "dark" : "light";
      applyThemeClass(next);
      return next;
    });
  }, [applyThemeClass]);

  const updateUserProfile = useCallback((
    updates: Partial<UserProfile>,
    options?: { silent?: boolean; swapPortfolio?: boolean }
  ) => {
    setUser(prev => {
      const next = { ...prev, ...updates };
      const riskChanged = Boolean(updates.riskAppetite && updates.riskAppetite !== prev.riskAppetite);
      const shouldSwap = options?.swapPortfolio ?? riskChanged;

      if (shouldSwap && updates.riskAppetite) {
        const preset = seedProfiles[updates.riskAppetite];
        setHoldings(seedHoldings[updates.riskAppetite]);
        // Keep the investor's display name; only swap demo cash/holdings
        return {
          ...next,
          name: updates.name ?? prev.name,
          cashBalance: preset.cashBalance,
          horizon: updates.horizon ?? preset.horizon,
          goals: updates.goals ?? preset.goals,
        };
      }
      return next;
    });

    if (!options?.silent) {
      if (updates.riskAppetite) {
        addToast(`Risk profile updated to ${updates.riskAppetite}`, "success");
      } else {
        addToast("Profile updated successfully", "success");
      }
    }
  }, [addToast]);

  const completeOnboarding = useCallback((profile: Partial<UserProfile>) => {
    const risk = profile.riskAppetite ?? "balanced";
    const preset = seedProfiles[risk];
    setUser(prev => ({
      name: profile.name?.trim() || prev.name || "Investor",
      email: profile.email ?? prev.email,
      image: profile.image ?? prev.image,
      authProvider: profile.authProvider ?? prev.authProvider ?? "demo",
      riskAppetite: risk,
      horizon: profile.horizon ?? preset.horizon,
      goals: profile.goals ?? preset.goals,
      cashBalance: preset.cashBalance,
    }));
    setHoldings(seedHoldings[risk]);
    setIsAuthenticated(true);
    setProfileComplete(true);
    addToast("Welcome aboard! Your risk profile is ready.", "success");
  }, [addToast]);

  const loginWithGoogle = useCallback((account: { name: string; email?: string; image?: string }) => {
    setUser(prev => ({
      ...prev,
      name: account.name || prev.name,
      email: account.email,
      image: account.image,
      authProvider: "google",
    }));
    setIsAuthenticated(true);
    addToast(`Signed in with Google as ${account.name}`, "success");
  }, [addToast]);

  const toggleWatchlist = useCallback((id: string) => {
    setWatchlist(prev => {
      const exists = prev.includes(id);
      const updated = exists ? prev.filter(item => item !== id) : [...prev, id];
      const instName = instruments.find(i => i.id === id)?.name || id;
      addToast(
        exists ? `Removed ${instName} from Watchlist` : `Added ${instName} to Watchlist`,
        exists ? "info" : "success"
      );
      return updated;
    });
  }, [instruments, addToast]);

  const addFunds = useCallback((amount: number) => {
    if (!Number.isFinite(amount) || amount <= 0) {
      addToast("Enter a valid amount to add", "error");
      return;
    }
    setUser(prev => ({ ...prev, cashBalance: prev.cashBalance + amount }));
    addToast(`Added ₹${amount.toLocaleString("en-IN")} to simulated balance`, "success");
  }, [addToast]);

  const markNotificationsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications(prev => prev.map(n => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    setProfileComplete(false);
    setUser(seedProfiles.balanced);
    setHoldings(seedHoldings.balanced);
    setWatchlist(["reliance", "niftybees", "goldbees"]);
    setNotifications(DEFAULT_NOTIFICATIONS);
    localStorage.removeItem(STORAGE_KEYS.user);
    localStorage.removeItem(STORAGE_KEYS.holdings);
    localStorage.removeItem(STORAGE_KEYS.watchlist);
    localStorage.removeItem(STORAGE_KEYS.notifications);
    localStorage.setItem(STORAGE_KEYS.auth, "0");
    localStorage.setItem(STORAGE_KEYS.profileComplete, "0");
    addToast("Signed out", "info");
  }, [addToast]);

  const simulateBuy = useCallback((id: string, quantity: number, price: number): boolean => {
    const cost = quantity * price;
    if (user.cashBalance < cost) {
      addToast(`Insufficient cash balance! Need ₹${cost.toLocaleString("en-IN")}`, "error");
      return false;
    }

    setUser(prev => ({ ...prev, cashBalance: prev.cashBalance - cost }));
    setHoldings(prev => {
      const existing = prev.find(h => h.instrumentId === id);
      if (existing) {
        const totalQty = existing.quantity + quantity;
        const avgPrice = ((existing.avgBuyPrice * existing.quantity) + (price * quantity)) / totalQty;
        return prev.map(h =>
          h.instrumentId === id
            ? { ...h, quantity: totalQty, avgBuyPrice: Number(avgPrice.toFixed(2)), currentPrice: price }
            : h
        );
      }
      return [...prev, { instrumentId: id, quantity, avgBuyPrice: price, currentPrice: price }];
    });

    const instName = instruments.find(i => i.id === id)?.name || id;
    addToast(`SIMULATED ORDER: Bought ${quantity} shares of ${instName} @ ₹${price}`, "success");
    return true;
  }, [user.cashBalance, instruments, addToast]);

  const simulateSell = useCallback((id: string, quantity: number, price: number): boolean => {
    const existing = holdings.find(h => h.instrumentId === id);
    if (!existing || existing.quantity < quantity) {
      addToast(`Cannot sell! You hold only ${existing?.quantity || 0} shares.`, "error");
      return false;
    }

    const proceeds = quantity * price;
    setUser(prev => ({ ...prev, cashBalance: prev.cashBalance + proceeds }));
    setHoldings(prev => {
      if (existing.quantity === quantity) return prev.filter(h => h.instrumentId !== id);
      return prev.map(h =>
        h.instrumentId === id ? { ...h, quantity: h.quantity - quantity, currentPrice: price } : h
      );
    });

    const instName = instruments.find(i => i.id === id)?.name || id;
    addToast(`SIMULATED ORDER: Sold ${quantity} shares of ${instName} @ ₹${price}`, "success");
    return true;
  }, [holdings, instruments, addToast]);

  // No simulated price ticks — all listed instruments refresh from live NSE data
  const marketFetchInFlight = useRef(false);

  /** Guest browser → /api/market/quotes → Yahoo Finance live NSE data */
  const refreshMarket = useCallback(async (mode: "fast" | "full" = "fast") => {
    if (marketFetchInFlight.current) return;
    marketFetchInFlight.current = true;
    try {
      const res = await clientFetch(`/api/market/quotes?mode=${mode}`, { cache: "no-store" });
      const data = (await res.json()) as QuotesApiResponse;
      if (!data.ok || !data.quotes?.length) {
        setMarketLive(false);
        return;
      }

      const byId = new Map(data.quotes.map(q => [q.id, q]));
      const isFull = data.mode === "full" || mode === "full";

      setInstruments(prev => {
        const next = prev.map(inst => {
          const q = byId.get(inst.id);
          if (!q) return inst;

          // Fast polls update LTP / day change; keep existing 90D history unless full refresh
          let history90D = inst.history90D;
          if (isFull && q.history90D.length > 5) {
            history90D = q.history90D;
          } else if (q.history90D.length > 0) {
            // Patch last point to live price so charts move with the market
            history90D = [...inst.history90D.slice(0, -1), q.price];
            if (history90D.length === 0) history90D = [q.price];
          }

          return {
            ...inst,
            ticker: q.ticker || inst.ticker,
            name: q.name || inst.name,
            price: q.price,
            prevPrice: q.prevPrice,
            dayChangePercent: q.dayChangePercent,
            history90D,
            momentumScore: isFull ? q.momentumScore : inst.momentumScore,
            volatilityScore: isFull ? q.volatilityScore : inst.volatilityScore,
            growthScore: isFull ? q.growthScore : inst.growthScore,
            valuationScore: isFull ? q.valuationScore : inst.valuationScore,
            riskRating: isFull ? q.riskRating : inst.riskRating,
            fiftyTwoWeekHigh: q.fiftyTwoWeekHigh ?? inst.fiftyTwoWeekHigh,
            fiftyTwoWeekLow: q.fiftyTwoWeekLow ?? inst.fiftyTwoWeekLow,
            peRatio: undefined,
            pbRatio: undefined,
            dividendYield: undefined,
            marketCap: 0,
          };
        });
        setHoldings(hPrev => {
          let changed = false;
          const synced = hPrev.map(h => {
            const row = next.find(i => i.id === h.instrumentId);
            if (row && row.price !== h.currentPrice) {
              changed = true;
              return { ...h, currentPrice: row.price };
            }
            return h;
          });
          return changed ? synced : hPrev;
        });
        return next;
      });
      setMarketLive(true);
      setMarketUpdatedAt(data.updatedAt);
    } catch {
      setMarketLive(false);
    } finally {
      marketFetchInFlight.current = false;
    }
  }, []);

  // Live prices every 3s; full history/scores on boot and every 60s
  useEffect(() => {
    const boot = window.setTimeout(() => {
      void refreshMarket("full");
    }, 0);

    const fastInterval = window.setInterval(() => {
      void refreshMarket("fast");
    }, MARKET_REFRESH_MS);

    const fullInterval = window.setInterval(() => {
      void refreshMarket("full");
    }, MARKET_FULL_REFRESH_MS);

    return () => {
      window.clearTimeout(boot);
      window.clearInterval(fastInterval);
      window.clearInterval(fullInterval);
    };
  }, [refreshMarket]);

  const recommendations = getRecommendationsForUser(user, holdings);
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <AppContext.Provider
      value={{
        user,
        holdings,
        watchlist,
        instruments,
        theme,
        toasts,
        notifications,
        unreadCount,
        isAuthenticated,
        isHydrated,
        profileComplete,
        marketLive,
        marketUpdatedAt,
        recommendations,
        toggleTheme,
        updateUserProfile,
        completeOnboarding,
        loginWithGoogle,
        toggleWatchlist,
        simulateBuy,
        simulateSell,
        addFunds,
        markNotificationsRead,
        markNotificationRead,
        logout,
        refreshMarket,
        addToast,
        removeToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within an AppProvider");
  return context;
};
