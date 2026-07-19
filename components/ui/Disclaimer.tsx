import React from "react";
import { AlertTriangle } from "lucide-react";
import { BRAND_NAME, SEBI_REGISTRATION_NO } from "../../lib/config";
import { cn } from "../../lib/theme/utils";

/**
 * Regulatory notice.
 *
 * One component so the wording cannot drift between pages — the disclaimers
 * used to be copy-pasted per page with different claims, and each carried a
 * fabricated SEBI registration number formatted exactly like a real one.
 */
export function Disclaimer({
  variant = "full",
  className,
}: {
  variant?: "full" | "compact";
  className?: string;
}) {
  if (variant === "compact") {
    return (
      <p className={cn("text-[10px] text-slate-400 leading-relaxed", className)}>
        Educational simulator. Orders and cash are simulated; no money moves.
        Not investment advice.
      </p>
    );
  }

  return (
    <div
      className={cn(
        "p-4 bg-white/50 dark:bg-slate-900/30 rounded-2xl border border-slate-200/60 dark:border-slate-700/40 flex items-start gap-3",
        className
      )}
    >
      <AlertTriangle className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
      <div className="text-[10px] text-slate-400 leading-relaxed space-y-1">
        <span className="font-extrabold text-slate-600 dark:text-slate-300 uppercase tracking-wider block">
          Educational simulator — not investment advice
        </span>
        <p>
          Prices, charts and 52-week ranges are live NSE market data. Orders, holdings and
          cash balances are simulated: no money moves and no securities are bought or sold.
        </p>
        <p>
          Match scores rank how an instrument&apos;s observed volatility and price trend line
          up with the profile you entered. They are not a forecast, and past performance does
          not indicate future results.
        </p>
        <p>
          {SEBI_REGISTRATION_NO ? (
            <>SEBI Registration No: {SEBI_REGISTRATION_NO}.</>
          ) : (
            <>
              {BRAND_NAME} is <span className="font-bold">not registered with SEBI</span> as an
              Investment Adviser or Research Analyst. Providing investment recommendations in
              India requires registration under the SEBI (Investment Advisers) Regulations,
              2013 or the SEBI (Research Analysts) Regulations, 2014.
            </>
          )}
        </p>
      </div>
    </div>
  );
}
