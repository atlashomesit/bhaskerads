"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  ReactNode,
} from "react";
import {
  INITIAL_INSTRUMENTS,
  createProfile,
  type Goal,
  type Instrument,
  type UserPortfolioHolding,
  type UserProfile,
} from "../lib/data/instruments";
import {
  getRecommendationsForUser,
  type RecommendationResult,
} from "../lib/recommendations/recommendationEngine";
import type { QuotesApiResponse } from "../lib/market/symbols";
import type { MarketPhase } from "../lib/market/marketHours";
import { clientFetch } from "../lib/clientFetch";
import {
  MARKET_CLOSED_REFRESH_MS,
  MARKET_FULL_REFRESH_MS,
  MARKET_REFRESH_MS,
} from "../lib/config";

export interface ToastMessage {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  /** Epoch ms — rendered as a relative time at display time, not baked in. */
  createdAt: number;
  read: boolean;
  href?: string;
}

export type MarketStatus = "connecting" | "live" | "stale" | "offline";

interface AppContextProps {
  user: UserProfile;
  holdings: UserPortfolioHolding[];
  watchlist: string[];
  instruments: Instrument[];
  theme: "light" | "dark";
  toasts: ToastMessage[];
  notifications: AppNotification[];
  unreadCount: number;
  alertsEnabled: boolean;
  isAuthenticated: boolean;
  isHydrated: boolean;
  profileComplete: boolean;
  marketStatus: MarketStatus;
  marketPhase: MarketPhase | null;
  marketUpdatedAt: string | null;
  recommendations: RecommendationResult[];
  toggleTheme: () => void;
  setAlertsEnabled: (enabled: boolean) => void;
  updateUserProfile: (updates: Partial<UserProfile>, options?: { silent?: boolean }) => void;
  completeOnboarding: (profile: Partial<UserProfile>) => void;
  loginWithGoogle: (account: { name: string; email?: string; image?: string }) => void;
  toggleWatchlist: (id: string) => void;
  simulateBuy: (id: string, quantity: number) => boolean;
  simulateSell: (id: string, quantity: number) => boolean;
  addFunds: (amount: number) => void;
  markNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  logout: () => void;
  refreshMarket: (mode?: "fast" | "full") => Promise<void>;
  addToast: (message: string, type?: "success" | "error" | "info") => void;
  removeToast: (id: string) => void;
}

/**
 * Storage keys are versioned. The v1 shape stored invented prices on holdings
 * and a "tax" goal that no longer exists; reading it back would resurrect data
 * this release deliberately removed, so v2 simply ignores it.
 */
const STORAGE_KEYS = {
  theme: "ib.v2.theme",
  user: "ib.v2.user",
  holdings: "ib.v2.holdings",
  watchlist: "ib.v2.watchlist",
  auth: "ib.v2.auth",
  profileComplete: "ib.v2.profile-complete",
  notifications: "ib.v2.notifications",
  alerts: "ib.v2.alerts",
} as const;

const LEGACY_KEYS = [
  "ib-theme",
  "ib-user",
  "ib-holdings",
  "ib-watchlist",
  "ib-auth",
  "ib-profile-complete",
  "ib-notifications",
];

const DEFAULT_WATCHLIST = ["reliance", "niftybees", "goldbees"];

/** Day move that is worth telling the user about, in percent. */
const NOTIFY_MOVE_THRESHOLD = 3;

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

const VALID_GOALS: Goal[] = ["wealth", "income", "diversification"];

/** Drop anything that does not match the current shape. */
function sanitiseProfile(value: unknown): UserProfile | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<UserProfile>;
  if (typeof candidate.name !== "string") return null;
  if (typeof candidate.cashBalance !== "number" || !Number.isFinite(candidate.cashBalance)) {
    return null;
  }

  return createProfile({
    ...candidate,
    goals: Array.isArray(candidate.goals)
      ? candidate.goals.filter((g): g is Goal => VALID_GOALS.includes(g as Goal))
      : ["wealth"],
  });
}

function sanitiseHoldings(value: unknown): UserPortfolioHolding[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap(entry => {
    if (!entry || typeof entry !== "object") return [];
    const h = entry as Partial<UserPortfolioHolding>;
    if (typeof h.instrumentId !== "string") return [];
    if (typeof h.quantity !== "number" || h.quantity <= 0) return [];
    if (typeof h.avgBuyPrice !== "number" || h.avgBuyPrice <= 0) return [];
    return [{ instrumentId: h.instrumentId, quantity: h.quantity, avgBuyPrice: h.avgBuyPrice }];
  });
}

const AppContext = createContext<AppContextProps | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [user, setUser] = useState<UserProfile>(() => createProfile());
  const [holdings, setHoldings] = useState<UserPortfolioHolding[]>([]);
  const [watchlist, setWatchlist] = useState<string[]>(DEFAULT_WATCHLIST);
  const [instruments, setInstruments] = useState<Instrument[]>(INITIAL_INSTRUMENTS);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [alertsEnabled, setAlertsEnabledState] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const [profileComplete, setProfileComplete] = useState(false);
  const [marketStatus, setMarketStatus] = useState<MarketStatus>("connecting");
  const [marketPhase, setMarketPhase] = useState<MarketPhase | null>(null);
  const [marketUpdatedAt, setMarketUpdatedAt] = useState<string | null>(null);

  const applyThemeClass = useCallback((next: "light" | "dark") => {
    if (typeof window === "undefined") return;
    document.documentElement.classList.toggle("dark", next === "dark");
  }, []);

  // Restore the persisted session once, after mount.
  useEffect(() => {
    for (const key of LEGACY_KEYS) localStorage.removeItem(key);

    const savedTheme =
      (localStorage.getItem(STORAGE_KEYS.theme) as "light" | "dark" | null) ?? "light";
    const savedUser = sanitiseProfile(readJson<unknown>(STORAGE_KEYS.user, null));
    const savedHoldings = sanitiseHoldings(readJson<unknown>(STORAGE_KEYS.holdings, null));
    const savedWatchlist = readJson<string[] | null>(STORAGE_KEYS.watchlist, null);
    const savedNotifications = readJson<AppNotification[] | null>(
      STORAGE_KEYS.notifications,
      null
    );

    // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring persisted session after mount
    setTheme(savedTheme);
    applyThemeClass(savedTheme);
    setIsAuthenticated(localStorage.getItem(STORAGE_KEYS.auth) === "1");
    setProfileComplete(localStorage.getItem(STORAGE_KEYS.profileComplete) === "1");
    setAlertsEnabledState(localStorage.getItem(STORAGE_KEYS.alerts) !== "0");
    if (savedUser) setUser(savedUser);
    setHoldings(savedHoldings);
    if (Array.isArray(savedWatchlist)) setWatchlist(savedWatchlist);
    if (Array.isArray(savedNotifications)) setNotifications(savedNotifications);
    setIsHydrated(true);
  }, [applyThemeClass]);

  // Persist each slice independently so one large slice does not rewrite others.
  useEffect(() => {
    if (isHydrated) localStorage.setItem(STORAGE_KEYS.theme, theme);
  }, [theme, isHydrated]);

  useEffect(() => {
    if (isHydrated) localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
  }, [user, isHydrated]);

  useEffect(() => {
    if (isHydrated) localStorage.setItem(STORAGE_KEYS.holdings, JSON.stringify(holdings));
  }, [holdings, isHydrated]);

  useEffect(() => {
    if (isHydrated) localStorage.setItem(STORAGE_KEYS.watchlist, JSON.stringify(watchlist));
  }, [watchlist, isHydrated]);

  useEffect(() => {
    if (isHydrated) localStorage.setItem(STORAGE_KEYS.auth, isAuthenticated ? "1" : "0");
  }, [isAuthenticated, isHydrated]);

  useEffect(() => {
    if (isHydrated) {
      localStorage.setItem(STORAGE_KEYS.profileComplete, profileComplete ? "1" : "0");
    }
  }, [profileComplete, isHydrated]);

  useEffect(() => {
    if (isHydrated) {
      localStorage.setItem(STORAGE_KEYS.notifications, JSON.stringify(notifications));
    }
  }, [notifications, isHydrated]);

  useEffect(() => {
    if (isHydrated) localStorage.setItem(STORAGE_KEYS.alerts, alertsEnabled ? "1" : "0");
  }, [alertsEnabled, isHydrated]);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message: string, type: "success" | "error" | "info" = "info") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts(prev => (prev.some(t => t.message === message) ? prev : [...prev, { id, message, type }]));
      setTimeout(() => removeToast(id), 4000);
    },
    [removeToast]
  );

  const toggleTheme = useCallback(() => {
    setTheme(prev => {
      const next = prev === "light" ? "dark" : "light";
      applyThemeClass(next);
      return next;
    });
  }, [applyThemeClass]);

  const setAlertsEnabled = useCallback((enabled: boolean) => {
    setAlertsEnabledState(enabled);
  }, []);

  /**
   * Update the profile.
   *
   * Changing risk appetite re-ranks recommendations; it does not touch cash or
   * holdings. Previously it silently replaced the user's entire portfolio with
   * a demo preset, destroying every simulated order they had placed.
   */
  const updateUserProfile = useCallback(
    (updates: Partial<UserProfile>, options?: { silent?: boolean }) => {
      setUser(prev => ({ ...prev, ...updates }));
      if (options?.silent) return;

      addToast(
        updates.riskAppetite
          ? `Risk profile set to ${updates.riskAppetite} — recommendations re-ranked`
          : "Profile updated",
        "success"
      );
    },
    [addToast]
  );

  const completeOnboarding = useCallback(
    (profile: Partial<UserProfile>) => {
      setUser(prev =>
        createProfile({
          ...prev,
          ...profile,
          name: profile.name?.trim() || prev.name || "Investor",
        })
      );
      setIsAuthenticated(true);
      setProfileComplete(true);
      addToast("Profile ready — your picks are personalised below.", "success");
    },
    [addToast]
  );

  const loginWithGoogle = useCallback(
    (account: { name: string; email?: string; image?: string }) => {
      setUser(prev => ({
        ...prev,
        name: account.name || prev.name,
        email: account.email,
        image: account.image,
        authProvider: "google",
      }));
      setIsAuthenticated(true);
    },
    []
  );

  const toggleWatchlist = useCallback(
    (id: string) => {
      const name = instruments.find(i => i.id === id)?.name ?? id;
      setWatchlist(prev => {
        const exists = prev.includes(id);
        addToast(exists ? `Removed ${name} from watchlist` : `Added ${name} to watchlist`, exists ? "info" : "success");
        return exists ? prev.filter(item => item !== id) : [...prev, id];
      });
    },
    [instruments, addToast]
  );

  const addFunds = useCallback(
    (amount: number) => {
      if (!Number.isFinite(amount) || amount <= 0) {
        addToast("Enter a valid amount", "error");
        return;
      }
      setUser(prev => ({ ...prev, cashBalance: prev.cashBalance + amount }));
      addToast(`Added ₹${amount.toLocaleString("en-IN")} to your simulated balance`, "success");
    },
    [addToast]
  );

  const markNotificationsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => (n.read ? n : { ...n, read: true })));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications(prev => prev.map(n => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    setProfileComplete(false);
    setUser(createProfile());
    setHoldings([]);
    setWatchlist(DEFAULT_WATCHLIST);
    setNotifications([]);
    for (const key of Object.values(STORAGE_KEYS)) localStorage.removeItem(key);
    addToast("Signed out", "info");
  }, [addToast]);

  /**
   * Simulated orders execute at the current live price rather than at a price
   * passed in by the caller — a price captured at render time can be seconds
   * stale by the time the user clicks, which let the old code fill orders at
   * prices the market had already moved past.
   */
  const simulateBuy = useCallback(
    (id: string, quantity: number): boolean => {
      const instrument = instruments.find(i => i.id === id);
      if (!instrument?.price) {
        addToast("No live price available for this instrument yet", "error");
        return false;
      }
      if (instrument.isStale) {
        addToast(`${instrument.ticker} is not currently trading`, "error");
        return false;
      }
      if (!Number.isInteger(quantity) || quantity <= 0) {
        addToast("Enter a whole quantity greater than zero", "error");
        return false;
      }

      const price = instrument.price;
      const cost = quantity * price;
      if (user.cashBalance < cost) {
        addToast(
          `Insufficient balance — this order needs ₹${cost.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`,
          "error"
        );
        return false;
      }

      setUser(prev => ({ ...prev, cashBalance: prev.cashBalance - cost }));
      setHoldings(prev => {
        const existing = prev.find(h => h.instrumentId === id);
        if (!existing) return [...prev, { instrumentId: id, quantity, avgBuyPrice: price }];

        const totalQty = existing.quantity + quantity;
        const avgBuyPrice =
          (existing.avgBuyPrice * existing.quantity + price * quantity) / totalQty;
        return prev.map(h =>
          h.instrumentId === id
            ? { ...h, quantity: totalQty, avgBuyPrice: Number(avgBuyPrice.toFixed(4)) }
            : h
        );
      });

      addToast(
        `Simulated buy — ${quantity} × ${instrument.ticker} @ ₹${price.toFixed(2)}`,
        "success"
      );
      return true;
    },
    [instruments, user.cashBalance, addToast]
  );

  const simulateSell = useCallback(
    (id: string, quantity: number): boolean => {
      const instrument = instruments.find(i => i.id === id);
      if (!instrument?.price) {
        addToast("No live price available for this instrument yet", "error");
        return false;
      }
      if (instrument.isStale) {
        addToast(`${instrument.ticker} is not currently trading`, "error");
        return false;
      }
      if (!Number.isInteger(quantity) || quantity <= 0) {
        addToast("Enter a whole quantity greater than zero", "error");
        return false;
      }

      const existing = holdings.find(h => h.instrumentId === id);
      if (!existing || existing.quantity < quantity) {
        addToast(`You hold ${existing?.quantity ?? 0} units — cannot sell ${quantity}`, "error");
        return false;
      }

      const price = instrument.price;
      setUser(prev => ({ ...prev, cashBalance: prev.cashBalance + quantity * price }));
      setHoldings(prev =>
        existing.quantity === quantity
          ? prev.filter(h => h.instrumentId !== id)
          : prev.map(h => (h.instrumentId === id ? { ...h, quantity: h.quantity - quantity } : h))
      );

      addToast(
        `Simulated sell — ${quantity} × ${instrument.ticker} @ ₹${price.toFixed(2)}`,
        "success"
      );
      return true;
    },
    [instruments, holdings, addToast]
  );

  // ── Market data ──────────────────────────────────────────────────────────

  const fetchInFlight = useRef(false);
  /** Instruments already notified about this session, so alerts fire once. */
  const notifiedMovers = useRef<Set<string>>(new Set());

  const refreshMarket = useCallback(async (mode: "fast" | "full" = "fast") => {
    if (fetchInFlight.current) return;
    fetchInFlight.current = true;

    try {
      const res = await clientFetch(`/api/market/quotes?mode=${mode}`, { cache: "no-store" });
      if (!res.ok) {
        setMarketStatus("offline");
        return;
      }

      const data = (await res.json()) as QuotesApiResponse;
      if (!data.ok || data.quotes.length === 0) {
        setMarketStatus("offline");
        return;
      }

      const byId = new Map(data.quotes.map(q => [q.id, q]));

      setInstruments(prev =>
        prev.map(instrument => {
          const quote = byId.get(instrument.id);
          if (!quote) return instrument;

          // A fast poll carries no daily history; keep what the last full
          // refresh gave us instead of blanking the charts.
          const history = quote.history.length > 0 ? quote.history : instrument.history;

          // Likewise for derived signals — they need history to exist.
          const hasSignals = quote.riskRating !== undefined;

          return {
            ...instrument,
            price: quote.price,
            prevPrice: quote.prevPrice,
            // A dormant instrument's "day change" compares two closes from
            // months ago. Drop it rather than render it as today's move.
            dayChangePercent: quote.isStale ? undefined : quote.dayChangePercent,
            dayHigh: quote.dayHigh,
            dayLow: quote.dayLow,
            volume: quote.volume,
            fiftyTwoWeekHigh: quote.fiftyTwoWeekHigh ?? instrument.fiftyTwoWeekHigh,
            fiftyTwoWeekLow: quote.fiftyTwoWeekLow ?? instrument.fiftyTwoWeekLow,
            currency: quote.currency,
            lastTradeAt: quote.lastTradeAt,
            isStale: quote.isStale,
            history,
            intraday: quote.intraday.length > 0 ? quote.intraday : instrument.intraday,
            volatilityScore: hasSignals ? quote.volatilityScore : instrument.volatilityScore,
            momentumScore: hasSignals ? quote.momentumScore : instrument.momentumScore,
            growthScore: hasSignals ? quote.growthScore : instrument.growthScore,
            valuationScore: hasSignals ? quote.valuationScore : instrument.valuationScore,
            riskRating: hasSignals ? quote.riskRating : instrument.riskRating,
            hasLiveData: true,
          };
        })
      );

      setMarketPhase(data.phase);
      setMarketStatus(data.stale ? "stale" : "live");
      setMarketUpdatedAt(data.fetchedAt);
    } catch {
      setMarketStatus("offline");
    } finally {
      fetchInFlight.current = false;
    }
  }, []);

  /**
   * Poll the market API.
   *
   * The cadence follows the trading session, and polling stops entirely while
   * the tab is hidden — a background tab left open overnight used to keep
   * hammering the feed for prices that could not change.
   */
  useEffect(() => {
    let fastTimer: number | undefined;
    let fullTimer: number | undefined;

    const clearTimers = () => {
      if (fastTimer !== undefined) window.clearInterval(fastTimer);
      if (fullTimer !== undefined) window.clearInterval(fullTimer);
      fastTimer = undefined;
      fullTimer = undefined;
    };

    const start = () => {
      clearTimers();
      const marketOpen = marketPhase === "open" || marketPhase === null;
      const interval = marketOpen ? MARKET_REFRESH_MS : MARKET_CLOSED_REFRESH_MS;

      fastTimer = window.setInterval(() => void refreshMarket("fast"), interval);
      fullTimer = window.setInterval(() => void refreshMarket("full"), MARKET_FULL_REFRESH_MS);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        clearTimers();
      } else {
        void refreshMarket("fast");
        start();
      }
    };

    // Deferred a tick so the initial fetch runs as a scheduled callback
    // rather than synchronously in the effect body.
    const boot = window.setTimeout(() => void refreshMarket("full"), 0);
    start();
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.clearTimeout(boot);
      clearTimers();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [refreshMarket, marketPhase]);

  /**
   * Derive notifications from what actually happened, rather than shipping a
   * fixed list of invented ones.
   */
  useEffect(() => {
    if (!isHydrated || !alertsEnabled) return;

    const watched = new Set([...watchlist, ...holdings.map(h => h.instrumentId)]);
    const fresh: AppNotification[] = [];

    for (const instrument of instruments) {
      if (!watched.has(instrument.id)) continue;
      if (!instrument.hasLiveData || instrument.dayChangePercent === undefined) continue;
      if (Math.abs(instrument.dayChangePercent) < NOTIFY_MOVE_THRESHOLD) continue;
      if (notifiedMovers.current.has(instrument.id)) continue;

      notifiedMovers.current.add(instrument.id);
      const up = instrument.dayChangePercent > 0;
      fresh.push({
        id: `move-${instrument.id}-${new Date().toDateString()}`,
        title: `${instrument.ticker} ${up ? "up" : "down"} ${Math.abs(instrument.dayChangePercent).toFixed(2)}%`,
        body: `Now ₹${instrument.price?.toFixed(2)} — ${
          holdings.some(h => h.instrumentId === instrument.id) ? "in your portfolio" : "on your watchlist"
        }.`,
        createdAt: Date.now(),
        read: false,
        href: `/instrument/${instrument.id}`,
      });
    }

    if (fresh.length === 0) return;
    // Derived from a mutable ref (notifiedMovers) tracking what has already
    // fired, which can't be expressed as pure render-time derived state.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- appends new alerts as prices cross the move threshold
    setNotifications(prev => {
      const known = new Set(prev.map(n => n.id));
      const added = fresh.filter(n => !known.has(n.id));
      if (added.length === 0) return prev;
      return [...added, ...prev].slice(0, 30);
    });
  }, [instruments, watchlist, holdings, isHydrated, alertsEnabled]);

  // Scoring the whole universe is not free; recompute only when an input moves.
  const recommendations = useMemo(
    () => getRecommendationsForUser(user, holdings, instruments),
    [user, holdings, instruments]
  );

  const unreadCount = useMemo(
    () => notifications.filter(n => !n.read).length,
    [notifications]
  );

  const value = useMemo(
    () => ({
      user,
      holdings,
      watchlist,
      instruments,
      theme,
      toasts,
      notifications,
      unreadCount,
      alertsEnabled,
      isAuthenticated,
      isHydrated,
      profileComplete,
      marketStatus,
      marketPhase,
      marketUpdatedAt,
      recommendations,
      toggleTheme,
      setAlertsEnabled,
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
    }),
    [
      user, holdings, watchlist, instruments, theme, toasts, notifications, unreadCount,
      alertsEnabled, isAuthenticated, isHydrated, profileComplete, marketStatus, marketPhase,
      marketUpdatedAt, recommendations, toggleTheme, setAlertsEnabled, updateUserProfile,
      completeOnboarding, loginWithGoogle, toggleWatchlist, simulateBuy, simulateSell,
      addFunds, markNotificationsRead, markNotificationRead, logout, refreshMarket,
      addToast, removeToast,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within an AppProvider");
  return context;
};
