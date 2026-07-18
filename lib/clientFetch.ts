/** Browser fetch that bypasses ngrok’s free interstitial on API calls. */
export function clientFetch(input: RequestInfo | URL, init?: RequestInit) {
  const headers = new Headers(init?.headers);
  headers.set("ngrok-skip-browser-warning", "true");
  return fetch(input, { ...init, headers });
}
