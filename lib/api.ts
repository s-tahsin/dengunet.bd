/**
 * Data access layer — THE seam between UI and backend.
 *
 * Every function now calls the Next.js API routes in app/api/*, which query
 * Supabase (the `app_*` views) and fall back to the seed JSON in
 * lib/data/seed when the database is unavailable. The signatures below are
 * the contract the UI was built against — components never change.
 */

import type {
  AgentAction,
  AgentActivity,
  Ambulance,
  District,
  Hospital,
  MedicineKey,
  Pharmacy,
  Shortage,
} from "./types";

/** GET a JSON endpoint, surfacing a readable error on failure. */
async function get<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) {
    throw new Error(`Request failed (${res.status}): ${path}`);
  }
  return (await res.json()) as T;
}

// ── Districts ────────────────────────────────────────────────────────────────

/** All 64 districts, ranked most → least dangerous (risk agent order). */
export function getDistricts(): Promise<District[]> {
  return get<District[]>("/api/districts");
}

export function getDistrict(id: string): Promise<District | undefined> {
  return get<District>(`/api/districts/${encodeURIComponent(id)}`).catch(
    () => undefined,
  );
}

export function searchDistricts(query: string): Promise<District[]> {
  return get<District[]>(`/api/districts?q=${encodeURIComponent(query.trim())}`);
}

// ── Hospitals ────────────────────────────────────────────────────────────────

export function getHospitals(district?: string): Promise<Hospital[]> {
  const qs = district ? `?district=${encodeURIComponent(district)}` : "";
  return get<Hospital[]>(`/api/hospitals${qs}`);
}

// ── Pharmacies & medicine ────────────────────────────────────────────────────

export interface PharmacyFilter {
  district?: string;
  medicine?: MedicineKey | "any";
  open24h?: boolean;
}

export function getPharmacies(filter: PharmacyFilter = {}): Promise<Pharmacy[]> {
  const params = new URLSearchParams();
  if (filter.district) params.set("district", filter.district);
  if (filter.medicine && filter.medicine !== "any") {
    params.set("medicine", filter.medicine);
  }
  if (filter.open24h) params.set("open24h", "1");
  const qs = params.size > 0 ? `?${params.toString()}` : "";
  return get<Pharmacy[]>(`/api/pharmacies${qs}`);
}

export function getShortages(): Promise<Shortage[]> {
  return get<Shortage[]>("/api/shortages");
}

// ── Emergency ────────────────────────────────────────────────────────────────

export function getAmbulances(district?: string): Promise<Ambulance[]> {
  const qs = district ? `?district=${encodeURIComponent(district)}` : "";
  return get<Ambulance[]>(`/api/ambulances${qs}`);
}

/** Districts that have ambulance entries, for the /emergency selector. */
export async function getAmbulanceDistricts(): Promise<string[]> {
  const all = await getAmbulances();
  return [...new Set(all.map((a) => a.district))].sort();
}

// ── Admin / agents ───────────────────────────────────────────────────────────

export function getAgentActions(): Promise<AgentAction[]> {
  return get<AgentAction[]>("/api/agents/plan");
}

export function getAgentActivity(): Promise<AgentActivity[]> {
  return get<AgentActivity[]>("/api/agents/activity");
}

/** Run the agents against a simulated outbreak report. */
export interface SimulateResult {
  plan: AgentAction[];
  events: AgentActivity[];
  persisted: boolean;
}

export async function simulateOutbreak(
  districtId: string,
  caseMultiplier: number,
  rainfallMm: number,
): Promise<SimulateResult> {
  const res = await fetch("/api/agents/simulate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ districtId, caseMultiplier, rainfallMm }),
  });
  if (!res.ok) throw new Error("The agents could not run right now.");
  const data = (await res.json()) as {
    plan: Array<{
      id: string;
      agent: string;
      title: string;
      reason: string;
      status: AgentAction["status"];
      districtId?: string;
    }>;
    events: Array<{
      id: string;
      time: string;
      agent: string;
      message: string;
    }>;
    persisted: boolean;
  };

  const kind = (a: string): AgentAction["agent"] =>
    a.toLowerCase() as AgentAction["agent"];

  return {
    plan: data.plan.map((a) => ({
      id: a.id,
      agent: kind(a.agent),
      title: a.title,
      why: a.reason,
      districtId: a.districtId ?? "",
      status: a.status,
    })),
    events: data.events.map((e) => ({
      id: e.id,
      time: e.time,
      agent: kind(e.agent),
      message: e.message,
    })),
    persisted: data.persisted,
  };
}

/** Record an admin's approve/override (persisted when signed in as admin). */
export function decideAction(input: {
  actionId: string;
  status: "approved" | "overridden";
  title: string;
  agent: AgentAction["agent"];
}): Promise<{ ok: boolean; persisted: boolean }> {
  return fetch("/api/agents/decide", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  }).then((res) => {
    if (!res.ok) return { ok: false, persisted: false };
    return res.json() as Promise<{ ok: boolean; persisted: boolean }>;
  });
}

// ── Staff ────────────────────────────────────────────────────────────────────

export type BedSaveResult = "saved" | "not-allowed" | "offline";

export async function saveBeds(
  hospitalId: string,
  freeBeds: number,
  icuFree: number,
): Promise<BedSaveResult> {
  try {
    const res = await fetch("/api/beds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hospitalId, freeBeds, icuFree }),
    });
    if (!res.ok) return "offline";
    const data = (await res.json()) as { result?: BedSaveResult };
    return data.result ?? "offline";
  } catch {
    return "offline";
  }
}
