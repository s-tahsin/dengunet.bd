"use client";

/**
 * Public user portal: home-district risk + forecast, agent-built alerts,
 * followed districts, free beds nearby and alert channel choices.
 */

import Link from "next/link";
import { useMemo, useState } from "react";
import { RiskBadge } from "@/components/shared/risk";
import { SignInFirst } from "@/components/auth/auth-card";
import { useApp } from "@/lib/store";
import { RISK_META } from "@/lib/risk";

const TONES: Record<"bad" | "warn" | "info", string> = {
  bad: "#c1272d",
  warn: "#e8590c",
  info: "#0f5132",
};

export function PortalContent() {
  const { user, signIn, districts, risk, hospitals, ambulances, authReady } = useApp();
  const sorted = useMemo(
    () => [...districts].sort((a, b) => a.name.localeCompare(b.name)),
    [districts],
  );
  const [following, setFollowing] = useState<string[]>(["chattogram", "sylhet"]);
  const [addId, setAddId] = useState("");
  const [channels, setChannels] = useState({ sms: true, email: false, push: true });

  if (!authReady) {
    return (
      <p className="p-10 text-center text-sm text-muted-foreground">Loading your portal…</p>
    );
  }
  if (!user) return <SignInFirst what="your portal" />;

  const d = districts.find((x) => x.id === user.districtId) ?? districts[0];
  if (!d) return <SignInFirst what="your portal" />;
  const r = risk[d.id];
  const name = (id: string) => districts.find((x) => x.id === id)?.name ?? id;
  const bedsNear = hospitals
    .filter((h) => h.district === d.id && h.bedsFree > 0)
    .sort((a, b) => b.bedsFree - a.bedsFree)
    .slice(0, 3);
  const amb = ambulances.find((a) => a.district === d.id);

  // Alerts the agents would send this user
  const alerts: { tone: "bad" | "warn" | "info"; text: string }[] = [];
  if (r && (r.level === "very-high" || r.level === "high")) {
    alerts.push({
      tone: "bad",
      text: `Dengue risk in ${d.name} is ${RISK_META[r.level].label.toLowerCase()}: ${r.reasons[0]}.`,
    });
  }
  if (r) {
    const worse = d.forecast.findIndex(
      (f, i) => i > 0 && f.level !== d.forecast[i - 1].level,
    );
    alerts.push(
      worse === -1
        ? {
            tone: "info",
            text: `Risk in ${d.name} is expected to stay ${RISK_META[d.forecast[6].level].label.toLowerCase()} all week.`,
          }
        : {
            tone: "warn",
            text: `Risk in ${d.name} is expected to change to ${RISK_META[d.forecast[worse].level].label.toLowerCase()} on ${d.forecast[worse].day}.`,
          },
    );
  }
  const full = hospitals.filter((h) => h.district === d.id && h.bedsFree === 0);
  if (full.length) {
    alerts.push({
      tone: "warn",
      text: `${full.map((h) => h.name).join(", ")} has no free dengue beds. Check before you go.`,
    });
  }
  alerts.push({
    tone: "info",
    text: "Empty water from pots, tyres and AC trays every 3 days to stop mosquitoes breeding.",
  });

  const changeDistrict = (districtId: string) => {
    signIn({ ...user, districtId });
    // Persist the choice to the profile (best effort; ignored when signed out of Supabase).
    fetch("/api/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ districtId }),
    }).catch(() => {});
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Hello, {user.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground sm:text-base">
            Your dengue updates for {d.name}.
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <span className="whitespace-nowrap font-medium">My district</span>
          <select
            value={d.id}
            onChange={(e) => changeDistrict(e.target.value)}
            className="h-9 rounded-lg border bg-card px-3 text-sm outline-none focus:border-primary-brand"
          >
            {sorted.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-6">
          {/* Risk now + 7-day strip */}
          <section className="rounded-xl border bg-card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">Risk in {d.name} now</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Score {d.riskScore}/100 · {d.riskReasons.join(", ")}
                </p>
              </div>
              <RiskBadge level={d.riskLevel} />
            </div>
            <ol className="mt-4 grid grid-cols-7 gap-1.5">
              {d.forecast.map((f, i) => (
                <li key={i} className="text-center text-xs text-muted-foreground">
                  <span
                    className="mb-1 block h-7 rounded-sm"
                    style={{ background: RISK_META[f.level].color }}
                    title={`${RISK_META[f.level].label} · ${f.score}`}
                  />
                  {f.day}
                </li>
              ))}
            </ol>
            <Link
              href="/map"
              className="mt-3 inline-block text-sm font-medium text-primary-brand hover:underline"
            >
              Open the risk map
            </Link>
          </section>

          {/* Alerts */}
          <section>
            <h2 className="text-lg font-bold">Alerts for you</h2>
            <ul className="mt-3 flex flex-col gap-2">
              {alerts.map((a, i) => (
                <li
                  key={i}
                  className="rounded-lg border bg-card px-4 py-3 text-sm"
                  style={{ borderLeft: `4px solid ${TONES[a.tone]}` }}
                >
                  {a.text}
                </li>
              ))}
            </ul>
          </section>

          {/* Followed districts */}
          <section>
            <h2 className="text-lg font-bold">Other districts I follow</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              For family in other parts of the country.
            </p>
            <ul className="mt-3 divide-y rounded-lg border bg-card">
              {following.map((id) => {
                const fd = districts.find((x) => x.id === id);
                if (!fd) return null;
                return (
                  <li
                    key={id}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                  >
                    <span className="font-medium">{name(id)}</span>
                    <span className="flex items-center gap-3">
                      <RiskBadge level={fd.riskLevel} />
                      <button
                        onClick={() => setFollowing((f) => f.filter((x) => x !== id))}
                        className="text-xs text-muted-foreground hover:text-foreground"
                      >
                        Remove
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>
            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (addId && !following.includes(addId) && addId !== d.id) {
                  setFollowing((f) => [...f, addId]);
                }
                setAddId("");
              }}
            >
              <select
                value={addId}
                onChange={(e) => setAddId(e.target.value)}
                className="h-9 max-w-xs flex-1 rounded-lg border bg-card px-3 text-sm outline-none focus:border-primary-brand"
              >
                <option value="">Choose a district</option>
                {sorted.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
              <button className="rounded-lg border px-4 text-sm font-medium hover:bg-accent">
                Follow
              </button>
            </form>
          </section>
        </div>

        {/* Sidebar */}
        <aside className="flex flex-col gap-6 self-start">
          <section className="rounded-xl border bg-card p-5">
            <h2 className="text-base font-bold">Need help now?</h2>
            <ul className="mt-2 divide-y">
              <li className="flex items-center justify-between gap-3 py-2 text-sm">
                <span>National emergency</span>
                <a
                  href="tel:999"
                  className="font-semibold text-emergency hover:underline"
                >
                  999
                </a>
              </li>
              <li className="flex items-center justify-between gap-3 py-2 text-sm">
                <span>Health helpline</span>
                <a href="tel:16263" className="font-semibold hover:underline">
                  16263
                </a>
              </li>
              {amb ? (
                <li className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="truncate">{amb.name}</span>
                  <a href={`tel:${amb.phone}`} className="font-semibold hover:underline">
                    {amb.phone}
                  </a>
                </li>
              ) : null}
            </ul>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link
                href="/hospitals"
                className="rounded-lg bg-primary-brand px-3 py-2 text-center text-sm font-semibold text-primary-brand-foreground hover:bg-primary-brand/90"
              >
                Find a hospital
              </Link>
              <Link
                href="/medicine"
                className="rounded-lg border px-3 py-2 text-center text-sm font-medium hover:bg-accent"
              >
                Find medicine
              </Link>
            </div>
          </section>

          <section className="rounded-xl border bg-card p-5">
            <h2 className="text-base font-bold">Free beds near you</h2>
            <ul className="mt-2 divide-y">
              {bedsNear.length === 0 ? (
                <li className="py-3 text-sm text-muted-foreground">
                  No free dengue beds reported in {d.name}. Use the hospital finder.
                </li>
              ) : (
                bedsNear.map((h) => (
                  <li
                    key={h.id}
                    className="flex justify-between gap-3 py-2.5 text-sm"
                  >
                    <span className="leading-snug">{h.name}</span>
                    <span className="whitespace-nowrap font-semibold text-risk-low tabular-nums">
                      {h.bedsFree} beds
                    </span>
                  </li>
                ))
              )}
            </ul>
          </section>

          <section className="rounded-xl border bg-card p-5">
            <h2 className="text-base font-bold">How should we alert you?</h2>
            <div className="mt-2 flex flex-col gap-2 text-sm">
              {(
                [
                  ["sms", "SMS"],
                  ["email", "Email"],
                  ["push", "Browser notification"],
                ] as const
              ).map(([k, label]) => (
                <label key={k} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={channels[k]}
                    onChange={(e) =>
                      setChannels((c) => ({ ...c, [k]: e.target.checked }))
                    }
                    className="accent-[var(--color-primary-brand)]"
                  />
                  {label}
                </label>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
