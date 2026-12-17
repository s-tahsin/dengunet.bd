"use client";

/** Emergency page content: national numbers, ambulances by district, warning signs. */

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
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
import { getAmbulances } from "@/lib/api";
import { useApp } from "@/lib/store";
import type { Ambulance } from "@/lib/types";

const NATIONAL = [
  {
    number: "999",
    title: "National emergency",
    body: "Ambulance, police and fire service. Free, 24 hours.",
    primary: true,
  },
  {
    number: "16263",
    title: "Shastho Batayon",
    body: "Government health helpline. Talk to a doctor about dengue symptoms.",
    primary: false,
  },
  {
    number: "333",
    title: "National helpline",
    body: "Government information and services.",
    primary: false,
  },
];

const WARNING_SIGNS = [
  "Severe stomach pain",
  "Vomiting again and again",
  "Bleeding from gums or nose",
  "Blood in vomit or stool",
  "Fast breathing",
  "Feeling very tired or restless",
];

export function EmergencyContent() {
  const { districts, ambulances: allAmbulances } = useApp();

  // District slugs that have ambulance entries, with display names for labels.
  const ambulanceDistricts = useMemo(
    () => [...new Set(allAmbulances.map((a) => a.district))].sort(),
    [allAmbulances],
  );
  const nameOf = (slug: string) =>
    districts.find((d) => d.id === slug)?.name ?? slug;

  const [district, setDistrict] = useState<string>(
    ambulanceDistricts.includes("dhaka")
      ? "dhaka"
      : (ambulanceDistricts[0] ?? "dhaka"),
  );
  // Store the district the result belongs to, so `loading` is derived
  // (no setState directly inside the effect).
  const [result, setResult] = useState<{
    district: string;
    list: Ambulance[];
  } | null>(null);

  useEffect(() => {
    let alive = true;
    getAmbulances(district).then((list) => {
      if (alive) setResult({ district, list });
    });
    return () => {
      alive = false;
    };
  }, [district]);

  const loading = result?.district !== district;
  const ambulances = loading ? [] : (result?.list ?? []);

  return (
    <div className="mx-auto grid max-w-6xl items-start gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[1fr_22rem]">
      <div>
        {/* National numbers */}
        <h2 className="text-lg font-bold">National numbers</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {NATIONAL.map((n) => (
            <a
              key={n.number}
              href={`tel:${n.number}`}
              className={`rounded-xl border p-4 transition-shadow hover:shadow-md ${
                n.primary
                  ? "border-emergency bg-emergency text-white"
                  : "bg-card"
              }`}
            >
              <div
                className={`text-3xl font-bold tabular-nums ${
                  n.primary ? "text-white" : "text-foreground"
                }`}
              >
                {n.number}
              </div>
              <div
                className={`mt-1 text-sm font-semibold ${
                  n.primary ? "text-white" : "text-foreground"
                }`}
              >
                {n.title}
              </div>
              <div
                className={`mt-1 text-xs leading-relaxed ${
                  n.primary ? "text-white/85" : "text-muted-foreground"
                }`}
              >
                {n.body}
              </div>
            </a>
          ))}
        </div>

        {/* Ambulances */}
        <h2 className="mt-8 text-lg font-bold">Ambulances near you</h2>
        <div className="mt-3 max-w-sm">
          <Label htmlFor="ambulance-district">District</Label>
          <Select
            value={district}
            onValueChange={(v) => v && setDistrict(v)}
            items={Object.fromEntries(
              ambulanceDistricts.map((d) => [d, nameOf(d)]),
            )}
          >
            <SelectTrigger id="ambulance-district" className="mt-1.5">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ambulanceDistricts.map((d) => (
                <SelectItem key={d} value={d}>
                  {nameOf(d)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="mt-3 rounded-lg border bg-card">
          {loading ? (
            <div className="p-4">
              <ListSkeleton rows={2} />
            </div>
          ) : (
            <ul className="divide-y">
              {ambulances.map((a) => (
                <li
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <span className="text-sm">
                    {a.name} · {a.hours}
                  </span>
                  <CallButton number={a.phone} />
                </li>
              ))}
              <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <span className="text-sm">
                  No answer? Call 999 for the nearest ambulance to{" "}
                  {nameOf(district)}
                </span>
                <CallButton number="999" variant="solid" />
              </li>
            </ul>
          )}
        </div>
      </div>

      {/* Warning signs */}
      <aside className="rounded-xl border bg-card p-5">
        <h2 className="flex items-center gap-2 text-base font-bold">
          <AlertTriangle className="size-5 text-emergency" aria-hidden />
          Go to hospital now if you see
        </h2>
        <ul className="mt-3 space-y-2.5">
          {WARNING_SIGNS.map((sign) => (
            <li key={sign} className="flex items-start gap-2 text-sm">
              <span className="mt-1.5 size-2 shrink-0 rounded-full bg-emergency" />
              {sign}
            </li>
          ))}
        </ul>
        <p className="mt-4 border-t pt-3 text-xs leading-relaxed text-muted-foreground">
          These signs often appear when the fever goes down, around day 3 to 7.
          Keep drinking fluids, and do not take painkillers other than
          paracetamol unless a doctor says so.
        </p>
      </aside>
    </div>
  );
}
