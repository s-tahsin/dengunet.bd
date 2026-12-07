"use client";

import { RISK_META, RISK_LEVELS } from "@/lib/risk";
import type { District, RiskLevel } from "@/lib/types";
import { riskCounts } from "@/lib/data/districts";
import { StatTile } from "@/components/shared/risk";

/** Ranking strip: one tick per district, worst → least dangerous. */
export function RiskStrip({ districts }: { districts: District[] }) {
  const ordered = [...districts].sort((a, b) => b.riskScore - a.riskScore);
  return (
    <div aria-hidden>
      <div className="flex h-7 gap-px overflow-hidden rounded-md">
        {ordered.map((d, i) => (
          <div
            key={d.id}
            className="flex-1 transition-opacity hover:opacity-70"
            style={{ backgroundColor: RISK_META[d.riskLevel].color }}
            title={`${d.name} · ${RISK_META[d.riskLevel].label} · ${d.riskScore}`}
          >
            <span className="sr-only">{`${i + 1} ${d.name}`}</span>
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-muted-foreground">
        <span>Most dangerous</span>
        <span>Least dangerous</span>
      </div>
    </div>
  );
}

/** Four count tiles (very high / high / moderate / low). */
export function RiskCountTiles({ districts }: { districts: District[] }) {
  const counts = riskCounts(districts);
  return (
    <div className="grid grid-cols-4 gap-2">
      {RISK_LEVELS.map((level: RiskLevel) => (
        <StatTile
          key={level}
          value={counts[level]}
          label={RISK_META[level].label}
          color={RISK_META[level].color}
          className="py-2.5"
        />
      ))}
    </div>
  );
}
