"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import { useApp } from "../../context/AppContext";
import { Sparkles, ArrowRight, ArrowLeft, Check } from "lucide-react";
import { GlassCard } from "../../components/ui/GlassCard";
import { GradientButton } from "../../components/ui/GradientButton";
import { BRAND_NAME } from "../../lib/config";
import { clientFetch } from "../../lib/clientFetch";
import type { Goal } from "../../lib/data/instruments";

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#EA4335" d="M12 10.2v3.6h5.1c-.2 1.2-.9 2.3-1.9 3l3.1 2.4c1.8-1.7 2.9-4.1 2.9-7 0-.7-.1-1.3-.2-1.9H12z" />
      <path fill="#34A853" d="M6.6 14.3l-.9.7-2.5 1.9C4.8 19.7 8.1 22 12 22c2.7 0 5-.9 6.7-2.4l-3.1-2.4c-.9.6-2 1-3.6 1-2.8 0-5.1-1.9-5.9-4.4z" />
      <path fill="#4A90E2" d="M3.2 7.1C2.4 8.7 2 10.3 2 12s.4 3.3 1.2 4.9l3.4-2.6C6.2 13.5 6 12.8 6 12c0-.8.2-1.5.5-2.2L3.2 7.1z" />
      <path fill="#FBBC05" d="M12 5.8c1.5 0 2.8.5 3.8 1.5l2.8-2.8C16.9 2.9 14.7 2 12 2 8.1 2 4.8 4.3 3.2 7.1l3.3 2.6C7 7.7 9.2 5.8 12 5.8z" />
    </svg>
  );
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();
  const {
    completeOnboarding,
    loginWithGoogle,
    isAuthenticated,
    isHydrated,
    profileComplete,
    user,
  } = useApp();

  const fromGoogle = searchParams.get("from") === "google";
  const authError = searchParams.get("error");
  const continueDemo = searchParams.get("continue") === "1";

  const [mode, setMode] = useState<"auth" | "profile">(fromGoogle || continueDemo ? "profile" : "auth");
  const [step, setStep] = useState(1);
  const [name, setName] = useState(user.name || "");
  const [riskAppetite, setRiskAppetite] = useState<"conservative" | "balanced" | "aggressive">("balanced");
  const [horizon, setHorizon] = useState<"short" | "medium" | "long">("medium");
  const [goals, setGoals] = useState<Goal[]>(["wealth"]);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [sessionWaitMs, setSessionWaitMs] = useState(0);

  // Don't leave Google buttons disabled forever if /api/auth/session is blocked (e.g. ngrok).
  // sessionWaitMs only matters while status === "loading" (see sessionPending below), so it
  // never needs resetting when status changes away from loading.
  useEffect(() => {
    if (status !== "loading") return;
    const id = window.setInterval(() => setSessionWaitMs(ms => ms + 250), 250);
    return () => window.clearInterval(id);
  }, [status]);

  const sessionPending = status === "loading" && sessionWaitMs < 4000;

  useEffect(() => {
    // Synchronises local UI mode from the URL after an OAuth redirect back to
    // this page — a genuine external signal, not derived render state.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- driven by a URL param that can change post-mount
    if (continueDemo || fromGoogle) setMode("profile");
  }, [continueDemo, fromGoogle]);

  useEffect(() => {
    clientFetch("/api/auth/providers-status")
      .then(r => r.json())
      .then((d: { googleEnabled?: boolean }) => setGoogleEnabled(Boolean(d.googleEnabled)))
      .catch(() => setGoogleEnabled(false));
  }, []);

  useEffect(() => {
    if (status !== "authenticated" || !session?.user) return;
    const gName = session.user.name || "Investor";
    const gEmail = session.user.email || undefined;
    const gImage = session.user.image || undefined;
    queueMicrotask(() => {
      loginWithGoogle({ name: gName, email: gEmail, image: gImage });
      setName(gName);
      if (!profileComplete) {
        setMode("profile");
        setStep(1);
      }
    });
  }, [status, session, loginWithGoogle, profileComplete]);

  useEffect(() => {
    if (isHydrated && isAuthenticated && profileComplete) {
      router.replace("/dashboard");
    }
  }, [isHydrated, isAuthenticated, profileComplete, router]);

  const toggleGoal = (goal: Goal) => {
    setGoals(prev => (prev.includes(goal) ? prev.filter(g => g !== goal) : [...prev, goal]));
  };

  const handleGoogle = async (intent: "login" | "signup") => {
    if (!googleEnabled) {
      alert(
        "Google OAuth is not configured yet.\n\nAdd AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET to .env.local (see .env.example), then restart the server."
      );
      return;
    }
    setGoogleLoading(true);
    try {
      await signIn("google", { callbackUrl: `/login?from=google&intent=${intent}` });
    } catch {
      setGoogleLoading(false);
    }
  };

  const handleNext = () => {
    if (step < 3) {
      setStep(s => s + 1);
      return;
    }
    completeOnboarding({
      name,
      email: user.email,
      image: user.image,
      authProvider: user.authProvider ?? (fromGoogle ? "google" : "demo"),
      riskAppetite,
      horizon,
      goals,
    });
    router.push("/dashboard");
  };

  const riskOptions = [
    { id: "conservative" as const, label: "Conservative", desc: "Capital preservation. Low-risk debt funds and blue-chip stocks." },
    { id: "balanced" as const, label: "Balanced", desc: "Moderate growth with managed risk. Blend of equity and debt." },
    { id: "aggressive" as const, label: "Aggressive", desc: "Max growth. High-growth mid/small-caps and thematic sectors." },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center p-5 select-none relative overflow-hidden">
      <div className="mesh-bg" />
      <div className="absolute top-20 left-1/4 w-80 h-80 rounded-full bg-violet-400/8 blur-3xl pointer-events-none" />
      <div className="absolute bottom-20 right-1/4 w-80 h-80 rounded-full bg-pink-400/8 blur-3xl pointer-events-none" />

      <GlassCard className="relative z-10 w-full max-w-md !p-8 shadow-2xl">
        <div className="flex flex-col items-center mb-6">
          <div className="w-11 h-11 rounded-2xl grad-primary flex items-center justify-center text-white shadow-lg shadow-violet-500/30 mb-3">
            <Sparkles className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white font-display">{BRAND_NAME}</h2>
          <p className="text-xs font-semibold text-slate-400 mt-0.5">
            {mode === "auth" ? "Login or create your account" : "Finish your investor profile"}
          </p>
        </div>

        {authError && (
          <div className="mb-4 rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-900/20 px-3 py-2 text-[11px] font-semibold text-red-600 dark:text-red-300">
            Google sign-in failed ({authError}). Check AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET in `.env.local`.
          </div>
        )}

        {mode === "auth" ? (
          <div className="space-y-3">
            <button
              type="button"
              disabled={googleLoading || sessionPending}
              onClick={() => handleGoogle("login")}
              className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-bold text-slate-800 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-60"
            >
              <GoogleIcon className="w-5 h-5" />
              {googleLoading ? "Redirecting…" : "Login with Google"}
            </button>
            <button
              type="button"
              disabled={googleLoading || sessionPending}
              onClick={() => handleGoogle("signup")}
              className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl grad-primary text-sm font-bold text-white shadow-md shadow-violet-500/20 hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-60"
            >
              <GoogleIcon className="w-5 h-5 brightness-0 invert" />
              {googleLoading ? "Redirecting…" : "Sign up with Google"}
            </button>

            {!googleEnabled && (
              <p className="text-[10px] text-amber-600 dark:text-amber-400 text-center font-medium leading-relaxed">
                Add <span className="font-mono">AUTH_GOOGLE_ID</span> and{" "}
                <span className="font-mono">AUTH_GOOGLE_SECRET</span> to{" "}
                <span className="font-mono">.env.local</span>, then restart the server.
              </p>
            )}

            <div className="relative py-3">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200 dark:border-slate-700" />
              </div>
              <div className="relative flex justify-center">
                <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-white/80 dark:bg-slate-900/80">
                  or
                </span>
              </div>
            </div>

            <GradientButton
              variant="outline"
              size="md"
              className="w-full"
              type="button"
              onClick={() => {
                setMode("profile");
                setStep(1);
                router.replace("/login?continue=1");
              }}
            >
              Continue without Google
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </GradientButton>

            <p className="text-[10px] text-slate-400 text-center leading-relaxed pt-1">
              Login and Sign up both use secure Google Gmail OAuth. A new account is created on first sign-in.
            </p>
          </div>
        ) : (
          <>
            {user.email && (
              <div className="mb-4 flex items-center gap-3 rounded-xl border border-violet-200/60 dark:border-violet-800/40 bg-violet-50/80 dark:bg-violet-900/20 px-3 py-2.5">
                {user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.image} alt="" className="w-9 h-9 rounded-full" />
                ) : (
                  <div className="w-9 h-9 rounded-full grad-primary text-white text-xs font-bold flex items-center justify-center">
                    {name.split(" ").map(n => n[0]).join("").slice(0, 2)}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{name}</p>
                  <p className="text-[10px] text-slate-500 truncate">{user.email}</p>
                </div>
              </div>
            )}

            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block text-center mb-3">
              Step {step} of 3
            </span>
            <div className="flex gap-2 justify-center mb-5">
              {[1, 2, 3].map(s => (
                <div
                  key={s}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    step >= s ? "w-8 bg-violet-600 dark:bg-violet-400" : "w-4 bg-slate-200 dark:bg-slate-700"
                  }`}
                />
              ))}
            </div>

            {/* Keyed on `step` so the CSS enter animation replays per step. */}
            <div key={step} className="min-h-[240px] flex flex-col justify-center step-in">
              <>
                {step === 1 && (
                  <div className="space-y-4">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Your Name</label>
                      <input
                        type="text"
                        value={name}
                        onChange={e => setName(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/40 rounded-xl px-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500 transition-all text-slate-900 dark:text-white"
                        placeholder="Enter your name"
                      />
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-3">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Risk Appetite</label>
                    {riskOptions.map(opt => (
                      // A real <button> rather than a clickable <div>: the div
                      // was unreachable by keyboard and invisible to screen
                      // readers, so this step could not be completed without a
                      // mouse.
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={riskAppetite === opt.id}
                        onClick={() => setRiskAppetite(opt.id)}
                        className={`w-full text-left p-4 rounded-xl border-2 transition-all cursor-pointer flex justify-between items-start ${
                          riskAppetite === opt.id
                            ? "border-violet-500 bg-violet-50 dark:bg-violet-900/20"
                            : "border-slate-200/60 dark:border-slate-700/40 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                        }`}
                      >
                        <div className="flex-1">
                          <span className="text-xs font-bold text-slate-900 dark:text-white block">{opt.label}</span>
                          <span className="text-[10px] text-slate-400 font-medium block mt-1">{opt.desc}</span>
                        </div>
                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                          riskAppetite === opt.id ? "border-violet-500 bg-violet-500" : "border-slate-300 dark:border-slate-600"
                        }`}>
                          {riskAppetite === opt.id && <Check className="w-2.5 h-2.5 text-white" />}
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-5">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Horizon</label>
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
                            className={`p-3 rounded-xl border text-center cursor-pointer ${
                              horizon === opt.id
                                ? "border-violet-500 bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300 font-bold"
                                : "border-slate-200/60 dark:border-slate-700/40 text-slate-500 font-semibold"
                            }`}
                          >
                            <span className="text-xs block">{opt.label}</span>
                            <span className="text-[9px] opacity-70 block mt-0.5">{opt.desc}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Goals</label>
                      <div className="grid grid-cols-2 gap-2">
                        {([
                          { id: "wealth" as const, label: "Wealth Growth" },
                          { id: "income" as const, label: "Stability / Income" },
                          { id: "diversification" as const, label: "Diversification" },
                        ]).map(g => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => toggleGoal(g.id)}
                            className={`p-3 rounded-xl border text-center text-xs cursor-pointer ${
                              goals.includes(g.id)
                                ? "border-violet-500 bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300 font-bold"
                                : "border-slate-200/60 dark:border-slate-700/40 text-slate-500 font-semibold"
                            }`}
                          >
                            {g.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </>
            </div>

            <div className="flex gap-3 mt-8 pt-6 border-t border-slate-200/60 dark:border-slate-700/40">
              {step > 1 ? (
                <GradientButton variant="outline" size="md" className="flex-1" onClick={() => setStep(s => s - 1)}>
                  <ArrowLeft className="w-4 h-4 mr-1.5" />
                  Back
                </GradientButton>
              ) : (
                <GradientButton variant="outline" size="md" className="flex-1" onClick={() => setMode("auth")}>
                  <ArrowLeft className="w-4 h-4 mr-1.5" />
                  Auth
                </GradientButton>
              )}
              <GradientButton variant="primary" size="md" className="flex-grow" onClick={handleNext} disabled={step === 1 && !name.trim()}>
                {step === 3 ? "Start Investing" : "Continue"}
                {step < 3 && <ArrowRight className="w-4 h-4 ml-1.5" />}
              </GradientButton>
            </div>
          </>
        )}

        <p className="mt-5 text-center text-[9px] text-slate-400 font-medium">
          By continuing, you acknowledge this is a visual simulation. No real money is involved.
        </p>
      </GlassCard>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
