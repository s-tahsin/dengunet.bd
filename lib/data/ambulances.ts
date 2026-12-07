/**
 * Sample ambulance + helpline directory (FR-5: one-tap calling).
 */

import type { Ambulance } from "../types";

type RawAmbulance = [
  name: string,
  district: string,
  kind: Ambulance["kind"],
  hours: string,
  phone: string,
];

const RAW: RawAmbulance[] = [
  ["Dhaka government ambulance", "Dhaka", "government", "24 hours", "01000-000187"],
  ["Dhaka private ambulance service", "Dhaka", "private", "24 hours", "01000-000188"],
  ["Chattogram government ambulance", "Chattogram", "government", "24 hours", "01000-000190"],
  ["Chattogram private ambulance service", "Chattogram", "private", "24 hours", "01000-000191"],
  ["Gazipur government ambulance", "Gazipur", "government", "24 hours", "01000-000192"],
  ["Narayanganj government ambulance", "Narayanganj", "government", "24 hours", "01000-000193"],
  ["Sylhet government ambulance", "Sylhet", "government", "24 hours", "01000-000194"],
  ["Sylhet private ambulance service", "Sylhet", "private", "24 hours", "01000-000195"],
  ["Barishal government ambulance", "Barishal", "government", "24 hours", "01000-000196"],
  ["Khulna government ambulance", "Khulna", "government", "24 hours", "01000-000197"],
  ["Rajshahi government ambulance", "Rajshahi", "government", "24 hours", "01000-000198"],
  ["Rangpur government ambulance", "Rangpur", "government", "24 hours", "01000-000199"],
  ["Mymensingh government ambulance", "Mymensingh", "government", "24 hours", "01000-000200"],
  ["Cumilla government ambulance", "Cumilla", "government", "24 hours", "01000-000201"],
  ["Faridpur government ambulance", "Faridpur", "government", "24 hours", "01000-000202"],
  ["Tangail government ambulance", "Tangail", "government", "24 hours", "01000-000203"],
  ["Kushtia government ambulance", "Kushtia", "government", "24 hours", "01000-000204"],
  ["Cox's Bazar government ambulance", "Cox's Bazar", "government", "24 hours", "01000-000205"],
  ["Bogura government ambulance", "Bogura", "government", "24 hours", "01000-000206"],
  ["Dinajpur government ambulance", "Dinajpur", "government", "24 hours", "01000-000207"],
];

export const ambulances: Ambulance[] = RAW.map(([name, district, kind, hours, phone], i) => ({
  id: `a${i + 1}`,
  name,
  district,
  kind,
  hours,
  phone,
}));

/** Districts that have ambulance entries, for the /emergency selector. */
export const ambulanceDistricts: string[] = [
  ...new Set(ambulances.map((a) => a.district)),
].sort();
