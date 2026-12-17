"use client";

/**
 * Hospital finder (AI feature 2): rank hospitals by free beds, ICU space,
 * distance and load. The ranking function is intentionally pure and exported
 * so the Hospital Allocation Agent can reuse it later.
 */

import { useMemo, useState } from "react";
import { Hospital as HospitalIcon, Sparkles } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CallButton } from "@/components/shared/call-button";
import { ListSkeleton } from "@/components/shared/list-skeleton";
import { cn } from "@/lib/utils";
import { useDistricts, useHospitals } from "@/hooks/use-dengue-data";
import type { Hospital } from "@/lib/types";

export type Severity = "mild" | "warning" | "severe";

const SEVERITIES: { value: Severity; label: string; hint: string }[] = [
  { value: "mild", label: "Fever, no warning signs", hint: "Can drink fluids, no bleeding" },
  { value: "warning", label: "Warning signs", hint: "Stomach pain, vomiting, bleeding gums, very tired" },
  { value: "severe", label: "Severe", hint: "Fainting, heavy bleeding, breathing trouble" },
];

/**
 * Ranking: free beds + ICU weighted by severity, penalised by distance and
 * crowding. Higher is better. Pure — safe to unit-test (Vitest) or call from
 * an agent.
 */
export function rankHospitals(
  hospitals: Hospital[],
  severity: Severity,
  needsIcu: boolean,
): Hospital[] {
  const icuWeight = needsIcu || severity === "severe" ? 3 : 1;
  const severityBoost = severity === "severe" ? 1.5 : severity === "warning" ? 1.2 : 1;

  return [...hospitals]
    .map((h) => {
      const load = h.bedsTotal > 0 ? h.bedsFree / h.bedsTotal : 0;
      const icuLoad = h.icuTotal > 0 ? h.icuFree / h.icuTotal : 0;
      const score =
        (load * 60 + icuLoad * 30 * icuWeight + Math.min(h.bedsFree, 60)) * severityBoost -
        h.distanceKm * 0.4;
      return { h, score };
    })
    .sort((a, b) => b.score - a.score)
    .map((x) => x.h);
}

/** Small capacity bar: beds free of total. */
function CapacityBar({
  bedsFree,
  bedsTotal,
  icuFree,
  icuTotal,
}: Hospital) {
  const pct = bedsTotal > 0 ? (bedsFree / bedsTotal) * 100 : 0;
  return (
    <div className="w-32 shrink-0 text-right">
      <div className="text-xs font-semibold tabular-nums">{bedsFree} beds free</div>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-risk-low transition-[width] duration-500"
          style={{ width: `${Math.max(3, pct)}%` }}
        />
      </div>
      <div className="mt-1 text-[11px] text-muted-foreground">
        of {bedsTotal}
        {icuTotal > 0 ? ` · ICU ${icuFree} of ${icuTotal} free` : " · No ICU"}
      </div>
    </div>
  );
}

export function HospitalFinder() {
  const { data: districts } = useDistricts();
  const { data: hospitals, loading } = useHospitals();

  const [district, setDistrict] = useState("all");
  const [severity, setSeverity] = useState<Severity>("severe");
  const [needsIcu, setNeedsIcu] = useState(false);
  const [suggested, setSuggested] = useState(false);

  const scoped = useMemo(() => {
    if (!hospitals) return [];
    return district === "all"
      ? hospitals
      : hospitals.filter((h) => h.district === district);
  }, [hospitals, district]);

  const ranked = useMemo(
    () => rankHospitals(scoped, severity, needsIcu),
    [scoped, severity, needsIcu],
  );

  const [best, ...backups] = ranked;

  // District select values are slugs; show display names everywhere.
  const districtName = (slug: string) =>
    districts?.find((d) => d.id === slug)?.name ?? slug;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[22rem_1fr]">
      {/* Finder card */}
      <section className="rounded-xl border-2 border-primary-brand/30 bg-card p-5 lg:sticky lg:top-20">
        <h2 className="text-lg font-bold">Find the right hospital</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Ranks hospitals by free beds, ICU space, distance and how crowded
          they are.
        </p>

        <div className="mt-5 space-y-4">
          <div>
            <Label htmlFor="patient-district">Patient is in</Label>
            <Select
              value={district}
              onValueChange={(v) => setDistrict(v ?? "all")}
              items={{
                all: "Anywhere in Bangladesh",
                ...(districts ?? []).reduce<Record<string, string>>(
                  (acc, d) => {
                    acc[d.id] = d.name;
                    return acc;
                  },
                  {},
                ),
              }}
            >
              <SelectTrigger id="patient-district" className="mt-1.5">
                <SelectValue placeholder="Anywhere" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Anywhere in Bangladesh</SelectItem>
                {districts?.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <fieldset>
            <legend className="text-sm font-medium">How unwell?</legend>
            <div className="mt-1.5 space-y-2">
              {SEVERITIES.map((s) => (
                <label
                  key={s.value}
                  className={cn(
                    "flex cursor-pointer gap-2.5 rounded-lg border p-3 transition-colors",
                    severity === s.value
                      ? "border-primary-brand bg-risk-low/8"
                      : "hover:bg-accent",
                  )}
                >
                  <input
                    type="radio"
                    name="severity"
                    value={s.value}
                    checked={severity === s.value}
                    onChange={() => setSeverity(s.value)}
                    className="mt-0.5 size-4 accent-[var(--color-primary-brand)]"
                  />
                  <span>
                    <span className="block text-sm font-medium">{s.label}</span>
                    <span className="block text-xs text-muted-foreground">
                      {s.hint}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={needsIcu}
              onChange={(e) => setNeedsIcu(e.target.checked)}
              className="size-4 accent-[var(--color-primary-brand)]"
            />
            Doctor says the patient needs an ICU bed
          </label>

          <Button
            onClick={() => setSuggested(true)}
            className="w-full bg-primary-brand text-primary-brand-foreground hover:bg-primary-brand/90"
            size="lg"
          >
            <Sparkles className="size-4" aria-hidden />
            Suggest hospitals
          </Button>
        </div>

        {/* Results */}
        {suggested && best ? (
          <div className="mt-5 animate-rise-in border-t pt-4">
            <p className="text-xs font-medium text-muted-foreground">
              Best choice
            </p>
            <p className="mt-1 font-semibold">{best.name}</p>
            <p className="text-xs text-muted-foreground">
              {best.bedsFree} dengue beds free ·{" "}
              {best.icuTotal > 0
                ? `has an ICU with ${best.icuFree} free`
                : "no ICU"}
              {" · "}
              {best.distanceKm.toFixed(1)} km away
            </p>
            <CallButton number={best.phone} className="mt-2" />

            {backups.slice(0, 2).map((b, i) => (
              <div key={b.id} className="mt-3 border-t pt-3">
                <p className="text-xs font-medium text-muted-foreground">
                  Backup {i + 1}
                </p>
                <p className="mt-1 text-sm font-semibold">{b.name}</p>
                <p className="text-xs text-muted-foreground">
                  {b.bedsFree} beds free · {b.distanceKm.toFixed(1)} km away
                </p>
                <CallButton number={b.phone} className="mt-1.5" />
              </div>
            ))}
          </div>
        ) : null}
      </section>

      {/* Hospital list */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">
            {district === "all"
              ? "All hospitals"
              : `Hospitals in ${districtName(district)}`}
          </h2>
          <span className="text-sm text-muted-foreground">
            {loading ? "loading…" : `${ranked.length} found`}
          </span>
        </div>

        {loading ? (
          <ListSkeleton rows={7} />
        ) : (
          <ul className="divide-y rounded-lg border bg-card">
            {ranked.map((h) => (
              <li
                key={h.id}
                className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-accent/50"
              >
                <HospitalIcon
                  className="hidden size-5 shrink-0 text-risk-low sm:block"
                  aria-hidden
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-semibold">
                      {h.name}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {districtName(h.district)} · {h.type}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {h.distanceKm.toFixed(1)} km away
                  </div>
                </div>
                <CapacityBar {...h} />
                <a
                  href={`tel:${h.phone.replace(/[^0-9+]/g, "")}`}
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                  Call
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
