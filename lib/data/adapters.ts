/**
 * Adapters: raw wire shapes (lib/data/raw-types.ts — seed JSON / Supabase
 * `app_*` views) → presentation types (lib/types.ts).
 *
 * The UI contract in lib/types.ts must not change, so every conversion the
 * backend needs happens here, in one place.
 */

import { distanceKm } from "@/lib/geo";
import { RISK_LABEL } from "@/lib/agents/risk";
import type { ShortageAlert } from "@/lib/agents/supply";
import { MEDICINE_LABEL } from "@/lib/agents/supply";
import type {
  AgentEvent,
  Medicine,
  PlanAction,
  RawAmbulance,
  RawDistrict,
  RawHospital,
  RawPharmacy,
  RiskResult,
} from "./raw-types";
import type {
  AgentAction,
  AgentActivity,
  AgentKind,
  Ambulance,
  District,
  ForecastDay,
  Hospital,
  MedicineKey,
  Pharmacy,
  Shortage,
} from "../types";

// ── Districts ────────────────────────────────────────────────────────────────

/**
 * Neutral forecast labels used until the client knows the real date.
 * Prerender-safe: reading `new Date()` during a client component's prerender
 * is an unstable value, so the store starts with these and swaps in the real
 * weekday names right after hydration.
 */
export const NEUTRAL_FORECAST_LABELS: string[] = [
  "Tmrw",
  "Day 2",
  "Day 3",
  "Day 4",
  "Day 5",
  "Day 6",
  "Day 7",
];

/** Short weekday labels for the 7-day forecast strip: "Tmrw", "Fri", … */
export function forecastDayLabels(): string[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i + 1);
    return i === 0
      ? "Tmrw"
      : d.toLocaleDateString("en-GB", { weekday: "short" });
  });
}

function changePct(raw: RawDistrict): number {
  const prev = Math.max(raw.casesPrev7d, 1);
  return Math.round(((raw.cases7d - prev) / prev) * 100);
}

/** Convert one raw district + its risk-agent result into the UI District. */
export function adaptDistrict(
  raw: RawDistrict,
  risk: RiskResult,
  labels: string[] = forecastDayLabels(),
): District {
  const forecast: ForecastDay[] = risk.forecast.map((level, i) => ({
    day: labels[i] ?? `Day ${i + 1}`,
    level,
    score: risk.forecastScores[i] ?? risk.score,
  }));

  return {
    id: raw.id,
    name: raw.name,
    division: raw.division,
    riskLevel: risk.level,
    riskScore: risk.score,
    cases7d: raw.cases7d,
    changePct: changePct(raw),
    rainfallMm: raw.rainfall7dMm,
    bedsFreePct: raw.dengueBeds > 0 ? raw.freeBeds / raw.dengueBeds : 0,
    bedsFree: raw.freeBeds,
    bedsTotal: raw.dengueBeds,
    riskReasons: risk.reasons,
    forecast,
  };
}

/** All districts, adapted and ranked most → least dangerous. */
export function adaptDistricts(
  raw: RawDistrict[],
  risk: Record<string, RiskResult>,
  labels: string[] = forecastDayLabels(),
): District[] {
  return raw
    .map((d) => adaptDistrict(d, risk[d.id] ?? fallbackRisk(d), labels))
    .sort((a, b) => b.riskScore - a.riskScore);
}

function fallbackRisk(d: RawDistrict): RiskResult {
  return {
    districtId: d.id,
    score: 0,
    level: "low",
    growth: 1,
    reasons: [],
    forecast: Array(7).fill("low") as RiskResult["forecast"],
    forecastScores: Array(7).fill(0),
  };
}

// ── Hospitals ────────────────────────────────────────────────────────────────

/**
 * The patient-facing "distance from district hub": straight-line from the
 * district town (its main government hospital, else the district point) —
 * the same origin the Hospital Allocation Agent uses.
 */
function townOf(districtId: string, raw: RawDistrict[], hospitals: RawHospital[]) {
  const local = hospitals
    .filter((h) => h.district === districtId && h.type === "Government")
    .sort((a, b) => b.dengueBeds - a.dengueBeds);
  if (local.length > 0) return { lat: local[0].lat, lng: local[0].lng };
  const d = raw.find((x) => x.id === districtId);
  return d ? { lat: d.lat, lng: d.lng } : null;
}

export function adaptHospitals(
  raw: RawHospital[],
  districts: RawDistrict[],
): Hospital[] {
  return raw
    .map((h) => {
      const town = townOf(h.district, districts, raw);
      return {
        id: h.id,
        name: h.name,
        district: h.district,
        type: h.type === "Private" ? ("Private" as const) : ("Government" as const),
        bedsTotal: h.dengueBeds,
        bedsFree: h.freeBeds,
        icuTotal: h.icuBeds,
        icuFree: h.icuFree,
        distanceKm: town ? distanceKm(town.lat, town.lng, h.lat, h.lng) : 0,
        phone: h.phone,
      };
    })
    .sort((a, b) => b.bedsFree - a.bedsFree);
}

// ── Pharmacies ───────────────────────────────────────────────────────────────

const MEDICINE_TO_KEY: Record<Medicine, MedicineKey> = {
  saline: "saline",
  ors: "ors",
  paracetamol: "paracetamol",
  ns1Kit: "testkit",
};

export function adaptPharmacies(raw: RawPharmacy[]): Pharmacy[] {
  return raw.map((p) => ({
    id: p.id,
    name: p.name,
    district: p.district,
    area: p.area,
    phone: p.phone,
    open24h: p.open24h,
    // 0 units renders as "Out" (null) in the stock table.
    stock: (Object.keys(p.stock) as Medicine[]).map((m) => ({
      medicine: MEDICINE_TO_KEY[m],
      units: p.stock[m] === 0 ? null : p.stock[m],
    })),
  }));
}

// ── Ambulances ───────────────────────────────────────────────────────────────

export function adaptAmbulances(raw: RawAmbulance[]): Ambulance[] {
  return raw.map((a) => ({
    id: a.id,
    name: a.name,
    district: a.district,
    hours: a.available24h ? "24 hours" : "day hours",
    phone: a.phone,
    kind: a.kind === "Private" ? "private" : "government",
  }));
}

// ── Agent output ─────────────────────────────────────────────────────────────

/** Supply-agent alerts → the medicine page's shortage cards. */
export function shortagesToCards(
  alerts: ShortageAlert[],
  districts: RawDistrict[],
): Shortage[] {
  const name = (id: string) => districts.find((d) => d.id === id)?.name ?? id;
  return alerts.map((a) => ({
    id: a.id,
    title: `${MEDICINE_LABEL[a.medicine]} low in ${name(a.districtId)}`,
    detail: `${a.pharmaciesShort} of ${a.pharmaciesTotal} pharmacies are low or out. ${
      a.fromDistrictId && a.units > 0
        ? `Send ${a.units} units from ${name(a.fromDistrictId)}.`
        : "No donor district has spare stock — raise an emergency procurement."
    }`,
  }));
}

const AGENT_KIND: Record<PlanAction["agent"], AgentKind> = {
  Risk: "risk",
  Hospital: "hospital",
  Supply: "supply",
  Coordinator: "coordinator",
};

/** Coordinator plan → the admin console's action cards. */
export function planToActions(plan: PlanAction[]): AgentAction[] {
  return plan.map((a) => ({
    id: a.id,
    agent: AGENT_KIND[a.agent],
    title: a.title,
    why: a.reason,
    districtId: a.districtId ?? "",
    status: a.status,
  }));
}

/** Agent feed events → the UI's activity entries. */
export function eventsToActivity(events: AgentEvent[]): AgentActivity[] {
  return events.map((e) => ({
    id: e.id,
    time: e.time,
    agent: AGENT_KIND[e.agent],
    message: e.message,
  }));
}

/** Reverse mapping used when writing decisions back to the agent layer. */
export function kindToName(kind: AgentKind): PlanAction["agent"] {
  const entry = (Object.entries(AGENT_KIND) as [PlanAction["agent"], AgentKind][]).find(
    ([, k]) => k === kind,
  );
  return entry?.[0] ?? "Coordinator";
}

export { RISK_LABEL };
