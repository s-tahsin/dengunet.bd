/**
 * Raw wire types — the exact shapes of the seed JSON in lib/data/seed and of
 * the Supabase `app_*` views (which mirror them column for column).
 *
 * These are what the rule-based agents in lib/agents operate on. The UI never
 * sees them: lib/data/adapters.ts converts them into the presentation types
 * in lib/types.ts.
 */

import type { RiskLevel } from "../types";

export type { RiskLevel };

export interface RawDistrict {
  id: string; // slug, e.g. "bagerhat"
  name: string;
  division: string;
  lat: number;
  lng: number;
  cases7d: number;
  casesPrev7d: number;
  rainfall7dMm: number;
  dengueBeds: number;
  freeBeds: number;
}

export interface RawHospital {
  /** App id ("h1") — stored in hospitals.source_id in Supabase. */
  id: string;
  name: string;
  /** District slug. */
  district: string;
  lat: number;
  lng: number;
  dengueBeds: number;
  freeBeds: number;
  icuBeds: number;
  icuFree: number;
  phone: string;
  type: "Government" | "Private";
}

export type Medicine = "saline" | "ors" | "paracetamol" | "ns1Kit";

export interface RawPharmacy {
  id: string;
  name: string;
  /** District slug. */
  district: string;
  area: string;
  lat: number;
  lng: number;
  stock: Record<Medicine, number>;
  open24h: boolean;
  phone: string;
}

export interface RawAmbulance {
  id: string;
  name: string;
  /** District slug. */
  district: string;
  phone: string;
  kind: "Government" | "Private";
  available24h: boolean;
}

/** Output of the Risk Prediction Agent for one district. */
export interface RiskResult {
  districtId: string;
  /** 0–100. */
  score: number;
  level: RiskLevel;
  /** cases this week / last week. */
  growth: number;
  reasons: string[];
  /** Risk level for each of the next 7 days. */
  forecast: RiskLevel[];
  /** Score behind each forecast day (extension: the UI strip shows numbers). */
  forecastScores: number[];
}

export type AgentName = "Risk" | "Hospital" | "Supply" | "Coordinator";

/** Entry in the agent activity feed (raw form; adapters lower-case the agent). */
export interface AgentEvent {
  id: string;
  time: string;
  agent: AgentName;
  message: string;
}

/** A Coordinator action awaiting human approval (raw form). */
export interface PlanAction {
  id: string;
  agent: AgentName;
  title: string;
  reason: string;
  status: "pending" | "approved" | "overridden";
  districtId?: string;
}
