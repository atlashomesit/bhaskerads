import type {
  Goal,
  Instrument,
  UserPortfolioHolding,
  UserProfile,
} from "../data/instruments";

/**
 * Suitability scoring.
 *
 * Every factor below is computed from signals derived from real observed
 * prices (see lib/market/signals.ts). The engine previously also scored on
 * `esgScore`, `dividendScore`, `peRatio` and `taxSaving` — all of which were
 * hardcoded invented numbers, so the "explainable" breakdown shown to users was
 * partly fiction. Those factors are gone rather than guessed at.
 *
 * This produces a *suitability* ranking — how well an instrument's observed
 * risk and trend characteristics line up with a stated profile. It is not
 * investment advice and makes no claim about future returns.
 */

export interface FactorBreakdown {
  riskFit: number;         // max 35
  horizonFit: number;      // max 25
  goalAlignment: number;   // max 25
  diversification: number; // max 15
}

export interface RecommendationResult {
  instrument: Instrument;
  matchScore: number;
  confidence: "High" | "Medium" | "Low";
  reasons: string[];
  factorBreakdown: FactorBreakdown;
  /** False when the instrument lacks enough history to score honestly. */
  scored: boolean;
}

export const FACTOR_MAX: FactorBreakdown = {
  riskFit: 35,
  horizonFit: 25,
  goalAlignment: 25,
  diversification: 15,
};

const TOTAL_MAX =
  FACTOR_MAX.riskFit +
  FACTOR_MAX.horizonFit +
  FACTOR_MAX.goalAlignment +
  FACTOR_MAX.diversification;

/**
 * An instrument can only be scored once real history has produced signals.
 *
 * Instruments that are no longer trading are excluded outright: recommending
 * something the user cannot buy is worse than showing one fewer suggestion.
 */
export function isScoreable(instrument: Instrument): boolean {
  return (
    instrument.hasLiveData &&
    !instrument.isStale &&
    instrument.riskRating !== undefined &&
    instrument.volatilityScore !== undefined &&
    instrument.momentumScore !== undefined &&
    instrument.growthScore !== undefined
  );
}

function scoreRiskFit(
  instrument: Instrument,
  appetite: UserProfile["riskAppetite"],
  reasons: string[]
): number {
  const rating = instrument.riskRating!;
  const max = FACTOR_MAX.riskFit;

  if (appetite === "conservative") {
    if (rating === "Low") {
      reasons.push(
        `Realised volatility is low (${instrument.volatilityScore}/100), matching a conservative profile.`
      );
      return max;
    }
    if (rating === "Medium") return Math.round(max * 0.5);
    return Math.round(max * 0.1);
  }

  if (appetite === "balanced") {
    if (rating === "Medium") {
      reasons.push("Moderate realised volatility sits in the middle of a balanced allocation.");
      return max;
    }
    if (rating === "Low") {
      reasons.push("Low volatility adds ballast to a balanced portfolio.");
      return Math.round(max * 0.7);
    }
    reasons.push(
      `High realised volatility (${instrument.volatilityScore}/100) — size this position carefully.`
    );
    return Math.round(max * 0.35);
  }

  // Aggressive
  if (rating === "High") {
    reasons.push(
      `High realised volatility (${instrument.volatilityScore}/100) suits an aggressive risk appetite.`
    );
    return max;
  }
  if (rating === "Medium") return Math.round(max * 0.65);
  reasons.push("Low volatility may dampen returns relative to an aggressive target.");
  return Math.round(max * 0.3);
}

function scoreHorizonFit(
  instrument: Instrument,
  horizon: UserProfile["horizon"],
  reasons: string[]
): number {
  const volatility = instrument.volatilityScore!;
  const max = FACTOR_MAX.horizonFit;

  if (horizon === "short") {
    // Over a short window there is no time to recover a drawdown, so
    // volatility is the dominant risk.
    if (instrument.sector === "Debt") {
      reasons.push("Debt instrument — suited to capital preservation over a short horizon.");
      return max;
    }
    if (volatility < 25) return Math.round(max * 0.8);
    if (volatility < 45) return Math.round(max * 0.45);
    reasons.push("Volatility is high relative to a sub-2-year horizon.");
    return Math.round(max * 0.1);
  }

  if (horizon === "medium") {
    if (volatility >= 20 && volatility <= 55) {
      reasons.push("Volatility is consistent with a 2–5 year holding period.");
      return max;
    }
    return Math.round(max * 0.6);
  }

  // Long horizon: volatility is tolerable, stagnation is the bigger risk.
  if (volatility > 30) {
    reasons.push("A long horizon gives volatility time to work in your favour.");
    return max;
  }
  return Math.round(max * 0.7);
}

function scoreGoalAlignment(
  instrument: Instrument,
  goals: Goal[],
  reasons: string[]
): number {
  const max = FACTOR_MAX.goalAlignment;
  if (goals.length === 0) return Math.round(max * 0.5);

  const perGoal = goals.map(goal => {
    if (goal === "wealth") {
      const growth = instrument.growthScore!;
      if (growth > 70) {
        reasons.push(`Trending up over the past year (growth signal ${growth}/100).`);
      }
      return (growth / 100) * max;
    }

    if (goal === "income") {
      // No licensed dividend feed is available, so "income" is scored on the
      // stability characteristics we can actually measure, not on yield.
      if (instrument.sector === "Debt") {
        reasons.push("Debt instrument — the stability profile an income goal calls for.");
        return max;
      }
      const stability = 100 - instrument.volatilityScore!;
      return (stability / 100) * max * 0.8;
    }

    // Diversification
    if (
      instrument.sector === "Precious Metals" ||
      instrument.sector === "Debt" ||
      instrument.sector === "Diversified"
    ) {
      reasons.push(`${instrument.sector} exposure behaves differently from equity beta.`);
      return max;
    }
    return instrument.category === "etf" ? max * 0.7 : max * 0.4;
  });

  return perGoal.reduce((a, b) => a + b, 0) / goals.length;
}

function scoreDiversification(
  instrument: Instrument,
  holdings: UserPortfolioHolding[],
  instruments: Instrument[],
  reasons: string[]
): number {
  const max = FACTOR_MAX.diversification;
  if (holdings.length === 0) return max;

  const bySector = new Map<string, number>();
  let total = 0;

  for (const holding of holdings) {
    const held = instruments.find(i => i.id === holding.instrumentId);
    if (!held?.price) continue;
    const value = holding.quantity * held.price;
    total += value;
    bySector.set(held.sector, (bySector.get(held.sector) ?? 0) + value);
  }

  if (total === 0) return max;

  const exposurePct = ((bySector.get(instrument.sector) ?? 0) / total) * 100;

  if (exposurePct > 35) {
    reasons.push(
      `You already hold ${exposurePct.toFixed(0)}% in ${instrument.sector} — adding more increases concentration.`
    );
    return Math.round(max * 0.15);
  }
  if (exposurePct === 0) {
    reasons.push(`Adds new ${instrument.sector} exposure to your portfolio.`);
    return max;
  }
  return Math.round(max * 0.65);
}

export function evaluateRecommendation(
  instrument: Instrument,
  profile: UserProfile,
  holdings: UserPortfolioHolding[],
  instruments: Instrument[]
): RecommendationResult {
  if (!isScoreable(instrument)) {
    return {
      instrument,
      matchScore: 0,
      confidence: "Low",
      reasons: ["Not enough price history yet to assess this instrument."],
      factorBreakdown: { riskFit: 0, horizonFit: 0, goalAlignment: 0, diversification: 0 },
      scored: false,
    };
  }

  const reasons: string[] = [];

  const riskFit = scoreRiskFit(instrument, profile.riskAppetite, reasons);
  const horizonFit = scoreHorizonFit(instrument, profile.horizon, reasons);
  const goalAlignment = scoreGoalAlignment(instrument, profile.goals, reasons);
  const diversification = scoreDiversification(instrument, holdings, instruments, reasons);

  const raw = riskFit + horizonFit + goalAlignment + diversification;
  const matchScore = Math.round((raw / TOTAL_MAX) * 100);

  // Confidence reflects how much history backs the signals, not how good the
  // instrument is — a high score from three weeks of data deserves a caveat.
  const sampleSize = instrument.history.length;
  let confidence: "High" | "Medium" | "Low" = "Low";
  if (sampleSize >= 180) confidence = "High";
  else if (sampleSize >= 60) confidence = "Medium";

  return {
    instrument,
    matchScore,
    confidence,
    reasons: Array.from(new Set(reasons)).slice(0, 3),
    factorBreakdown: {
      riskFit: Math.round(riskFit),
      horizonFit: Math.round(horizonFit),
      goalAlignment: Math.round(goalAlignment),
      diversification: Math.round(diversification),
    },
    scored: true,
  };
}

/**
 * Rank the universe for a profile.
 *
 * Instruments without enough history are returned last rather than dropped, so
 * the UI can show them as "awaiting data" instead of silently omitting them.
 */
export function getRecommendationsForUser(
  profile: UserProfile,
  holdings: UserPortfolioHolding[],
  instruments: Instrument[]
): RecommendationResult[] {
  return instruments
    .map(instrument => evaluateRecommendation(instrument, profile, holdings, instruments))
    .sort((a, b) => {
      if (a.scored !== b.scored) return a.scored ? -1 : 1;
      return b.matchScore - a.matchScore;
    });
}
