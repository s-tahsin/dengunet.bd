/**
 * Geo layer helpers — joins district risk data to the GeoJSON boundaries
 * served from /public/data/bangladesh-districts.geojson.
 *
 * The GeoJSON uses pre-2018 English spellings while our data uses the modern
 * ones (Chattogram vs Chittagong). ALIASES maps modern → GeoJSON names so
 * districts.ts never has to carry legacy spellings.
 */

import type { District } from "./types";

/** District GeoJSON file path (served statically by Next.js). */
export const DISTRICT_GEOJSON_URL = "/data/bangladesh-districts.geojson";

/** Great-circle distance between two coordinates, in km. */
export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/** modern spelling (our data) → GeoJSON ADM2_EN spelling. */
const ALIASES: Record<string, string> = {
  Chattogram: "Chittagong",
  Cumilla: "Comilla",
  Brahmanbaria: "Brahamanbaria",
  Barishal: "Barisal",
  Jashore: "Jessore",
  Chapainawabganj: "Nawabganj",
  Bogura: "Bogra",
  Moulvibazar: "Maulvibazar",
  Netrokona: "Netrakona",
};

/** Name a district appears under inside the GeoJSON. */
export function geoName(district: District): string {
  return ALIASES[district.name] ?? district.name;
}

/** Build a lookup from GeoJSON ADM2_EN name → District. */
export function districtByGeoName(
  districts: District[],
): Map<string, District> {
  const map = new Map<string, District>();
  for (const d of districts) map.set(geoName(d).toLowerCase(), d);
  return map;
}

export interface DistrictFeature {
  type: "Feature";
  properties: { ADM2_EN: string; ADM1_EN: string };
  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: number[][][] | number[][][][];
  };
}

export interface DistrictGeoJson {
  type: "FeatureCollection";
  features: DistrictFeature[];
}

let cache: Promise<DistrictGeoJson> | null = null;

/** Fetch (and memoize) the district boundaries. */
export function loadDistrictGeoJson(): Promise<DistrictGeoJson> {
  cache ??= fetch(DISTRICT_GEOJSON_URL).then((res) => {
    if (!res.ok) throw new Error(`Failed to load district boundaries (${res.status})`);
    return res.json() as Promise<DistrictGeoJson>;
  });
  return cache;
}
