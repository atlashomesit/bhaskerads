"use client";

import { useEffect } from "react";

/**
 * ngrok free tier intercepts fetch/XHR without this header and returns an HTML
 * interstitial instead of JSON/RSC payloads — which breaks live quotes, auth,
 * and client-side navigation when the app is opened via an ngrok URL.
 */
export function NgrokFetchPatch() {
  useEffect(() => {
    const host = window.location.hostname;
    if (!host.includes("ngrok")) return;

    const original = window.fetch.bind(window);
    window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      if (!headers.has("ngrok-skip-browser-warning")) {
        headers.set("ngrok-skip-browser-warning", "true");
      }
      return original(input, { ...init, headers });
    };

    return () => {
      window.fetch = original;
    };
  }, []);

  return null;
}
