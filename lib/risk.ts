/**
 * Risk level system — single source of truth.
 *
 * Colors live here (as hex) AND as CSS variables in app/globals.css
 * (--color-risk-*). Keep the two in sync if you change a color.
 */

import type { District, RiskLevel } from "./types";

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
 * Cut-offs match the Risk Prediction Agent's `levelFromScore` in
 * lib/agents/risk.ts (70/50/30) so the map, admin projections and the agent
 * always agree on what a score means.
 */
export function riskLevelForScore(score: number): RiskLevel {
  if (score >= 70) return "very-high";
  if (score >= 50) return "high";
  if (score >= 30) return "moderate";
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

/** Count districts per risk level (map sidebar tiles, legend). */
export function riskCounts(list: District[]): Record<RiskLevel, number> {
  const counts: Record<RiskLevel, number> = {
    "very-high": 0,
    high: 0,
    moderate: 0,
    low: 0,
  };
  for (const d of list) counts[d.riskLevel] += 1;
  return counts;
}
