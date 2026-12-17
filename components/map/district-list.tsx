"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { RiskBar } from "@/components/shared/risk";
import { ListSkeleton } from "@/components/shared/list-skeleton";
import { RISK_META } from "@/lib/risk";
import type { District } from "@/lib/types";

/** Ranked district list with a search filter (prototype's sidebar list). */
export function DistrictList({
  districts,
  loading,
  selectedId,
  onSelect,
}: {
  districts: District[];
  loading: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const ranked = [...districts].sort((a, b) => b.riskScore - a.riskScore);
    return q ? ranked.filter((d) => d.name.toLowerCase().includes(q)) : ranked;
  }, [districts, query]);

  if (loading) return <ListSkeleton rows={7} />;

  return (
    <div>
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find a district"
          className="pl-9"
          aria-label="Find a district"
        />
      </div>

      <ol className="mt-3 max-h-[60vh] divide-y overflow-y-auto rounded-lg border lg:max-h-none">
        {filtered.length === 0 ? (
          <li className="px-3 py-6 text-center text-sm text-muted-foreground">
            No district matches “{query}”.
          </li>
        ) : (
          filtered.map((d, i) => {
            const meta = RISK_META[d.riskLevel];
            const selected = d.id === selectedId;
            return (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => onSelect(d.id)}
                  className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                    selected ? "bg-risk-moderate/10" : "hover:bg-accent"
                  }`}
                  aria-pressed={selected}
                >
                  <span className="w-5 shrink-0 text-xs tabular-nums text-muted-foreground">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {d.name}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {d.cases7d.toLocaleString()} cases
                    </span>
                  </span>
                  <span className="hidden w-16 shrink-0 sm:block">
                    <RiskBar score={d.riskScore} level={d.riskLevel} />
                  </span>
                  <span
                    className="w-7 shrink-0 text-right text-xs font-bold tabular-nums"
                    style={{ color: meta.color }}
                  >
                    {d.riskScore}
                  </span>
                </button>
              </li>
            );
          })
        )}
      </ol>
    </div>
  );
}
