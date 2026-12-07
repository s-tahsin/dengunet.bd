/**
 * Risk level system — single source of truth.
 *
 * Colors live here (as hex) AND as CSS variables in app/globals.css
 * (--color-risk-*). Keep the two in sync if you change a color.
 */

import type { RiskLevel } from "./types";

export interface RiskMeta {
  level: RiskLevel;
  label: string;
  /** Solid color for badges, bars, map fills. */
  color: string;
  /** Foreground text color that reads well on `color`. */
  foreground: string;
  /** Map fill color (slightly translucent so borders show). */
  mapFill: string;
}

export const RISK_LEVELS: RiskLevel[] = [
  "very-high",
  "high",
  "moderate",
  "low",
];

export const RISK_META: Record<RiskLevel, RiskMeta> = {
  "very-high": {
    level: "very-high",
    label: "Very high",
    color: "#c1272d",
    foreground: "#ffffff",
    mapFill: "#c1272d",
  },
  high: {
    level: "high",
    label: "High",
    color: "#e8590c",
    foreground: "#ffffff",
    mapFill: "#e8590c",
  },
  moderate: {
    level: "moderate",
    label: "Moderate",
    color: "#e8b923",
    foreground: "#3d2e00",
    mapFill: "#e8b923",
  },
  low: {
    level: "low",
    label: "Low",
    color: "#2f9e44",
    foreground: "#ffffff",
    mapFill: "#2f9e44",
  },
};

export function riskMeta(level: RiskLevel): RiskMeta {
  return RISK_META[level];
}

/** Classify a 0–100 score into a risk level.
 *
 * Thresholds are tuned to the sample data distribution in lib/data/districts.ts
 * so the map shows a balanced spread (≈6 very-high / 17 high / 22 moderate /
 * 19 low) instead of everything piling into one bucket. If the backend serves
 * differently-distributed scores, revisit these cut-offs.
 */
export function riskLevelForScore(score: number): RiskLevel {
  if (score >= 77) return "very-high";
  if (score >= 51) return "high";
  if (score >= 43) return "moderate";
  return "low";
}

/** The prototype's ranking strip: one tick per district, worst → best. */
export function stripGradient(levels: RiskLevel[]): string {
  if (levels.length === 0) return "transparent";
  const stops = levels.map((l, i) => {
    const pct = (i / Math.max(levels.length - 1, 1)) * 100;
    return `${RISK_META[l].color} ${pct.toFixed(1)}%`;
  });
  return `repeating-linear-gradient(90deg, ${stops.join(", ")})`;
}
