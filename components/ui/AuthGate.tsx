"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "../../context/AppContext";

/** Soft gate for app routes — requires auth + completed risk profile. */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isHydrated, profileComplete } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (!isHydrated) return;
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }
    if (!profileComplete) {
      router.replace("/login?from=google");
    }
  }, [isHydrated, isAuthenticated, profileComplete, router]);

  if (!isHydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated || !profileComplete) return null;
  return <>{children}</>;
}
