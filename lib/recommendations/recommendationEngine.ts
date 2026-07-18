import { Instrument, UserPortfolioHolding, UserProfile, mockInstruments } from "../mock/mockData";

export interface RecommendationResult {
  instrument: Instrument;
  matchScore: number;
  confidence: 'High' | 'Medium' | 'Low';
  suggestedAction: 'Buy' | 'Accumulate' | 'Watch' | 'Hold';
  reasons: string[];
  factorBreakdown: {
    riskFit: number;        // Max 30
    horizonFit: number;     // Max 20
    goalAlignment: number;  // Max 25
    marketSignals: number;  // Max 15
    diversification: number;// Max 10
  };
}

export function evaluateRecommendation(
  instrument: Instrument,
  profile: UserProfile,
  holdings: UserPortfolioHolding[]
): RecommendationResult {
  const reasons: string[] = [];
  
  // 1. RISK APPETITE FIT (Max 30 points)
  let riskFit = 0;
  if (profile.riskAppetite === 'conservative') {
    if (instrument.riskRating === 'Low') {
      riskFit = 30;
      reasons.push("Matches your Conservative profile with stable, Low-risk classification.");
    } else if (instrument.riskRating === 'Medium') {
      riskFit = 15;
      reasons.push("Medium risk profile; suitable for a small defensive allocation.");
    } else {
      riskFit = 2;
    }
  } else if (profile.riskAppetite === 'balanced') {
    if (instrument.riskRating === 'Medium') {
      riskFit = 30;
      reasons.push("Perfect match for your Balanced risk-return profile.");
    } else if (instrument.riskRating === 'Low') {
      riskFit = 22;
      reasons.push("Low risk adds stability to your balanced portfolio.");
    } else {
      riskFit = 10;
      reasons.push("High volatility; check exposure in balanced allocations.");
    }
  } else { // aggressive
    if (instrument.riskRating === 'High') {
      riskFit = 30;
      reasons.push("High-growth volatility matches your Aggressive risk appetite.");
    } else if (instrument.riskRating === 'Medium') {
      riskFit = 20;
      reasons.push("Medium-risk asset provides a strong foundation for capital growth.");
    } else {
      riskFit = 8;
      reasons.push("Low-risk asset; might drag overall portfolio beta.");
    }
  }

  // 2. HORIZON FIT (Max 20 points)
  let horizonFit = 0;
  if (profile.horizon === 'short') {
    if (instrument.category === 'etf' && instrument.sector === 'Debt') {
      horizonFit = 20;
      reasons.push("Liquid debt structure matches your Short-term cash storage goals.");
    } else if (instrument.volatilityScore < 20) {
      horizonFit = 18;
      reasons.push("Very low price volatility helps preserve short-term capital.");
    } else if (instrument.volatilityScore < 40) {
      horizonFit = 10;
      reasons.push("Moderate volatility might lead to short-term entry/exit noise.");
    } else {
      horizonFit = 2;
    }
  } else if (profile.horizon === 'medium') {
    if (instrument.volatilityScore >= 20 && instrument.volatilityScore <= 50) {
      horizonFit = 20;
      reasons.push("Asset cycle aligns perfectly with your Medium-term (2-5 years) horizon.");
    } else {
      horizonFit = 12;
      reasons.push("Reasonable volatility fit for a medium-term investment horizon.");
    }
  } else { // long
    if (instrument.volatilityScore > 40) {
      horizonFit = 20;
      reasons.push("Volatility will smooth out over your Long-term (>5 years) compounding window.");
    } else if (instrument.volatilityScore >= 20) {
      horizonFit = 15;
      reasons.push("Moderate volatility compounding suits long-term growth paths.");
    } else {
      horizonFit = 8;
    }
  }

  // 3. GOAL ALIGNMENT (Max 25 points)
  let goalAlignment = 0;
  const activeGoals = profile.goals;
  
  if (activeGoals.length > 0) {
    let totalGoalPoints = 0;
    
    activeGoals.forEach(goal => {
      if (goal === 'wealth') {
        // Growth score
        totalGoalPoints += (instrument.growthScore / 100) * 25;
        if (instrument.growthScore > 75) {
          reasons.push(`High growth potential (Score: ${instrument.growthScore}) supports Wealth Accumulation.`);
        }
      } else if (goal === 'income') {
        // Dividend score
        totalGoalPoints += (instrument.dividendScore / 100) * 25;
        if (instrument.dividendYield && instrument.dividendYield > 2) {
          reasons.push(`High dividend yield of ${instrument.dividendYield}% aligns with your Regular Income goal.`);
        } else if (instrument.dividendScore > 70) {
          reasons.push("Strong track record of cash distributions/dividends.");
        }
      } else if (goal === 'tax') {
        // Tax saving
        if (instrument.taxSaving) {
          totalGoalPoints += 25;
          reasons.push("ELSS Tax Saver Fund qualification allows up to ₹46,800 tax savings under Sec 80C.");
        } else {
          totalGoalPoints += 2; // neutral
        }
      } else if (goal === 'diversification') {
        // Broad market or alternative assets
        if (instrument.sector === 'Precious Metals' || instrument.sector === 'Debt' || instrument.category === 'mutual_fund') {
          totalGoalPoints += 22;
          reasons.push(`Asset type (${instrument.sector}) acts as an excellent diversification hedge.`);
        } else {
          totalGoalPoints += 12;
        }
      }
    });
    
    goalAlignment = totalGoalPoints / activeGoals.length;
  } else {
    goalAlignment = 15; // default neutral
  }

  // 4. DIVERSIFICATION BENEFIT (Max 10 points)
  // Check if sector or category is already heavily represented in holdings
  let diversification = 10;
  if (holdings.length > 0) {
    // Calculate total value of holdings to find weights
    let totalPortfolioVal = 0;
    const sectorValues: Record<string, number> = {};
    
    holdings.forEach(h => {
      const matchingInst = mockInstruments.find(i => i.id === h.instrumentId);
      if (matchingInst) {
        const val = h.quantity * h.currentPrice;
        totalPortfolioVal += val;
        sectorValues[matchingInst.sector] = (sectorValues[matchingInst.sector] || 0) + val;
      }
    });

    if (totalPortfolioVal > 0) {
      const sectorExposurePercent = ((sectorValues[instrument.sector] || 0) / totalPortfolioVal) * 100;
      
      if (sectorExposurePercent > 35) {
        // High concentration in this sector!
        diversification = 2;
        reasons.push(`Note: You have high concentration (${sectorExposurePercent.toFixed(0)}%) in ${instrument.sector}.`);
      } else if (sectorExposurePercent === 0) {
        // Brand new sector exposure
        diversification = 10;
        reasons.push(`Adds brand new sector exposure to ${instrument.sector} for better diversification.`);
      } else {
        diversification = 7;
      }
    }
  }

  // 5. MARKET SIGNALS (Max 15 points)
  let marketSignals = 0;
  const valuationWeight = profile.riskAppetite === 'conservative' ? 0.8 : (profile.riskAppetite === 'balanced' ? 0.5 : 0.2);
  const momentumWeight = 1 - valuationWeight;
  
  const signalsScore = (instrument.valuationScore * valuationWeight) + (instrument.momentumScore * momentumWeight);
  marketSignals = (signalsScore / 100) * 15;
  
  if (momentumWeight > 0.5 && instrument.momentumScore > 80) {
    reasons.push("Strong bullish price trend (Momentum) suits your active strategy.");
  } else if (valuationWeight > 0.5 && instrument.valuationScore > 75) {
    reasons.push(`Attractive valuation metrics (P/E: ${instrument.peRatio || 'N/A'}) provide a safety margin.`);
  }

  // AGGREGATE SCORE (out of 100)
  const totalScore = Math.min(100, Math.round(riskFit + horizonFit + goalAlignment + diversification + marketSignals));

  // CONFIDENCE BAND
  let confidence: 'High' | 'Medium' | 'Low' = 'Medium';
  if (totalScore >= 80) {
    confidence = 'High';
  } else if (totalScore < 50) {
    confidence = 'Low';
  }

  // SUGGESTED ACTION
  let suggestedAction: 'Buy' | 'Accumulate' | 'Watch' | 'Hold' = 'Watch';
  if (totalScore >= 80) {
    suggestedAction = 'Buy';
  } else if (totalScore >= 65) {
    suggestedAction = 'Accumulate';
  } else if (totalScore >= 50) {
    suggestedAction = 'Watch';
  } else {
    suggestedAction = 'Hold';
  }

  // Clean up duplicate reasons if any
  const uniqueReasons = Array.from(new Set(reasons)).slice(0, 3); // top 3 reasons

  return {
    instrument,
    matchScore: totalScore,
    confidence,
    suggestedAction,
    reasons: uniqueReasons,
    factorBreakdown: {
      riskFit: Math.round(riskFit),
      horizonFit: Math.round(horizonFit),
      goalAlignment: Math.round(goalAlignment),
      marketSignals: Math.round(marketSignals),
      diversification: Math.round(diversification)
    }
  };
}

export function getRecommendationsForUser(
  profile: UserProfile,
  holdings: UserPortfolioHolding[]
): RecommendationResult[] {
  return mockInstruments
    .map(inst => evaluateRecommendation(inst, profile, holdings))
    .sort((a, b) => b.matchScore - a.matchScore);
}
