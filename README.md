# InvestBright — Personal Investment Recommendations Platform

InvestBright is a conceptual, mobile-first retail investment recommendation platform modeled on the clarity and UX patterns of Angel One, but with a vibrant, gradient-driven light visual identity. 

This prototype is built using **Next.js (App Router)**, **TypeScript**, and **Tailwind CSS v4** with Recharts data visualizations and Framer Motion animations. It runs entirely on high-fidelity simulated mock data and features an explainable investment matching system.

---

## Getting Started

### Prerequisites
- Node.js (v18.x or higher)
- npm (v10.x or higher)

### Run the App Locally
1. Install project dependencies:
   ```bash
   npm install
   ```
2. Start the local development server:
   ```bash
   npm run dev
   ```
3. Open the app in your browser at `http://localhost:3000`.

### Build for Production
To build and optimize the application:
```bash
npm run build
npm run start
```

---

## File Structure & Seams

```
├── app/
│   ├── (app)/                   # Authenticated route shell layout
│   │   ├── dashboard/           # User dashboard (allocations, watchlists, carousel)
│   │   ├── discover/            # Market lists & search indices
│   │   ├── instrument/[id]/     # Interactive charts, stats, and buy/sell modal
│   │   ├── portfolio/           # Holdings tables, realized P&L, status
│   │   ├── profile/             # Profile preferences & settings
│   │   └── recommendations/     # Flagship recommendation console
│   ├── login/                   # Onboarding questionnaire (Risk Appetite setup)
│   ├── globals.css              # Design tokens config & custom styling
│   └── layout.tsx               # Root viewport & font configurations
├── components/
│   ├── ui/                      # Shared visual primitives (GlassCard, DeltaChip, etc.)
│   └── ToastContainer.tsx       # Animated transaction notifications
├── context/
│   └── AppContext.tsx           # Global state manager, cash balances & ticking simulation
├── lib/
│   ├── config.ts                # CENTRAL SEAM: Centralized brand config constants
│   ├── mock/
│   │   └── mockData.ts          # Seed data universe (35 assets, historical prices)
│   └── recommendations/
│   │   └── recommendationEngine.ts # Recommendation scoring algorithm
```

---

## Central brand Renaming (中央ブランディング)

All brand names and compliance references are centralized in [lib/config.ts](file:///c:/Users/Sid%20LOQ/OneDrive/Desktop/Angle1/lib/config.ts):
```typescript
export const BRAND_NAME = "InvestBright";
export const SEBI_REGISTRATION_NO = "MOCK-RA-0123456789";
```
To rename the application (e.g. to a client-specific brand name), change the `BRAND_NAME` constant in that file. All layout headers, footer disclaimers, metadata titles, and dashboard greetings will update automatically.

---

## Personalization & Scoring Logic

The recommendation engine evaluates a mock universe of 35 securities across stocks, mutual funds, and ETFs. Each asset is scored from **0 to 100** based on the user's risk profile, timeline, and goals:

1. **Risk Appetite Fit (Max 30 points)**: Maps the asset's risk volatility (Low/Medium/High) directly to the investor's settings (Conservative/Balanced/Aggressive).
2. **Investment Horizon Fit (Max 20 points)**: Penalizes short-term users holding highly volatile assets and boosts stable debt or liquid instruments.
3. **Goal Alignment (Max 25 points)**: Evaluates goal tags:
   - *Wealth Growth*: Weighted by the asset's growth metrics.
   - *Regular Income*: Weighted by historical dividend yields.
   - *Tax Saving*: Awards maximum points for eligible tax-saving ELSS Mutual Funds.
   - *Diversification*: Highlights asset hedges (Precious Metals, Debt) not heavily concentrated in holdings.
4. **Sector Diversification (Max 10 points)**: Penalizes assets belonging to sectors that currently represent more than 35% of the user's holdings, helping to keep portfolios balanced.
5. **Technical Signals (Max 15 points)**: Weighs valuation metrics (P/E ratio valuation margins) and price trend vectors (momentum indicators) depending on the user's risk tolerance.

---

## SEBI Regulatory Disclaimers & Compliance

To keep this prototype compliant and ready for review:
- **Disclaimers**: Footers on the landing page, dashboard, portfolio lists, and profile settings clearly disclose that the platform is a visual simulation.
- **Simulated Orders**: The buy/sell terminal prominently alerts users that "This is a SIMULATED order. No real money or actual assets are moved."
- **SEBI Registration Placeholder**: A prototype Research Analyst registration number (`MOCK-RA-0123456789`) is output in regulatory sections. If deploying in a live production environment in India, the operator must obtain SEBI Research Analyst (RA) or Investment Adviser (IA) licensing.

---

## Centralized API Seams (Future Real Integration)

To connect a live trading account or a real brokerage API, replace the simulated mocks in:
- **AppContext (`context/AppContext.tsx`)**: Replace `simulateBuy`/`simulateSell` functions with POST requests to your trade gateway and swap the pricing interval timer for a WebSocket subscription.
- **Mock Database (`lib/mock/mockData.ts`)**: Replace the static `mockInstruments` array with queries fetching current prices and fundamentals from a database or market data API (e.g. Yahoo Finance, Moneycontrol, or brokerage feeds).
