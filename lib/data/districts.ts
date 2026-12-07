/**
 * Sample district data (64 districts of Bangladesh) for the frontend prototype.
 *
 * Structure: a compact tuple list expanded into full District objects below.
 * Forecast + reason strings are derived so the file stays readable.
 */

import { riskLevelForScore } from "../risk";
import type { District, ForecastDay, RiskLevel } from "../types";

type RawDistrictTuple = [
  id: string,
  name: string,
  division: string,
  score: number,
  cases: number,
  change: number,
  rain: number,
  bedsFree: number,
  bedsTotal: number,
];

interface RawDistrict {
  id: string;
  name: string;
  division: string;
  score: number;
  cases: number;
  change: number;
  rain: number;
  bedsFree: number;
  bedsTotal: number;
}

/** id, name, division, score, cases7d, changePct, rainfallMm, bedsFree, bedsTotal */
const RAW: RawDistrictTuple[] = [
  // Dhaka Division (13)
  ["dhk", "Dhaka", "Dhaka", 94, 1284, 45, 158, 146, 1920],
  ["gaz", "Gazipur", "Dhaka", 94, 1222, 51, 150, 44, 520],
  ["nara", "Narayanganj", "Dhaka", 77, 773, 33, 149, 52, 540],
  ["kish", "Kishoreganj", "Dhaka", 57, 468, 10, 145, 27, 300],
  ["muni", "Munshiganj", "Dhaka", 56, 389, 9, 143, 21, 230],
  ["tang", "Tangail", "Dhaka", 52, 476, 8, 144, 30, 340],
  ["mad", "Madaripur", "Dhaka", 51, 398, 7, 146, 24, 270],
  ["mani", "Manikganj", "Dhaka", 49, 287, 6, 147, 16, 190],
  ["nar", "Narsingdi", "Dhaka", 48, 342, 6, 146, 20, 230],
  ["far", "Faridpur", "Dhaka", 47, 312, 6, 148, 18, 210],
  ["gor", "Gopalganj", "Dhaka", 43, 234, 5, 142, 12, 140],
  ["shar", "Shariatpur", "Dhaka", 42, 219, 4, 143, 11, 130],
  ["rajbari", "Rajbari", "Dhaka", 41, 198, 4, 145, 10, 120],

  // Chattogram Division (11)
  ["ctg", "Chattogram", "Chattogram", 94, 1047, 38, 142, 61, 640],
  ["coxs", "Cox's Bazar", "Chattogram", 91, 1197, 42, 121, 38, 410],
  ["feni", "Feni", "Chattogram", 62, 570, 18, 140, 22, 240],
  ["cum", "Cumilla", "Chattogram", 59, 513, 12, 125, 33, 360],
  ["chand", "Chandpur", "Chattogram", 58, 421, 11, 119, 16, 180],
  ["noa", "Noakhali", "Chattogram", 58, 492, 13, 122, 24, 260],
  ["brah", "Brahmanbaria", "Chattogram", 40, 349, 5, 124, 22, 250],
  ["lak", "Lakshmipur", "Chattogram", 39, 231, 4, 120, 11, 130],
  ["row", "Rangamati", "Chattogram", 38, 142, 3, 116, 7, 90],
  ["ban", "Bandarban", "Chattogram", 37, 98, 2, 114, 5, 70],
  ["khagr", "Khagrachhari", "Chattogram", 37, 121, 2, 115, 6, 80],

  // Barishal Division (6)
  ["bar", "Barishal", "Barishal", 74, 739, 28, 133, 41, 430],
  ["piro", "Pirojpur", "Barishal", 62, 551, 16, 128, 19, 210],
  ["bho", "Bhola", "Barishal", 61, 522, 14, 137, 17, 190],
  ["pat", "Patuakhali", "Barishal", 59, 547, 15, 131, 18, 200],
  ["jhal", "Jhalokati", "Barishal", 44, 213, 5, 130, 10, 120],
  ["barg", "Barguna", "Barishal", 35, 189, 3, 129, 8, 100],

  // Khulna Division (10)
  ["shat", "Satkhira", "Khulna", 55, 402, 9, 118, 15, 170],
  ["khul", "Khulna", "Khulna", 54, 445, 8, 112, 37, 420],
  ["kus", "Kushtia", "Khulna", 53, 356, 8, 107, 14, 160],
  ["jash", "Jashore", "Khulna", 52, 371, 7, 110, 23, 250],
  ["bager", "Bagerhat", "Khulna", 51, 318, 6, 108, 13, 150],
  ["mag", "Magura", "Khulna", 50, 287, 6, 105, 11, 130],
  ["chuad", "Chuadanga", "Khulna", 42, 196, 4, 106, 9, 110],
  ["jhen", "Jhenaidah", "Khulna", 41, 208, 4, 105, 10, 120],
  ["meher", "Meherpur", "Khulna", 34, 118, 2, 104, 6, 80],
  ["narail", "Narail", "Khulna", 33, 97, 2, 102, 5, 70],

  // Rajshahi Division (8)
  ["raj", "Rajshahi", "Rajshahi", 50, 412, 7, 98, 39, 440],
  ["nat", "Natore", "Rajshahi", 49, 264, 5, 96, 12, 140],
  ["chap", "Chapainawabganj", "Rajshahi", 48, 241, 5, 94, 10, 120],
  ["pab", "Pabna", "Rajshahi", 48, 336, 6, 101, 20, 230],
  ["bog", "Bogura", "Rajshahi", 47, 358, 6, 99, 26, 290],
  ["naogaon", "Naogaon", "Rajshahi", 46, 312, 5, 92, 19, 220],
  ["sir", "Sirajganj", "Rajshahi", 46, 289, 4, 103, 17, 200],
  ["joyp", "Joypurhat", "Rajshahi", 45, 178, 4, 91, 8, 100],

  // Rangpur Division (8)
  ["din", "Dinajpur", "Rangpur", 45, 341, 5, 88, 25, 280],
  ["rang", "Rangpur", "Rangpur", 44, 377, 5, 90, 31, 350],
  ["kur", "Kurigram", "Rangpur", 44, 256, 4, 86, 12, 140],
  ["gaib", "Gaibandha", "Rangpur", 43, 268, 4, 87, 14, 160],
  ["lal", "Lalmonirhat", "Rangpur", 42, 194, 3, 84, 9, 110],
  ["nil", "Nilphamari", "Rangpur", 42, 221, 3, 85, 11, 130],
  ["panch", "Panchagarh", "Rangpur", 41, 156, 3, 82, 7, 90],
  ["thak", "Thakurgaon", "Rangpur", 41, 203, 3, 83, 10, 120],

  // Sylhet Division (4)
  ["syl", "Sylhet", "Sylhet", 80, 606, 200, 160, 29, 360],
  ["sun", "Sunamganj", "Sylhet", 47, 318, 7, 152, 16, 190],
  ["hab", "Habiganj", "Sylhet", 46, 284, 6, 151, 15, 180],
  ["mou", "Moulvibazar", "Sylhet", 45, 262, 6, 153, 14, 170],

  // Mymensingh Division (4)
  ["mymp", "Mymensingh", "Mymensingh", 43, 431, 6, 141, 34, 380],
  ["jam", "Jamalpur", "Mymensingh", 39, 287, 4, 139, 18, 210],
  ["net", "Netrokona", "Mymensingh", 38, 236, 3, 136, 13, 150],
  ["sher", "Sherpur", "Mymensingh", 36, 174, 3, 134, 9, 110],
];

const SEEN = new Set<string>();
const UNIQUE: RawDistrict[] = [];

for (const [id, name, division, score, cases, change, rain, bedsFree, bedsTotal] of RAW) {
  const key = name.toLowerCase();
  if (SEEN.has(key)) continue;
  SEEN.add(key);
  UNIQUE.push({ id, name, division, score, cases, change, rain, bedsFree, bedsTotal });
}

const WEEKDAYS = ["Tmrw", "Fri", "Sat", "Sun", "Mon", "Tue", "Wed"];

function buildForecast(score: number, change: number): ForecastDay[] {
  return WEEKDAYS.map((day, i) => {
    const drift = (change > 20 ? 4 : change > 0 ? 1.5 : -2) * (i + 1) * 0.6;
    const score2 = Math.max(5, Math.min(99, Math.round(score + drift)));
    return { day, level: riskLevelForScore(score2), score: score2 };
  });
}

function buildReasons(d: RawDistrict, level: RiskLevel): string[] {
  const reasons = [
    `${d.cases.toLocaleString()} cases in the last 7 days`,
    `cases ${d.change >= 0 ? "up" : "down"} ${Math.abs(d.change)}% on last week`,
    `${d.change > 20 ? "heavy" : "moderate"} rain (${d.rain} mm this week)`,
  ];
  const freePct = d.bedsTotal > 0 ? Math.round((d.bedsFree / d.bedsTotal) * 100) : 0;
  if (level !== "low") reasons.push(`only ${freePct}% of dengue beds free`);
  return reasons;
}

export const districts: District[] = UNIQUE.map((r) => {
  const level = riskLevelForScore(r.score);
  const bedsFreePct = r.bedsTotal > 0 ? r.bedsFree / r.bedsTotal : 0;
  return {
    id: r.id,
    name: r.name,
    division: r.division,
    riskLevel: level,
    riskScore: r.score,
    cases7d: r.cases,
    changePct: r.change,
    rainfallMm: r.rain,
    bedsFreePct,
    bedsFree: r.bedsFree,
    bedsTotal: r.bedsTotal,
    riskReasons: buildReasons(r, level),
    forecast: buildForecast(r.score, r.change),
  };
});

/** Counts per risk level, for the stat tiles on the map sidebar. */
export function riskCounts(list: District[]): Record<RiskLevel, number> {
  const counts: Record<RiskLevel, number> = {
    "very-high": 0,
    high: 0,
    moderate: 0,
    low: 0,
  };
  for (const d of list) counts[d.riskLevel] += 1;
  return counts;
}
