import { RISK_META } from "@/lib/risk";
import type { RiskLevel } from "@/lib/types";

/**
 * Decorative, dependency-free map preview for the hero — a stylised
 * arrangement of district tiles colored by risk. The real Leaflet map
 * lives in components/map/ on /map.
 */

interface Tile {
  x: number;
  y: number;
  w: number;
  h: number;
  level: RiskLevel;
}

/** Rough north→south arrangement of risk across Bangladesh. */
const TILES: Tile[] = [
  // north strip (Rangpur/Sylhet — mostly low)
  { x: 0, y: 0, w: 3, h: 2, level: "low" },
  { x: 3, y: 0, w: 2, h: 2, level: "moderate" },
  { x: 5, y: 0, w: 3, h: 2, level: "low" },
  // upper mid
  { x: 0, y: 2, w: 2, h: 2, level: "moderate" },
  { x: 2, y: 2, w: 3, h: 2, level: "moderate" },
  { x: 5, y: 2, w: 3, h: 2, level: "high" },
  // centre (Dhaka belt — hot)
  { x: 0, y: 4, w: 2, h: 2, level: "high" },
  { x: 2, y: 4, w: 3, h: 2, level: "very-high" },
  { x: 5, y: 4, w: 3, h: 2, level: "high" },
  // lower mid
  { x: 0, y: 6, w: 3, h: 2, level: "moderate" },
  { x: 3, y: 6, w: 2, h: 2, level: "high" },
  { x: 5, y: 6, w: 3, h: 2, level: "moderate" },
  // south (coast — mixed)
  { x: 0, y: 8, w: 2, h: 2, level: "low" },
  { x: 2, y: 8, w: 3, h: 2, level: "high" },
  { x: 5, y: 8, w: 3, h: 2, level: "very-high" },
];

const ORDER: RiskLevel[] = ["low", "moderate", "high", "very-high"];

export function HeroMapPreview() {
  return (
    <figure className="relative rounded-2xl border bg-card p-4 shadow-xl shadow-risk-very-high/5">
      <figcaption className="mb-3 flex items-center justify-between">
        <span className="text-sm font-semibold">Dengue risk in Bangladesh</span>
        <span className="text-xs text-muted-foreground">live</span>
      </figcaption>

      <div
        className="grid aspect-[4/3] grid-cols-8 grid-rows-10 gap-1"
        aria-hidden
      >
        {TILES.map((t, i) => (
          <div
            key={i}
            className="rounded transition-transform duration-200 hover:scale-[1.06]"
            style={{
              gridColumn: `${t.x + 1} / span ${t.w}`,
              gridRow: `${t.y + 1} / span ${t.h}`,
              backgroundColor: RISK_META[t.level].mapFill,
              opacity: 0.92,
            }}
          />
        ))}
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
        {ORDER.map((l) => (
          <li key={l} className="flex items-center gap-1.5 text-xs">
            <span
              className="size-2.5 rounded-sm"
              style={{ backgroundColor: RISK_META[l].color }}
            />
            {RISK_META[l].label}
          </li>
        ))}
      </ul>
    </figure>
  );
}
