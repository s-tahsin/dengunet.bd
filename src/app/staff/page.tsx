"use client";

import { useState } from "react";
import { useApp, type BedSaveResult } from "@/lib/store";
import type { Hospital } from "@/types";
import { RiskBadge } from "@/components/Risk";
import SignInFirst from "@/components/SignInFirst";
import AgentFeed from "@/components/AgentFeed";

// Sample referrals the hospital agent would send this hospital (no personal data).
const REFERRALS = [
  { id: "r1", from: "Mirpur", severity: "Warning signs", note: "Fever day 4, stomach pain", eta: "20 min" },
  { id: "r2", from: "Jatrabari", severity: "Severe", note: "Bleeding gums, very tired; needs ICU check", eta: "35 min" },
  { id: "r3", from: "Badda", severity: "Warning signs", note: "Vomiting, can’t keep fluids down", eta: "15 min" },
];

function Stepper({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (v: number) => void }) {
  const set = (v: number) => onChange(Math.max(0, Math.min(max, v)));
  return (
    <div>
      <div className="text-[14px] font-medium">{label}</div>
      <div className="mt-1.5 flex items-center gap-2">
        <button type="button" onClick={() => set(value - 1)} aria-label={`One fewer: ${label}`} className="h-10 w-10 rounded-md border border-line text-[20px] hover:border-ink">
          −
        </button>
        <input
          type="number"
          min={0}
          max={max}
          value={value}
          onChange={(e) => set(Number(e.target.value))}
          aria-label={label}
          className="tabular h-10 w-20 rounded-md border border-line text-center text-[18px] font-semibold outline-none focus:border-brand"
        />
        <button type="button" onClick={() => set(value + 1)} aria-label={`One more: ${label}`} className="h-10 w-10 rounded-md border border-line text-[20px] hover:border-ink">
          +
        </button>
        <span className="text-[14px] text-muted-foreground">of {max}</span>
      </div>
    </div>
  );
}

const SAVE_MESSAGE: Record<BedSaveResult, string> = {
  saved: "Saved to the database",
  "not-allowed": "Shown on the map, but not saved to the database (sign in with an approved staff account to save)",
  offline: "Shown on the map, but the database couldn’t be reached. Try again later",
};

/** Bed update form for one hospital. */
function BedForm({ h }: { h: Hospital }) {
  const { updateHospital } = useApp();
  const [beds, setBeds] = useState(h.freeBeds);
  const [icu, setIcu] = useState(h.icuFree);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const changed = beds !== h.freeBeds || icu !== h.icuFree;

  return (
    <section aria-labelledby="beds" className="rounded-lg border border-line bg-surface p-5">
      <h2 id="beds" className="text-[19px] font-semibold">Update free beds</h2>
      <p className="mt-1 text-[14px] text-muted-foreground">
        The public map and the hospital agent use these numbers. Update them at least twice a day.
      </p>
      <form
        className="mt-4 flex flex-col gap-5"
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          const result = await updateHospital(h.id, beds, icu);
          const time = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
          setStatus(`${SAVE_MESSAGE[result]} · ${time}`);
          setSaving(false);
        }}
      >
        <div className="flex flex-wrap gap-8">
          <Stepper label="Free dengue beds" value={beds} max={h.dengueBeds} onChange={setBeds} />
          {h.icuBeds > 0 && <Stepper label="Free ICU beds" value={icu} max={h.icuBeds} onChange={setIcu} />}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            disabled={!changed || saving}
            className="rounded-md bg-brand px-4 py-2.5 text-[15px] font-semibold text-white hover:bg-[#094c38] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save bed numbers"}
          </button>
          <span role="status" className="text-[14px] text-muted-foreground">
            {changed ? "Not saved yet" : status ?? "Up to date"}
          </span>
        </div>
      </form>
    </section>
  );
}

export default function StaffPage() {
  const { user, hospitals, districts, risk } = useApp();
  const [decisions, setDecisions] = useState<Record<string, "accepted" | "declined">>({});

  if (!user || user.role !== "hospital") return <SignInFirst what="the hospital staff portal" />;

  const h = hospitals.find((x) => x.id === user.hospitalId);
  if (!h) {
    return (
      <div className="mx-auto w-full max-w-2xl px-5 py-16 text-center">
        <h1 className="text-[24px] font-semibold">No hospital linked to this account yet</h1>
        <p className="mt-2 text-[15px] text-muted-foreground">
          An admin needs to approve your staff account and link it to your hospital.
        </p>
      </div>
    );
  }
  const d = districts.find((x) => x.id === h.district)!;

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <p className="text-[14px] font-medium text-brand">Hospital staff portal</p>
          <h1 className="text-[28px] font-semibold leading-tight">{h.name}</h1>
          <p className="flex items-center gap-2 text-[15px] text-muted-foreground">
            {d.name} · signed in as {user.name} <RiskBadge level={risk[d.id].level} size="sm" />
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="flex flex-col gap-8">
          <BedForm key={h.id} h={h} />

          <section aria-labelledby="ref">
            <h2 id="ref" className="text-[19px] font-semibold">Patients the hospital agent is sending you</h2>
            <p className="mt-1 text-[14px] text-muted-foreground">Accept if you can take them. If not, the agent suggests the next hospital.</p>
            <ul className="mt-3 flex flex-col gap-2">
              {REFERRALS.map((p) => {
                const dec = decisions[p.id];
                return (
                  <li key={p.id} className="grid gap-3 rounded-md border border-line bg-surface p-4 sm:grid-cols-[1fr_auto] sm:items-center">
                    <div>
                      <div className="font-medium">
                        From {p.from} · <span className={p.severity === "Severe" ? "text-risk-very-high" : "text-risk-high-ink"}>{p.severity}</span>
                      </div>
                      <div className="text-[13.5px] text-muted-foreground">
                        {p.note} · arriving in about {p.eta}
                      </div>
                    </div>
                    {dec ? (
                      <span className={`justify-self-start rounded-full px-2.5 py-0.5 text-[13px] font-semibold sm:justify-self-end ${dec === "accepted" ? "bg-brand-soft text-brand" : "bg-paper text-muted-foreground"}`}>
                        {dec === "accepted" ? "Accepted" : "Sent to next hospital"}
                      </span>
                    ) : (
                      <div className="flex gap-2">
                        <button onClick={() => setDecisions((x) => ({ ...x, [p.id]: "accepted" }))} className="rounded-md bg-brand px-3 py-1.5 text-[14px] font-semibold text-white hover:bg-[#094c38]">
                          Accept
                        </button>
                        <button onClick={() => setDecisions((x) => ({ ...x, [p.id]: "declined" }))} className="rounded-md border border-line px-3 py-1.5 text-[14px] font-medium hover:border-ink">
                          Can’t take
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <aside className="flex flex-col gap-6 self-start">
          <section aria-labelledby="today" className="rounded-lg border border-line bg-surface p-5">
            <h2 id="today" className="text-[17px] font-semibold">{d.name} today</h2>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-[14px]">
              <div>
                <dt className="text-muted-foreground">Cases, 7 days</dt>
                <dd className="tabular text-[22px] font-semibold">{d.cases7d.toLocaleString()}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">District beds free</dt>
                <dd className="tabular text-[22px] font-semibold">
                  {d.freeBeds}/{d.dengueBeds}
                </dd>
              </div>
            </dl>
          </section>
          <section aria-labelledby="log">
            <h2 id="log" className="text-[17px] font-semibold">Recent activity</h2>
            <div className="mt-2">
              <AgentFeed limit={5} />
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
