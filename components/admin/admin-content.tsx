"use client";

/** Admin: outbreak simulation + coordinator plan (approve/override) + activity feed. */

import { useState } from "react";
import { Check, RotateCcw, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceLine,
  TraceTitle,
} from "@/components/ui/trace";
import { RiskBadge } from "@/components/shared/risk";
import { SignInFirst } from "@/components/auth/auth-card";
import { AGENT_COLOR, AGENT_LABEL } from "@/components/agents/agent-feed";
import { cn } from "@/lib/utils";
import { riskLevelForScore } from "@/lib/risk";
import { useApp } from "@/lib/store";
import type { AgentKind } from "@/lib/types";

/** Left border colour per agent, as in the prototype's plan cards. */
const AGENT_BORDER: Record<AgentKind, string> = {
  risk: "#c1272d",
  hospital: "#0f5132",
  supply: "#7c3aed",
  coordinator: "#0f5132",
};

export function AdminContent() {
  const { user, authReady, districts, plan, events, simulate, decide, resetData } =
    useApp();
  const [running, setRunning] = useState(false);

  // Simulator state
  const [simDistrict, setSimDistrict] = useState("sylhet");
  const [growth, setGrowth] = useState([3]);
  const [rain, setRain] = useState([160]);
  const [ran, setRan] = useState(false);

  if (!authReady) {
    return (
      <p className="p-10 text-center text-sm text-muted-foreground">Loading…</p>
    );
  }
  if (!user || user.role !== "admin") {
    return <SignInFirst what="the admin console" />;
  }

  const district = districts.find((d) => d.id === simDistrict);
  const projected = district ? Math.round(district.cases7d * growth[0]) : 0;
  const projectedScore = district
    ? Math.min(99, Math.round(district.riskScore + (rain[0] - 100) / 8 + growth[0] * 2))
    : 0;

  const runAgents = async () => {
    if (!district || running) return;
    setRunning(true);
    try {
      await simulate(district.id, growth[0], rain[0]);
      setRan(true);
    } finally {
      setRunning(false);
    }
  };

  const resetAll = () => {
    setGrowth([3]);
    setRain([160]);
    setRan(false);
    resetData();
  };

  const pending = plan.filter((a) => a.status === "pending");

  return (
    <div className="mx-auto grid max-w-6xl items-start gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[1fr_22rem]">
      <div>
        {/* Simulator */}
        <section className="rounded-xl border bg-card p-5">
          <h2 className="text-lg font-bold">Simulate an outbreak</h2>

          <div className="mt-4 grid gap-5 sm:grid-cols-3">
            <div>
              <Label htmlFor="sim-district">District</Label>
              <Select
                value={simDistrict}
                onValueChange={(v) => v && setSimDistrict(v)}
                items={districts.reduce<Record<string, string>>((acc, d) => {
                  acc[d.id] = d.name;
                  return acc;
                }, {})}
              >
                <SelectTrigger id="sim-district" className="mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {districts.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {district ? (
                <div className="mt-2 flex items-center gap-2 text-xs">
                  <span className="text-muted-foreground">Now</span>
                  <RiskBadge level={district.riskLevel} />
                  <span className="text-muted-foreground tabular-nums">
                    {district.cases7d.toLocaleString()} cases
                  </span>
                </div>
              ) : null}
            </div>

            <div>
              <Label>Cases grow {growth[0]}×</Label>
              <Slider
                value={growth}
                onValueChange={(v) => setGrowth(Array.isArray(v) ? [...v] : [v])}
                min={1}
                max={8}
                step={1}
                className="mt-3"
                aria-label="Cases growth multiplier"
              />
              <p className="mt-2 text-xs text-muted-foreground tabular-nums">
                {district?.cases7d.toLocaleString()} → {projected.toLocaleString()}{" "}
                cases a week
              </p>
            </div>

            <div>
              <Label>Rainfall {rain[0]} mm this week</Label>
              <Slider
                value={rain}
                onValueChange={(v) => setRain(Array.isArray(v) ? [...v] : [v])}
                min={0}
                max={300}
                step={10}
                className="mt-3"
                aria-label="Rainfall in millimetres"
              />
              <p className="mt-2 text-xs text-muted-foreground">
                {rain[0] > 140
                  ? "Heavy rain means more breeding sites"
                  : "Moderate rain"}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button
              onClick={runAgents}
              disabled={running}
              className="bg-primary-brand text-primary-brand-foreground hover:bg-primary-brand/90"
            >
              <Sparkles className="size-4" aria-hidden />
              {running ? "Running the agents…" : "Run the agents"}
            </Button>
            <Button variant="outline" onClick={resetAll}>
              <RotateCcw className="size-4" aria-hidden />
              Reset sample data
            </Button>
            <p className="text-xs text-muted-foreground">
              {ran
                ? `Projected: ${district?.name} → ${riskLevelForScore(projectedScore) === "very-high" ? "very high" : riskLevelForScore(projectedScore)} risk (score ${projectedScore}). Approve a plan item below to update the public map.`
                : "Approve the risk change below to update the public map."}
            </p>
          </div>
        </section>

        {/* Coordinator plan */}
        <section className="mt-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">Coordinator plan</h2>
            <span className="text-sm text-muted-foreground">
              {pending.length} waiting for you
            </span>
          </div>

          {plan.length === 0 ? (
            <p className="rounded-lg border bg-card px-4 py-8 text-center text-sm text-muted-foreground">
              All clear — no actions waiting for approval.
            </p>
          ) : (
            <ul className="space-y-3">
              {plan.map((a) => (
                <li
                  key={a.id}
                  className={cn(
                    "rounded-lg border border-l-4 bg-card p-4",
                    a.status !== "pending" && "opacity-60",
                  )}
                  style={{ borderLeftColor: AGENT_BORDER[a.agent] }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p
                        className="text-xs font-semibold"
                        style={{ color: AGENT_COLOR[a.agent] }}
                      >
                        {AGENT_LABEL[a.agent]}
                      </p>
                      <p className="mt-0.5 font-medium">{a.title}</p>

                      {/* Agent reasoning, using the trace kit */}
                      <Trace className="mt-1.5">
                        <TraceCollapsible>
                          <TraceCollapsibleTrigger>
                            <TraceLine
                              status={a.status === "pending" ? "pending" : undefined}
                            >
                              <TraceTitle className="text-xs">
                                Why this action
                              </TraceTitle>
                            </TraceLine>
                          </TraceCollapsibleTrigger>
                          <TraceCollapsibleContent>
                            <TraceLine>
                              <TraceTitle className="text-xs">
                                Inputs: 7-day cases, rainfall, bed capacity, stock
                              </TraceTitle>
                            </TraceLine>
                            <TraceLine>
                              <TraceTitle className="text-xs">{a.why}</TraceTitle>
                            </TraceLine>
                            <TraceLine
                              status={a.status === "pending" ? "running" : undefined}
                            >
                              <TraceTitle className="text-xs">
                                {a.status === "pending"
                                  ? "Waiting for admin approval"
                                  : `Admin ${a.status} this action`}
                              </TraceTitle>
                            </TraceLine>
                          </TraceCollapsibleContent>
                        </TraceCollapsible>
                      </Trace>
                    </div>

                    {a.status === "pending" ? (
                      <div className="flex shrink-0 gap-2">
                        <Button
                          onClick={() => decide(a.id, "approved")}
                          className="bg-primary-brand text-primary-brand-foreground hover:bg-primary-brand/90"
                        >
                          <Check className="size-4" aria-hidden />
                          Approve
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => decide(a.id, "overridden")}
                        >
                          <X className="size-4" aria-hidden />
                          Override
                        </Button>
                      </div>
                    ) : (
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold",
                          a.status === "approved"
                            ? "bg-risk-low/15 text-primary-brand"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {a.status === "approved" ? "Approved" : "Overridden"}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Activity feed */}
      <aside>
        <h2 className="text-lg font-bold">Agent activity</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Every suggestion and every admin decision is logged.
        </p>
        <ol className="mt-4 space-y-4">
          {events.map((log) => (
            <li key={log.id} className="flex gap-3 text-sm">
              <time className="w-10 shrink-0 text-xs text-muted-foreground tabular-nums">
                {log.time}
              </time>
              <p className="text-muted-foreground">
                <span
                  className="font-semibold"
                  style={{ color: AGENT_COLOR[log.agent] }}
                >
                  {AGENT_LABEL[log.agent]}
                </span>{" "}
                {log.message}
              </p>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
