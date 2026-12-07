import { cn } from "@/lib/utils";
import { RISK_META } from "@/lib/risk";
import type { RiskLevel } from "@/lib/types";

/** Colored pill for a risk level ("Very high", "High", …). */
export function RiskBadge({
  level,
  className,
}: {
  level: RiskLevel;
  className?: string;
}) {
  const meta = RISK_META[level];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        className,
      )}
      style={{ backgroundColor: meta.color, color: meta.foreground }}
    >
      {meta.label}
    </span>
  );
}

/** Horizontal score bar (district rank rows, hospital load bars). */
export function RiskBar({
  score,
  level,
  className,
}: {
  score: number;
  level: RiskLevel;
  className?: string;
}) {
  return (
    <div
      className={cn("h-1.5 w-full rounded-full bg-muted", className)}
      role="presentation"
    >
      <div
        className="h-full rounded-full transition-[width] duration-500 ease-out"
        style={{
          width: `${Math.max(4, Math.min(100, score))}%`,
          backgroundColor: RISK_META[level].color,
        }}
      />
    </div>
  );
}

/** Big number + label tile (stat tiles on the map sidebar). */
export function StatTile({
  value,
  label,
  color,
  className,
}: {
  value: number | string;
  label: string;
  color?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-0.5 rounded-lg border bg-card px-2 py-3 text-center",
        className,
      )}
    >
      <span
        className="text-2xl leading-none font-bold tabular-nums"
        style={color ? { color } : undefined}
      >
        {value}
      </span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}
