# InvestBright — Educational Investment Simulator

InvestBright is a mobile-first retail investment simulator with a vibrant, gradient-driven visual identity. Prices, charts, and 52-week ranges are **live NSE market data**; holdings, orders, and cash balances are **simulated** — no real money moves and no securities are bought or sold.

Built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS v4**, **Recharts**, and **Framer Motion**.

---

## Getting Started

### Prerequisites
- Node.js (v18.x or higher)
- npm (v10.x or higher)

### Run Locally
```bash
npm install
npm run dev
```
Open `http://localhost:3000`.

Google sign-in is optional. Without `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` set (see `.env.example`), the app runs in demo mode — profile onboarding still works, just without a real OAuth session.

### Build for Production
```bash
npm run build
npm run start
```

---

## How live data works

- `lib/market/yahoo.ts` fetches quotes from Yahoo Finance's public, unauthenticated chart endpoint (`v8/finance/chart`). No API key exists for this endpoint, and there is deliberately no attempt to source fundamentals (P/E, dividend yield, market cap) — that requires Yahoo's `quoteSummary` endpoint, which returns `401 Invalid Crumb` without an authenticated session. Rather than invent those numbers, the app omits them.
- `lib/market/quoteCache.ts` caches quotes server-side with a TTL tied to the NSE trading session (`lib/market/marketHours.ts`). Every connected browser reads from this shared cache, so the number of upstream requests to Yahoo is bounded by the cache TTL, not by the number of open tabs.
- `app/api/market/quotes/route.ts` is the only server route that talks to Yahoo. It rate-limits per client IP (`lib/rateLimit.ts`) and serves the cached snapshot.
- `lib/market/signals.ts` derives volatility, momentum, growth, and a 52-week valuation position from *observed* price history — nothing here is a fixed or invented number.

## Recommendation engine

`lib/recommendations/recommendationEngine.ts` scores each instrument 0–100 against a user's stated risk appetite, horizon, and goals, using only signals derived from real price history:

1. **Risk Fit** (35 pts) — realised volatility vs. stated risk appetite.
2. **Horizon Fit** (25 pts) — volatility vs. stated investment horizon.
3. **Goal Alignment** (25 pts) — growth trend for "wealth", stability for "income" (no licensed dividend feed exists, so this is not yield-based), sector type for "diversification".
4. **Diversification** (15 pts) — penalises adding to an already-concentrated sector.

An instrument with fewer than 20 trading days of history is not scored (`isScoreable`) — the UI shows it as "awaiting data" rather than guessing.

## Portfolio valuation

`lib/portfolio.ts` is the single source of truth for portfolio math (current value, unrealised P&L, today's P&L, sector allocation). Every page that shows a portfolio number imports from here, so the dashboard, portfolio table, and allocation chart cannot disagree with each other.

## Regulatory posture

This is an **educational simulator, not a registered investment advisory service**. `lib/config.ts` exports `SEBI_REGISTRATION_NO = null` — there is no real SEBI registration, and the UI says so explicitly rather than displaying a placeholder formatted like a real registration number. Operating a real investment recommendation platform in India requires registration under the SEBI (Investment Advisers) Regulations, 2013 or the SEBI (Research Analysts) Regulations, 2014.

## File structure

```
├── app/
│   ├── (app)/                       # Authenticated route shell
│   │   ├── dashboard/                # Portfolio KPIs, movers, watchlist, allocation
│   │   ├── discover/                 # Search and filter the instrument universe
│   │   ├── instrument/[id]/          # Chart, key stats, buy/sell
│   │   ├── portfolio/                # Holdings table, P&L, back-cast value chart
│   │   ├── profile/                  # Risk/horizon/goals editor, preferences
│   │   └── recommendations/          # Ranked suitability matches
│   ├── api/market/quotes/            # The only server-side Yahoo Finance client
│   └── login/                        # Google OAuth or demo onboarding
├── components/ui/                    # Shared visual primitives
├── context/AppContext.tsx            # Client state: profile, holdings, market polling
├── lib/
│   ├── data/instruments.ts           # Instrument universe (identity only — no prices)
│   ├── market/
│   │   ├── yahoo.ts                  # Yahoo Finance client
│   │   ├── quoteCache.ts             # Server-side cache + single-flight fetch
│   │   ├── marketHours.ts            # NSE session detection, cache TTLs
│   │   └── signals.ts                # Volatility/momentum/growth derivation
│   ├── recommendations/recommendationEngine.ts
│   ├── portfolio.ts                  # Shared portfolio valuation
│   ├── rateLimit.ts                  # Per-client API rate limiting
│   └── config.ts                     # Brand name, poll intervals, regulatory flag
```

## Renaming

Change `BRAND_NAME` in `lib/config.ts`. Layout headers, footer disclaimers, and metadata update automatically.

## Extending to a real trading account

To connect a real brokerage:
- Replace `simulateBuy` / `simulateSell` in `context/AppContext.tsx` with calls to your trade gateway.
- Replace client-side `localStorage` persistence with a real backend and database — holdings, cash, and orders currently live entirely in the browser.
- Add a licensed fundamentals feed and extend `lib/market/signals.ts` rather than adding fields to the UI directly.
- Obtain SEBI registration before presenting any of this as investment advice, and set `SEBI_REGISTRATION_NO` in `lib/config.ts` only once that registration is real.
