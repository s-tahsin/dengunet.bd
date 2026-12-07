"use client";

import { RISK_LEVELS, RISK_META } from "@/lib/risk";
import { riskCounts } from "@/lib/data/districts";
import { cn } from "@/lib/utils";
import type { District } from "@/lib/types";

/** Floating legend card (bottom-left of the map, as in the prototype). */
export function MapLegend({
  districts,
  className,
}: {
  districts: District[];
  className?: string;
}) {
  const counts = riskCounts(districts);
  return (
    <div
      className={cn(
        "w-44 rounded-lg border bg-card/95 p-3 shadow-sm backdrop-blur",
        className,
      )}
    >
      <h2 className="mb-2 text-sm font-semibold">Dengue risk</h2>
      <ul className="space-y-1.5">
        {RISK_LEVELS.map((level) => (
          <li key={level} className="flex items-center gap-2 text-xs">
            <span
              className="size-3 rounded-sm"
              style={{ backgroundColor: RISK_META[level].color }}
            />
            <span className="flex-1">{RISK_META[level].label}</span>
            <span className="font-semibold tabular-nums">{counts[level]}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 border-t pt-2 text-[10px] leading-relaxed text-muted-foreground">
        Prototype · sample data
      </p>
    </div>
  );
}
