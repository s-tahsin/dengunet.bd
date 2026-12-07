/**
 * Data access layer — THE seam between UI and backend.
 *
 * Everything the UI needs flows through the functions below. They currently
 * serve local mock data (lib/data/*) with a tiny simulated latency so loading
 * states are exercised. To go live, replace the bodies with fetch() /
 * Supabase queries — no component needs to change.
 */

import {
  ambulances,
  agentActivity,
  agentActions,
  districts,
  hospitals,
  pharmacies,
  shortages,
} from "./data";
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

/** Simulated network delay so skeletons/spinners are visible in dev. */
const LATENCY_MS = 150;

function after<T>(value: T, ms = LATENCY_MS): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

// ── Districts ────────────────────────────────────────────────────────────────

/** All 64 districts, ranked most → least dangerous (risk agent order). */
export function getDistricts(): Promise<District[]> {
  const ranked = [...districts].sort((a, b) => b.riskScore - a.riskScore);
  return after(ranked);
}

export function getDistrict(id: string): Promise<District | undefined> {
  return after(districts.find((d) => d.id === id));
}

export function searchDistricts(query: string): Promise<District[]> {
  const q = query.trim().toLowerCase();
  const matched = [...districts]
    .sort((a, b) => b.riskScore - a.riskScore)
    .filter((d) => d.name.toLowerCase().includes(q));
  return after(matched, 60);
}

// ── Hospitals ────────────────────────────────────────────────────────────────

export function getHospitals(district?: string): Promise<Hospital[]> {
  const list = district
    ? hospitals.filter((h) => h.district === district)
    : hospitals;
  return after([...list].sort((a, b) => b.bedsFree - a.bedsFree));
}

// ── Pharmacies & medicine ────────────────────────────────────────────────────

export interface PharmacyFilter {
  district?: string;
  medicine?: MedicineKey | "any";
  open24h?: boolean;
}

export function getPharmacies(filter: PharmacyFilter = {}): Promise<Pharmacy[]> {
  const list = pharmacies.filter((p) => {
    if (filter.district && p.district !== filter.district) return false;
    if (filter.open24h && !p.open24h) return false;
    if (filter.medicine && filter.medicine !== "any") {
      return p.stock.some((s) => s.medicine === filter.medicine);
    }
    return true;
  });
  return after(list);
}

export function getShortages(): Promise<Shortage[]> {
  return after(shortages);
}

// ── Emergency ────────────────────────────────────────────────────────────────

export function getAmbulances(district: string): Promise<Ambulance[]> {
  const list = ambulances.filter((a) => a.district === district);
  return after(list);
}

// ── Admin / agents ───────────────────────────────────────────────────────────

export function getAgentActions(): Promise<AgentAction[]> {
  return after(agentActions);
}

export function getAgentActivity(): Promise<AgentActivity[]> {
  return after(agentActivity);
}
