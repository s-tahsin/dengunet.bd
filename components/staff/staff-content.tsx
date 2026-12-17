"use client";

/**
 * Hospital staff portal: bed updates (saved through the API under RLS),
 * incoming referrals from the Hospital agent, district stats and the feed.
 */

import { useState } from "react";
import AgentFeed from "@/components/agents/agent-feed";
import { SignInFirst } from "@/components/auth/auth-card";
import { RiskBadge } from "@/components/shared/risk";
import { Button } from "@/components/ui/button";
import { useApp, type BedSaveResult } from "@/lib/store";
import type { Hospital } from "@/lib/types";

// Sample referrals the hospital agent would send this hospital (no personal data).
const REFERRALS = [
  { id: "r1", from: "Mirpur", severity: "Warning signs", note: "Fever day 4, stomach pain", eta: "20 min" },
  { id: "r2", from: "Jatrabari", severity: "Severe", note: "Bleeding gums, very tired; needs ICU check", eta: "35 min" },
  { id: "r3", from: "Badda", severity: "Warning signs", note: "Vomiting, can't keep fluids down", eta: "15 min" },
];

function Stepper({
  label,
  value,
  max,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  onChange: (v: number) => void;
}) {
  const set = (v: number) => onChange(Math.max(0, Math.min(max, v)));
  return (
    <div>
      <div className="text-sm font-medium">{label}</div>
      <div className="mt-1.5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => set(value - 1)}
          aria-label={`One fewer: ${label}`}
          className="size-10 rounded-lg border text-xl hover:bg-accent"
        >
          −
        </button>
        <input
          type="number"
          min={0}
          max={max}
          value={value}
          onChange={(e) => set(Number(e.target.value))}
          aria-label={label}
          className="h-10 w-20 rounded-lg border text-center text-lg font-semibold tabular-nums outline-none focus:border-primary-brand"
        />
        <button
          type="button"
          onClick={() => set(value + 1)}
          aria-label={`One more: ${label}`}
          className="size-10 rounded-lg border text-xl hover:bg-accent"
        >
          +
        </button>
        <span className="text-sm text-muted-foreground">of {max}</span>
      </div>
    </div>
  );
}

const SAVE_MESSAGE: Record<BedSaveResult, string> = {
  saved: "Saved to the database",
  "not-allowed":
    "Shown on the map, but not saved to the database (sign in with an approved staff account to save)",
  offline: "Shown on the map, but the database couldn't be reached. Try again later",
};

/** Bed update form for one hospital. */
function BedForm({ h }: { h: Hospital }) {
  const { updateHospital } = useApp();
  const [beds, setBeds] = useState(h.bedsFree);
  const [icu, setIcu] = useState(h.icuFree);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const changed = beds !== h.bedsFree || icu !== h.icuFree;

  return (
    <section className="rounded-xl border bg-card p-5">
      <h2 className="text-lg font-bold">Update free beds</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        The public map and the hospital agent use these numbers. Update them at
        least twice a day.
      </p>
      <form
        className="mt-4 flex flex-col gap-5"
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          const result = await updateHospital(h.id, beds, icu);
          const time = new Date().toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
          });
          setStatus(`${SAVE_MESSAGE[result]} · ${time}`);
          setSaving(false);
        }}
      >
        <div className="flex flex-wrap gap-8">
          <Stepper
            label="Free dengue beds"
            value={beds}
            max={h.bedsTotal}
            onChange={setBeds}
          />
          {h.icuTotal > 0 && (
            <Stepper
              label="Free ICU beds"
              value={icu}
              max={h.icuTotal}
              onChange={setIcu}
            />
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="submit"
            disabled={!changed || saving}
            className="bg-primary-brand text-primary-brand-foreground hover:bg-primary-brand/90"
          >
            {saving ? "Saving…" : "Save bed numbers"}
          </Button>
          <span role="status" className="text-sm text-muted-foreground">
            {changed ? "Not saved yet" : (status ?? "Up to date")}
          </span>
        </div>
      </form>
    </section>
  );
}

export function StaffContent() {
  const { user, hospitals, districts, risk, authReady } = useApp();
  const [decisions, setDecisions] = useState<Record<string, "accepted" | "declined">>({});

  if (!authReady) {
    return (
      <p className="p-10 text-center text-sm text-muted-foreground">Loading…</p>
    );
  }
  if (!user || user.role !== "hospital") {
    return <SignInFirst what="the hospital staff portal" />;
  }

  const h = hospitals.find((x) => x.id === user.hospitalId);
  if (!h) {
    return (
      <div className="mx-auto w-full max-w-2xl px-5 py-16 text-center">
        <h1 className="text-2xl font-bold">No hospital linked to this account yet</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          An admin needs to approve your staff account and link it to your
          hospital.
        </p>
      </div>
    );
  }
  const d = districts.find((x) => x.id === h.district);
  const dRisk = d ? risk[d.id] : undefined;

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-5">
        <div>
          <p className="text-sm font-medium text-primary-brand">
            Hospital staff portal
          </p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{h.name}</h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            {d?.name} · signed in as {user.name}
            {d?.riskLevel ? <RiskBadge level={d.riskLevel} /> : null}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="flex flex-col gap-8">
          <BedForm key={h.id} h={h} />

          <section>
            <h2 className="text-lg font-bold">
              Patients the hospital agent is sending you
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Accept if you can take them. If not, the agent suggests the next
              hospital.
            </p>
            <ul className="mt-3 flex flex-col gap-2">
              {REFERRALS.map((p) => {
                const dec = decisions[p.id];
                return (
                  <li
                    key={p.id}
                    className="grid gap-3 rounded-lg border bg-card p-4 sm:grid-cols-[1fr_auto] sm:items-center"
                  >
                    <div>
                      <div className="text-sm font-medium">
                        From {p.from} ·{" "}
                        <span
                          className={
                            p.severity === "Severe"
                              ? "text-risk-very-high"
                              : "text-risk-high"
                          }
                        >
                          {p.severity}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {p.note} · arriving in about {p.eta}
                      </div>
                    </div>
                    {dec ? (
                      <span
                        className={`justify-self-start rounded-full px-2.5 py-1 text-xs font-semibold sm:justify-self-end ${
                          dec === "accepted"
                            ? "bg-risk-low/15 text-primary-brand"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {dec === "accepted" ? "Accepted" : "Sent to next hospital"}
                      </span>
                    ) : (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() =>
                            setDecisions((x) => ({ ...x, [p.id]: "accepted" }))
                          }
                          className="bg-primary-brand text-primary-brand-foreground hover:bg-primary-brand/90"
                        >
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setDecisions((x) => ({ ...x, [p.id]: "declined" }))
                          }
                        >
                          Can&apos;t take
                        </Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <aside className="flex flex-col gap-6 self-start">
          {d ? (
            <section className="rounded-xl border bg-card p-5">
              <h2 className="text-base font-bold">{d.name} today</h2>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-muted-foreground">Cases, 7 days</dt>
                  <dd className="text-2xl font-semibold tabular-nums">
                    {d.cases7d.toLocaleString()}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">District beds free</dt>
                  <dd className="text-2xl font-semibold tabular-nums">
                    {d.bedsFree}/{d.bedsTotal}
                  </dd>
                </div>
              </dl>
              {dRisk ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  Risk score {dRisk.score}/100 — {dRisk.reasons[0]}
                </p>
              ) : null}
            </section>
          ) : null}

          <section className="rounded-xl border bg-card p-5">
            <h2 className="text-base font-bold">Recent activity</h2>
            <div className="mt-3">
              <AgentFeed limit={5} />
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
