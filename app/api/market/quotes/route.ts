import { NextRequest, NextResponse } from "next/server";
import { fetchAllLiveQuotes, type QuoteFetchMode } from "../../../../lib/market/yahoo";

export const dynamic = "force-dynamic";

/**
 * Live NSE quotes.
 * ?mode=fast  → light 1d poll (used every 3s)
 * ?mode=full  → 3mo history + scores (boot / periodic)
 */
export async function GET(req: NextRequest) {
  const modeParam = req.nextUrl.searchParams.get("mode");
  const mode: QuoteFetchMode = modeParam === "full" ? "full" : "fast";

  try {
    const { quotes, errors } = await fetchAllLiveQuotes(mode);

    if (quotes.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          source: "yahoo-finance-nse",
          mode,
          updatedAt: new Date().toISOString(),
          quotes: [],
          errors: errors.length ? errors : ["Unable to reach market data"],
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      source: "yahoo-finance-nse",
      mode,
      updatedAt: new Date().toISOString(),
      quotes,
      errors: errors.length ? errors : undefined,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      {
        ok: false,
        source: "yahoo-finance-nse",
        mode,
        updatedAt: new Date().toISOString(),
        quotes: [],
        errors: [message],
      },
      { status: 500 }
    );
  }
}
