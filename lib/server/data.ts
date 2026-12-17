/**
 * Server-side data access for the API routes.
 *
 * Primary source: the Supabase `app_*` views (public SELECT policies, shapes
 * identical to the seed JSON). Fallback: the seed JSON in lib/data/seed, so
 * the app fully works before .env.local exists or while the database is
 * unreachable.
 */

import seedDistricts from "@/lib/data/seed/districts.json";
import seedHospitals from "@/lib/data/seed/hospitals.json";
import seedPharmacies from "@/lib/data/seed/pharmacies.json";
import seedAmbulances from "@/lib/data/seed/ambulances.json";
import type {
  RawAmbulance,
  RawDistrict,
  RawHospital,
  RawPharmacy,
} from "@/lib/data/raw-types";
import { createClientOrNull } from "@/lib/supabase/server";

type Row = Record<string, unknown>;

async function fromView<T>(view: string, map: (row: Row) => T): Promise<T[] | null> {
  const supabase = await createClientOrNull();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.from(view).select("*");
    if (error || !data || data.length === 0) return null;
    return (data as Row[]).map(map);
  } catch {
    return null;
  }
}

const num = (v: unknown, fallback = 0) => (typeof v === "number" ? v : fallback);
const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);

export async function loadRawDistricts(): Promise<RawDistrict[]> {
  const rows = await fromView<RawDistrict>("app_districts", (r) => ({
    id: str(r.id),
    name: str(r.name),
    division: str(r.division),
    lat: num(r.lat),
    lng: num(r.lng),
    cases7d: num(r.cases7d),
    casesPrev7d: num(r.casesPrev7d),
    rainfall7dMm: num(r.rainfall7dMm),
    dengueBeds: num(r.dengueBeds),
    freeBeds: num(r.freeBeds),
  }));
  return rows ?? (seedDistricts as RawDistrict[]);
}

export async function loadRawHospitals(): Promise<RawHospital[]> {
  const rows = await fromView<RawHospital>("app_hospitals", (r) => ({
    id: str(r.id),
    name: str(r.name),
    district: str(r.district),
    lat: num(r.lat),
    lng: num(r.lng),
    dengueBeds: num(r.dengueBeds),
    freeBeds: num(r.freeBeds),
    icuBeds: num(r.icuBeds),
    icuFree: num(r.icuFree),
    phone: str(r.phone),
    type: str(r.type) === "Private" ? "Private" : "Government",
  }));
  return rows ?? (seedHospitals as RawHospital[]);
}

export async function loadRawPharmacies(): Promise<RawPharmacy[]> {
  const rows = await fromView<RawPharmacy>("app_pharmacies", (r) => {
    const stock = (r.stock ?? {}) as Record<string, unknown>;
    return {
      id: str(r.id),
      name: str(r.name),
      district: str(r.district),
      area: str(r.area),
      lat: num(r.lat),
      lng: num(r.lng),
      stock: {
        saline: num(stock.saline),
        ors: num(stock.ors),
        paracetamol: num(stock.paracetamol),
        ns1Kit: num(stock.ns1Kit),
      },
      open24h: r.open24h === true,
      phone: str(r.phone),
    };
  });
  return rows ?? (seedPharmacies as RawPharmacy[]);
}

export async function loadRawAmbulances(): Promise<RawAmbulance[]> {
  const rows = await fromView<RawAmbulance>("app_ambulances", (r) => ({
    id: str(r.id),
    name: str(r.name),
    district: str(r.district),
    phone: str(r.phone),
    kind: str(r.kind) === "Private" ? "Private" : "Government",
    available24h: r.available24h === true,
  }));
  return rows ?? (seedAmbulances as RawAmbulance[]);
}

/** Everything the agent layer needs, in one call. */
export async function loadRawAll() {
  const [districts, hospitals, pharmacies, ambulances] = await Promise.all([
    loadRawDistricts(),
    loadRawHospitals(),
    loadRawPharmacies(),
    loadRawAmbulances(),
  ]);
  return { districts, hospitals, pharmacies, ambulances };
}
