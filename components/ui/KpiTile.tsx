"use client";

import React, { useEffect, useRef, useState } from "react";
import { GlassCard } from "./GlassCard";
import { DeltaChip } from "./DeltaChip";
import { EMPTY } from "../../lib/format";

interface KpiTileProps {
  label: string;
  /** Undefined renders as "—" rather than as zero. */
  value: number | undefined;
  deltaPercent?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  /** Qualifier for the delta, e.g. "today". */
  deltaLabel?: string;
  footnote?: string;
  className?: string;
}

const ANIMATION_MS = 600;
const FRAME_MS = 16;

/**
 * Animated number.
 *
 * Counts from the previously displayed value to the new one. It used to
 * restart from zero on every change, so with live prices refreshing the
 * portfolio total it spent most of its life racing up from ₹0 — the figure was
 * almost never readable, and briefly showed a wrong number every tick.
 */
export function CountUp({
  value,
  prefix = "",
  suffix = "",
  decimals = 2,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
}) {
  const [displayed, setDisplayed] = useState(value);
  const fromRef = useRef(value);

  useEffect(() => {
    const from = fromRef.current;
    const to = value;
    if (from === to) return;

    // A large jump is usually a data load rather than a price tick; snap to it.
    if (from === 0 || Math.abs(to - from) / Math.max(Math.abs(from), 1) > 0.5) {
      fromRef.current = to;
      setDisplayed(to);
      return;
    }

    const start = performance.now();
    let frame = 0;

    const tick = () => {
      const progress = Math.min(1, (performance.now() - start) / ANIMATION_MS);
      const eased = progress * (2 - progress); // ease-out quad
      const next = from + (to - from) * eased;
      setDisplayed(next);

      if (progress < 1) {
        frame = window.setTimeout(tick, FRAME_MS);
      } else {
        fromRef.current = to;
      }
    };

    tick();
    return () => {
      window.clearTimeout(frame);
      fromRef.current = to;
    };
  }, [value]);

  return (
    <span className="font-mono">
      {prefix}
      {displayed.toLocaleString("en-IN", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  );
}

export function KpiTile({
  label,
  value,
  deltaPercent,
  prefix = "",
  suffix = "",
  decimals = 2,
  deltaLabel = "today",
  footnote,
  className,
}: KpiTileProps) {
  const known = value !== undefined && Number.isFinite(value);

  return (
    <GlassCard className={className}>
      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-wider uppercase">
        {label}
      </span>
      <h3 className="text-2xl font-bold font-display text-slate-900 dark:text-white mt-1 leading-none">
        {known ? (
          <CountUp value={value!} prefix={prefix} suffix={suffix} decimals={decimals} />
        ) : (
          <span className="font-mono text-slate-300 dark:text-slate-600">{EMPTY}</span>
        )}
      </h3>
      <div className="mt-2 flex items-center gap-1.5">
        <DeltaChip value={deltaPercent} />
        <span className="text-xs text-slate-400 font-medium">{deltaLabel}</span>
      </div>
      {footnote && (
        <span className="text-[10px] text-slate-400 font-medium block mt-2">{footnote}</span>
      )}
    </GlassCard>
  );
}
