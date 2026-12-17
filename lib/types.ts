/**
 * Shared domain types for the whole frontend.
 *
 * When the backend lands (Supabase / Next.js API routes), the shapes returned
 * from lib/api.ts should stay assignable to these types — UI components must
 * never need to change.
 */

export type RiskLevel = "very-high" | "high" | "moderate" | "low";

/** Daily forecast point for the 7-day strip on the district detail panel. */
export interface ForecastDay {
  /** Short weekday label, e.g. "Tmrw", "Fri". */
  day: string;
  level: RiskLevel;
  score: number;
}

export interface District {
  id: string;
  name: string;
  division: string;
  riskLevel: RiskLevel;
  /** 0–100, set by the Risk Prediction Agent. */
  riskScore: number;
  cases7d: number;
  /** Percent change vs last week (can be negative). */
  changePct: number;
  /** Rainfall in mm over the last 7 days. */
  rainfallMm: number;
  /** Share of dengue beds currently free, 0–1. */
  bedsFreePct: number;
  bedsFree: number;
  bedsTotal: number;
  /** Human-readable reasons behind the current risk level (risk agent output). */
  riskReasons: string[];
  forecast: ForecastDay[];
}

export interface Hospital {
  id: string;
  name: string;
  district: string;
  type: "Government" | "Private";
  bedsTotal: number;
  bedsFree: number;
  icuTotal: number;
  icuFree: number;
  /** Straight-line distance from the district hub, km (used for ranking). */
  distanceKm: number;
  phone: string;
}

export type MedicineKey = "saline" | "ors" | "paracetamol" | "testkit";

export interface MedicineStock {
  medicine: MedicineKey;
  /** null means "Out" (zero stock). */
  units: number | null;
}

export interface Pharmacy {
  id: string;
  name: string;
  district: string;
  area: string;
  phone: string;
  open24h: boolean;
  stock: MedicineStock[];
}

export interface Ambulance {
  id: string;
  name: string;
  district: string;
  hours: string;
  phone: string;
  kind: "government" | "private";
}

export type AgentKind = "risk" | "hospital" | "supply" | "coordinator";

/** A suggestion produced by an agent, waiting for admin approval. */
export interface AgentAction {
  id: string;
  agent: AgentKind;
  title: string;
  why: string;
  districtId: string;
  status: "pending" | "approved" | "overridden";
}

/** Entry in the admin "Agent activity" feed. */
export interface AgentActivity {
  id: string;
  time: string;
  agent: AgentKind;
  message: string;
}

/** Shortage card on the medicine page (Supply Agent output). */
export interface Shortage {
  id: string;
  title: string;
  detail: string;
}

// ── Auth ─────────────────────────────────────────────────────────────────────

/** App role, mapped from the profiles.role database values. */
export type Role = "public" | "hospital" | "admin";

/** The signed-in user as the app sees it (built from the Supabase profile). */
export interface SessionUser {
  name: string;
  role: Role;
  /** Home district slug, e.g. "dhaka". */
  districtId: string;
  /** For hospital staff: the linked hospital's app id ("h2"). */
  hospitalId?: string;
}
