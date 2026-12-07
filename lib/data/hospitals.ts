/**
 * Sample hospital data (73 hospitals in the prototype deck).
 * `distanceKm` is used by the Hospital Allocation ranking on /hospitals.
 */

import type { Hospital } from "../types";

type RawHospital = [
  name: string,
  district: string,
  type: Hospital["type"],
  bedsTotal: number,
  bedsFree: number,
  icuTotal: number,
  icuFree: number,
  distanceKm: number,
  phone: string,
];

const RAW: RawHospital[] = [
  // ── Dhaka ──────────────────────────────────────────────────────────────
  ["DNCC Dedicated Hospital, Mohakhali", "Dhaka", "Government", 300, 57, 20, 6, 19.0, "01000-000006"],
  ["Mugda Medical College Hospital", "Dhaka", "Government", 500, 32, 24, 4, 14.7, "01000-000002"],
  ["Sir Salimullah Medical College Mitford Hospital", "Dhaka", "Government", 750, 14, 30, 2, 11.2, "01000-000003"],
  ["Shaheed Suhrawardy Medical College Hospital", "Dhaka", "Government", 600, 11, 28, 0, 8.4, "01000-000004"],
  ["Dhaka Medical College Hospital", "Dhaka", "Government", 800, 0, 36, 0, 6.1, "01000-000001"],
  ["Bangabandhu Sheikh Mujib Medical University", "Dhaka", "Government", 900, 24, 40, 3, 5.8, "01000-000005"],
  ["Apollo Hospitals Dhaka", "Dhaka", "Private", 250, 41, 22, 7, 12.5, "01000-000010"],
  ["United Hospital Ltd", "Dhaka", "Private", 300, 48, 26, 9, 16.3, "01000-000011"],
  ["Square Hospitals Ltd", "Dhaka", "Private", 350, 62, 30, 11, 10.9, "01000-000012"],
  ["Evercare Hospital Dhaka", "Dhaka", "Private", 280, 37, 24, 5, 21.4, "01000-000013"],

  // ── Gazipur ────────────────────────────────────────────────────────────
  ["Gazipur District Sadar Hospital", "Gazipur", "Government", 250, 44, 10, 2, 0, "01000-000020"],
  ["Chandana Thana Health Complex", "Gazipur", "Government", 60, 9, 0, 0, 18.2, "01000-000021"],
  ["Kaliakair Upazila Health Complex", "Gazipur", "Government", 50, 7, 0, 0, 24.6, "01000-000022"],

  // ── Narayanganj ────────────────────────────────────────────────────────
  ["Narayanganj General Hospital", "Narayanganj", "Government", 200, 26, 12, 3, 0, "01000-000030"],
  ["Fatema Hospital, Narayanganj", "Narayanganj", "Private", 80, 14, 6, 2, 3.4, "01000-000031"],
  ["Bandar Upazila Health Complex", "Narayanganj", "Government", 45, 5, 0, 0, 11.8, "01000-000032"],

  // ── Chattogram ─────────────────────────────────────────────────────────
  ["Chattogram Medical College Hospital", "Chattogram", "Government", 850, 18, 34, 2, 0, "01000-000040"],
  ["Chattogram General Hospital", "Chattogram", "Government", 600, 9, 24, 0, 4.2, "01000-000041"],
  ["ICDDRB Dhaka Hospital, Chattogram Unit", "Chattogram", "Government", 120, 21, 14, 5, 6.7, "01000-000042"],
  ["Parkview Hospital, Chattogram", "Chattogram", "Private", 150, 27, 12, 4, 5.1, "01000-000043"],
  ["Mount Adora Hospital, Chattogram", "Chattogram", "Private", 180, 33, 16, 6, 8.9, "01000-000044"],

  // ── Cox's Bazar ────────────────────────────────────────────────────────
  ["Cox's Bazar District Sadar Hospital", "Cox's Bazar", "Government", 220, 12, 10, 1, 0, "01000-000050"],
  ["Islamia General Hospital, Cox's Bazar", "Cox's Bazar", "Private", 70, 11, 6, 2, 2.8, "01000-000051"],
  ["Chakaria Upazila Health Complex", "Cox's Bazar", "Government", 40, 3, 0, 0, 32.5, "01000-000052"],

  // ── Sylhet ─────────────────────────────────────────────────────────────
  ["Sylhet MAG Osmani Medical College Hospital", "Sylhet", "Government", 700, 8, 28, 1, 0, "01000-000060"],
  ["Maulvibazar District Sadar Hospital", "Sylhet", "Government", 180, 59, 8, 4, 45.0, "01000-000061"],
  ["Sunamganj District Sadar Hospital", "Sylhet", "Government", 150, 22, 6, 2, 51.3, "01000-000062"],
  ["Habiganj District Sadar Hospital", "Sylhet", "Government", 140, 19, 6, 1, 63.7, "01000-000063"],

  // ── Barishal ───────────────────────────────────────────────────────────
  ["Barishal Medical College Hospital", "Barishal", "Government", 500, 27, 20, 3, 0, "01000-000070"],
  ["Barishal Sadar Hospital", "Barishal", "Government", 250, 14, 10, 1, 3.6, "01000-000071"],
  ["Bhola District Sadar Hospital", "Barishal", "Government", 120, 9, 4, 1, 74.2, "01000-000072"],
  ["Patuakhali District Sadar Hospital", "Barishal", "Government", 130, 11, 5, 1, 58.9, "01000-000073"],
  ["Pirojpur 250 Bed Hospital", "Barishal", "Government", 250, 19, 8, 2, 41.5, "01000-000074"],

  // ── Khulna ─────────────────────────────────────────────────────────────
  ["Khulna Medical College Hospital", "Khulna", "Government", 550, 37, 22, 4, 0, "01000-000080"],
  ["Khulna District Sadar Hospital", "Khulna", "Government", 300, 16, 12, 2, 4.8, "01000-000081"],
  ["Satkhira Medical College Hospital", "Khulna", "Government", 250, 15, 10, 2, 71.4, "01000-000082"],
  ["Jashore 250 Bed Hospital", "Khulna", "Government", 250, 23, 10, 3, 118.0, "01000-000083"],
  ["Bagerhat District Sadar Hospital", "Khulna", "Government", 100, 13, 4, 1, 62.3, "01000-000084"],

  // ── Rajshahi ───────────────────────────────────────────────────────────
  ["Rajshahi Medical College Hospital", "Rajshahi", "Government", 650, 39, 26, 5, 0, "01000-000090"],
  ["Rajshahi District Sadar Hospital", "Rajshahi", "Government", 280, 17, 10, 2, 5.2, "01000-000091"],
  ["Bogura 250 Bed Hospital", "Rajshahi", "Government", 250, 26, 10, 3, 76.8, "01000-000092"],
  ["Pabna General Hospital", "Rajshahi", "Government", 200, 20, 8, 2, 101.5, "01000-000093"],
  ["Naogaon 250 Bed Hospital", "Rajshahi", "Government", 250, 19, 8, 1, 88.4, "01000-000094"],

  // ── Rangpur ────────────────────────────────────────────────────────────
  ["Rangpur Medical College Hospital", "Rangpur", "Government", 600, 31, 24, 4, 0, "01000-000100"],
  ["Dinajpur Medical College Hospital", "Rangpur", "Government", 500, 25, 20, 3, 58.6, "01000-000101"],
  ["Kurigram District Sadar Hospital", "Rangpur", "Government", 120, 12, 4, 1, 132.7, "01000-000102"],
  ["Gaibandha District Sadar Hospital", "Rangpur", "Government", 130, 14, 5, 1, 158.3, "01000-000103"],
  ["Nilphamari District Sadar Hospital", "Rangpur", "Government", 110, 11, 4, 1, 97.1, "01000-000104"],
  ["Lalmonirhat District Sadar Hospital", "Rangpur", "Government", 100, 9, 4, 0, 118.9, "01000-000105"],
  ["Thakurgaon 100 Bed Hospital", "Rangpur", "Government", 100, 10, 4, 1, 176.2, "01000-000106"],
  ["Panchagarh 100 Bed Hospital", "Rangpur", "Government", 100, 7, 3, 0, 214.5, "01000-000107"],

  // ── Mymensingh ─────────────────────────────────────────────────────────
  ["Mymensingh Medical College Hospital", "Mymensingh", "Government", 650, 34, 26, 4, 0, "01000-000110"],
  ["Jamalpur 250 Bed Hospital", "Mymensingh", "Government", 250, 18, 8, 2, 74.3, "01000-000111"],
  ["Netrokona District Sadar Hospital", "Mymensingh", "Government", 120, 13, 4, 1, 58.9, "01000-000112"],
  ["Sherpur 100 Bed Hospital", "Mymensingh", "Government", 100, 9, 3, 1, 89.6, "01000-000113"],

  // ── Cumilla ────────────────────────────────────────────────────────────
  ["Cumilla Medical College Hospital", "Cumilla", "Government", 500, 33, 20, 4, 0, "01000-000120"],
  ["Cumilla 250 Bed Hospital", "Cumilla", "Government", 250, 15, 8, 2, 4.1, "01000-000121"],
  ["Chandpur 100 Bed Hospital", "Cumilla", "Government", 100, 16, 4, 1, 54.8, "01000-000122"],
  ["Feni 250 Bed Hospital", "Cumilla", "Government", 250, 22, 8, 2, 47.2, "01000-000123"],
  ["Noakhali 250 Bed Hospital", "Cumilla", "Government", 250, 24, 8, 1, 68.4, "01000-000124"],

  // ── Faridpur ───────────────────────────────────────────────────────────
  ["Faridpur Medical College Hospital", "Faridpur", "Government", 450, 18, 18, 3, 0, "01000-000130"],
  ["Gopalganj 100 Bed Hospital", "Faridpur", "Government", 100, 12, 4, 1, 72.5, "01000-000131"],
  ["Shariatpur 100 Bed Hospital", "Faridpur", "Government", 100, 11, 4, 1, 63.9, "01000-000132"],
  ["Rajbari 100 Bed Hospital", "Faridpur", "Government", 100, 9, 3, 0, 58.1, "01000-000133"],

  // ── Tangail ────────────────────────────────────────────────────────────
  ["Tangail 250 Bed Hospital", "Tangail", "Government", 250, 30, 10, 3, 0, "01000-000140"],
  ["Mymensingh Medical, Tangail Unit", "Tangail", "Government", 120, 14, 6, 2, 34.7, "01000-000141"],

  // ── Kushtia ────────────────────────────────────────────────────────────
  ["Kushtia 250 Bed Hospital", "Kushtia", "Government", 250, 14, 8, 2, 0, "01000-000150"],
  ["Jhenaidah 250 Bed Hospital", "Kushtia", "Government", 250, 10, 8, 1, 42.6, "01000-000151"],
  ["Magura 100 Bed Hospital", "Kushtia", "Government", 100, 11, 4, 1, 68.3, "01000-000152"],
];

export const hospitals: Hospital[] = RAW.map(
  (
    [
      name,
      district,
      type,
      bedsTotal,
      bedsFree,
      icuTotal,
      icuFree,
      distanceKm,
      phone,
    ],
    i,
  ) => ({
    id: `h${i + 1}`,
    name,
    district,
    type,
    bedsTotal,
    bedsFree,
    icuTotal,
    icuFree,
    distanceKm,
    phone,
  }),
);
