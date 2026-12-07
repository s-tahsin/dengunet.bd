"use client";

import Link from "next/link";
import { ArrowLeft, Phone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { CallButton } from "@/components/shared/call-button";
import { cn } from "@/lib/utils";
import { RISK_META } from "@/lib/risk";
import type { District, Hospital } from "@/lib/types";

/** National numbers shown in every district's "Call for help" block. */
const HELP_NUMBERS = [
  { label: "National emergency (police, fire, ambulance)", number: "999" },
  { label: "Shastho Batayon health helpline", number: "16263" },
];

/** Sidebar panel for a selected district (prototype slide 11). */
export function DistrictDetail({
  district,
  hospitals,
  onBack,
}: {
  district: District;
  hospitals: Hospital[];
  onBack: () => void;
}) {
  const meta = RISK_META[district.riskLevel];
  const bedsPct = Math.round(district.bedsFreePct * 100);

  return (
    <div className="animate-rise-in">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-brand hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden />
        All districts
      </button>

      <div className="mt-2 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">{district.name}</h2>
          <p className="text-sm text-muted-foreground">{district.division} division</p>
        </div>
        <span
          className="rounded-full px-3 py-1 text-sm font-semibold"
          style={{ backgroundColor: meta.color, color: meta.foreground }}
        >
          {meta.label}
        </span>
      </div>

      {/* Risk agent explanation */}
      <div className="mt-4 rounded-lg border bg-muted/50 p-3 text-sm leading-relaxed">
        <span className="font-semibold">Risk agent:</span> score{" "}
        <strong>{district.riskScore}/100</strong> because {district.riskReasons.join(", ")}.
      </div>

      {/* Headline stats */}
      <div className="mt-4 grid grid-cols-3 divide-x rounded-lg border text-center">
        <div className="px-2 py-3">
          <div className="text-xl font-bold tabular-nums">
            {district.cases7d.toLocaleString()}
          </div>
          <div className="text-xs text-muted-foreground">Cases, 7 days</div>
        </div>
        <div className="px-2 py-3">
          <div
            className={cn(
              "text-xl font-bold tabular-nums",
              district.changePct >= 0 ? "text-emergency" : "text-risk-low",
            )}
          >
            {district.changePct >= 0 ? "+" : ""}
            {district.changePct}%
          </div>
          <div className="text-xs text-muted-foreground">vs last week</div>
        </div>
        <div className="px-2 py-3">
          <div className="text-xl font-bold tabular-nums">
            {district.bedsFree}/{district.bedsTotal}
          </div>
          <div className="text-xs text-muted-foreground">Beds free</div>
        </div>
      </div>

      {/* 7-day forecast */}
      <section className="mt-6">
        <h3 className="mb-2 text-sm font-semibold">Next 7 days</h3>
        <div className="grid grid-cols-7 gap-1">
          {district.forecast.map((f) => {
            const m = RISK_META[f.level];
            return (
              <div
                key={f.day}
                className="rounded-md py-2 text-center text-white"
                style={{ backgroundColor: m.color, color: m.foreground }}
                title={`${m.label} · score ${f.score}`}
              >
                <div className="text-[11px] font-medium opacity-90">{f.day}</div>
                <div className="text-xs font-bold tabular-nums">{f.score}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Hospitals */}
      <section className="mt-6">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-semibold">Hospitals</h3>
          <Link
            href="/hospitals"
            className="text-xs font-medium text-primary-brand hover:underline"
          >
            Find the best hospital →
          </Link>
        </div>
        {hospitals.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No hospitals recorded for this district yet.
          </p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {hospitals.slice(0, 4).map((h) => (
              <li
                key={h.id}
                className="flex items-center justify-between gap-2 px-3 py-2.5"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{h.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {h.bedsFree} beds free
                    {h.icuTotal > 0 ? ` · ICU ${h.icuFree}/${h.icuTotal}` : ""}
                  </span>
                </span>
                <CallButton number={h.phone} label="Call" />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Call for help */}
      <section className="mt-6">
        <h3 className="mb-2 text-sm font-semibold">Call for help</h3>
        <ul className="divide-y rounded-lg border">
          {HELP_NUMBERS.map((n) => (
            <li
              key={n.number}
              className="flex items-center justify-between gap-2 px-3 py-2.5"
            >
              <span className="text-sm">{n.label}</span>
              <CallButton number={n.number} variant="solid" label={`Call ${n.number}`} />
            </li>
          ))}
          <li className="flex items-center justify-between gap-2 px-3 py-2.5">
            <span className="text-sm">Dengue warning signs — when to go now</span>
            <Link
              href="/emergency"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              <Phone className="size-3.5" aria-hidden />
              Open
            </Link>
          </li>
        </ul>
      </section>

      {/* Medicine stock hint */}
      <section className="mt-6 mb-4">
        <h3 className="mb-2 text-sm font-semibold">Medicine stock</h3>
        <Link
          href="/medicine"
          className={cn(
            buttonVariants({ variant: "outline" }),
            "w-full justify-between",
          )}
        >
          Check pharmacies in {district.name}
          <Badge variant="secondary">{bedsPct}% beds free</Badge>
        </Link>
      </section>
    </div>
  );
}
