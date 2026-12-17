/**
 * Agent backend: starter content for the feeds + persistence of simulations
 * and admin decisions into the Supabase agent tables (agent_action_plans /
 * agent_actions / agent_logs).
 *
 * All writes go through RLS: only an approved admin profile can insert, so a
 * missing session or non-admin simply returns "not persisted" and the caller
 * keeps working locally.
 */

import seedDistricts from "@/lib/data/seed/districts.json";
import seedHospitals from "@/lib/data/seed/hospitals.json";
import seedPharmacies from "@/lib/data/seed/pharmacies.json";
import { assessAll, RISK_LABEL } from "@/lib/agents/risk";
import { buildPlan } from "@/lib/agents/coordinator";
import { findShortages, MEDICINE_LABEL } from "@/lib/agents/supply";
import { planToActions } from "@/lib/data/adapters";
import type {
  AgentEvent,
  AgentName,
  PlanAction,
  RawDistrict,
  RawHospital,
  RawPharmacy,
} from "@/lib/data/raw-types";
import type { AgentAction, AgentActivity, AgentKind } from "@/lib/types";
import { createClientOrNull } from "@/lib/supabase/server";

// ── Starter content (used until the first simulation lands) ──────────────────

export function starterPlan(): AgentAction[] {
  const ds = seedDistricts as RawDistrict[];
  const risk = assessAll(ds);
  const worst = [...ds].sort((a, b) => risk[b.id].score - risk[a.id].score)[0];
  const plan = buildPlan(
    worst.id,
    ds,
    seedHospitals as RawHospital[],
    seedPharmacies as RawPharmacy[],
    risk,
  );
  return planToActions(plan);
}

const KIND: Record<AgentName, AgentKind> = {
  Risk: "risk",
  Hospital: "hospital",
  Supply: "supply",
  Coordinator: "coordinator",
};

function ev(id: string, time: string, agent: AgentName, message: string): AgentActivity {
  return { id, time, agent: KIND[agent], message };
}

/** The feed's opening entries, computed from the seed data (newest first). */
export function starterEvents(): AgentActivity[] {
  const ds = seedDistricts as RawDistrict[];
  const hs = seedHospitals as RawHospital[];
  const ps = seedPharmacies as RawPharmacy[];
  const risk = assessAll(ds);
  const name = (id: string) => ds.find((d) => d.id === id)?.name ?? id;

  const events: AgentActivity[] = [];
  const dhaka = risk["dhaka"];
  if (dhaka) {
    events.push(
      ev(
        "e1",
        "09:30",
        "Risk",
        `Dhaka stays ${RISK_LABEL[dhaka.level].toLowerCase()}: ${dhaka.reasons.join(", ")}.`,
      ),
    );
  }
  const full = hs.find((h) => h.freeBeds === 0 && h.district === "dhaka");
  const roomy = hs
    .filter((h) => h.district === "dhaka" && h.freeBeds > 0)
    .sort((a, b) => b.freeBeds - a.freeBeds)[0];
  if (full && roomy) {
    events.push(
      ev(
        "e2",
        "09:32",
        "Hospital",
        `${full.name} has no free dengue beds. New patients are pointed to ${roomy.name}.`,
      ),
    );
  }
  const shortage = findShortages(ds, ps, risk).find((a) => a.fromDistrictId);
  if (shortage) {
    events.push(
      ev(
        "e3",
        "09:40",
        "Supply",
        `${MEDICINE_LABEL[shortage.medicine]} low in ${shortage.pharmaciesShort} of ${shortage.pharmaciesTotal} pharmacies in ${name(shortage.districtId)}. Suggested ${shortage.units} units from ${name(shortage.fromDistrictId!)}.`,
      ),
    );
  }
  return events.reverse();
}

// ── Supabase mapping ─────────────────────────────────────────────────────────

const DB_AGENT: Record<AgentName, string> = {
  Risk: "risk_agent",
  Hospital: "hospital_agent",
  Supply: "supply_agent",
  Coordinator: "coordinator_agent",
};

const DB_ACTION_TYPE: Record<AgentName, string> = {
  Risk: "risk_update",
  Hospital: "hospital_allocation",
  Supply: "medicine_transfer",
  Coordinator: "alert",
};

const DB_PRIORITY: Record<AgentName, string> = {
  Risk: "high",
  Hospital: "medium",
  Supply: "medium",
  Coordinator: "low",
};

const KIND_BY_DB: Record<string, AgentKind> = {
  risk_agent: "risk",
  hospital_agent: "hospital",
  supply_agent: "supply",
  coordinator_agent: "coordinator",
};

/** Returns the signed-in admin's user id, or null (no session / not admin). */
async function adminUserId(): Promise<{
  supabase: NonNullable<Awaited<ReturnType<typeof createClientOrNull>>>;
  userId: string;
} | null> {
  const supabase = await createClientOrNull();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .single();
    if (profile?.role !== "admin") return null;
    return { supabase, userId: data.user.id };
  } catch {
    return null;
  }
}

/**
 * Write a simulation's plan + events to Supabase. Returns the plan with the
 * database action ids, or null when persistence was refused/unavailable
 * (caller keeps the local plan).
 */
export async function persistSimulation(
  districtSlug: string,
  districtName: string,
  plan: PlanAction[],
  events: AgentEvent[],
): Promise<PlanAction[] | null> {
  const ctx = await adminUserId();
  if (!ctx) return null;
  const { supabase } = ctx;

  try {
    const { data: district } = await supabase
      .from("districts")
      .select("id")
      .eq("slug", districtSlug)
      .single();
    if (!district) return null;

    const { data: planRow, error: planError } = await supabase
      .from("agent_action_plans")
      .insert({
        district_id: district.id,
        title: `Outbreak simulation: ${districtName}`,
        summary: `${plan.length} action(s) generated by the agent coordinator.`,
        status: "pending",
      })
      .select("id")
      .single();
    if (planError || !planRow) return null;

    const { data: actionRows, error: actionsError } = await supabase
      .from("agent_actions")
      .insert(
        plan.map((a) => ({
          plan_id: planRow.id,
          agent_name: DB_AGENT[a.agent],
          action_type: DB_ACTION_TYPE[a.agent],
          district_id: district.id,
          description: a.title,
          reasoning: a.reason,
          priority: DB_PRIORITY[a.agent],
          status: "pending",
        })),
      )
      .select("id");
    if (actionsError || !actionRows) return null;

    // Rewrite local ids to the database ids so /api/agents/decide can update them.
    const persisted = plan.map((a, i) => ({
      ...a,
      id: actionRows[i] ? String(actionRows[i].id) : a.id,
    }));

    // Best-effort feed log.
    await supabase.from("agent_logs").insert(
      events.map((e) => ({
        plan_id: planRow.id,
        agent_name: DB_AGENT[e.agent],
        event_type: "simulation",
        message: e.message,
        log_level: "info",
      })),
    );

    return persisted;
  } catch {
    return null;
  }
}

/** Apply an admin's approve/override to a persisted action. */
export async function persistDecision(
  actionId: string,
  status: "approved" | "overridden",
  title: string,
  agent: AgentName,
): Promise<boolean> {
  if (!/^\d+$/.test(actionId)) return false; // local-only plan action
  const ctx = await adminUserId();
  if (!ctx) return false;
  const { supabase, userId } = ctx;

  try {
    const { data: action } = await supabase
      .from("agent_actions")
      .select("plan_id")
      .eq("id", Number(actionId))
      .maybeSingle();
    if (!action) return false;

    const { error } = await supabase
      .from("agent_actions")
      .update({
        status,
        reviewed_by: userId,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", Number(actionId));
    if (error) return false;

    await supabase.from("agent_logs").insert({
      plan_id: action.plan_id,
      action_id: Number(actionId),
      agent_name: DB_AGENT[agent],
      event_type: "decision",
      message: `Admin ${status}: ${title}.`,
      log_level: "info",
    });
    return true;
  } catch {
    return false;
  }
}

/** Newest persisted log entries as feed entries (admin sessions only). */
export async function loadPersistedEvents(): Promise<AgentActivity[] | null> {
  const ctx = await adminUserId();
  if (!ctx) return null;
  const { supabase } = ctx;
  try {
    const { data, error } = await supabase
      .from("agent_logs")
      .select("id, agent_name, message, created_at")
      .order("created_at", { ascending: false })
      .limit(30);
    if (error || !data || data.length === 0) return null;
    return data.map((row) => ({
      id: String(row.id),
      time: new Date(row.created_at).toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      agent: KIND_BY_DB[row.agent_name] ?? "coordinator",
      message: row.message,
    }));
  } catch {
    return null;
  }
}

/**
 * District slug from an embedded `districts:district_id(slug)` join.
 * PostgREST may return a to-one join as an object or a single-element array
 * depending on relation cardinality — accept both.
 */
function embeddedSlug(value: unknown): string {
  if (Array.isArray(value)) {
    const first = value[0] as { slug?: string } | undefined;
    return first?.slug ?? "";
  }
  if (value && typeof value === "object") {
    return (value as { slug?: string }).slug ?? "";
  }
  return "";
}

/** The newest persisted pending plan (admin sessions only). */
export async function loadPersistedPlan(): Promise<AgentAction[] | null> {
  const ctx = await adminUserId();
  if (!ctx) return null;
  const { supabase } = ctx;
  try {
    const { data: plans } = await supabase
      .from("agent_action_plans")
      .select("id")
      .order("created_at", { ascending: false })
      .limit(1);
    const planId = plans?.[0]?.id;
    if (!planId) return null;

    const { data: actions } = await supabase
      .from("agent_actions")
      .select("id, agent_name, description, reasoning, status, district_id, districts:district_id(slug)")
      .eq("plan_id", planId)
      .order("id", { ascending: true });
    if (!actions || actions.length === 0) return null;

    return actions.map((a) => ({
      id: String(a.id),
      agent: KIND_BY_DB[a.agent_name] ?? "coordinator",
      title: a.description,
      why: a.reasoning ?? "",
      districtId: embeddedSlug(a.districts),
      status: a.status as AgentAction["status"],
    }));
  } catch {
    return null;
  }
}
