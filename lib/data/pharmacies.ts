/**
 * Sample pharmacy data. `units: null` renders as "Out" in the stock table.
 */

import type { Pharmacy } from "../types";

type RawPharmacy = [
  name: string,
  district: string,
  area: string,
  open24h: boolean,
  phone: string,
  saline: number | null,
  ors: number | null,
  paracetamol: number | null,
  testkit: number | null,
];

const RAW: RawPharmacy[] = [
  // Dhaka
  ["Dhanmondi Medicine Corner", "Dhaka", "Dhanmondi", false, "01000-000095", 299, 18, 89, 22],
  ["Mirpur Medicine Corner", "Dhaka", "Mirpur", false, "01000-000096", null, 15, 91, 24],
  ["Uttara Medicine Corner", "Dhaka", "Uttara", false, "01000-000097", 14, 126, 29, 6],
  ["Jatrabari Medicine Corner", "Dhaka", "Jatrabari", true, "01000-000098", 219, 6, null, 16],
  ["Mohammadpur Medicine Corner", "Dhaka", "Mohammadpur", false, "01000-000099", null, null, 18, 19],
  ["Badda Medicine Corner", "Dhaka", "Badda", false, "01000-000100", 134, 27, null, 26],
  ["Gulshan Pharmacy", "Dhaka", "Gulshan", true, "01000-000101", 187, 64, 142, 41],

  // Chattogram
  ["Agrabad Medicine Corner", "Chattogram", "Agrabad", true, "01000-000110", 21, 8, 47, 12],
  ["Pahartali Medicine Corner", "Chattogram", "Pahartali", false, "01000-000111", 64, 19, 73, 18],
  ["Khulshi Pharmacy", "Chattogram", "Khulshi", false, "01000-000112", null, 7, 38, 9],

  // Gazipur
  ["Joydebpur Medicine Corner", "Gazipur", "Joydebpur", false, "01000-000120", 48, 11, 62, 14],
  ["Tongi Pharmacy", "Gazipur", "Tongi", true, "01000-000121", 12, 4, 55, 8],

  // Narayanganj
  ["Fatullah Medicine Corner", "Narayanganj", "Fatullah", false, "01000-000130", 76, 23, 81, 17],
  ["Sonargaon Pharmacy", "Narayanganj", "Sonargaon", false, "01000-000131", 9, 3, 44, 6],

  // Sylhet
  ["Ambarkhana Medicine Corner", "Sylhet", "Ambarkhana", false, "01000-000140", 54, 16, 68, 21],
  ["Subid Bazar Pharmacy", "Sylhet", "Subid Bazar", true, "01000-000141", null, 5, 31, 7],

  // Barishal
  ["Sadar Road Pharmacy", "Barishal", "Sadar Road", false, "01000-000150", 67, 21, 74, 19],
  ["Nathullabad Medicine Corner", "Barishal", "Nathullabad", false, "01000-000151", 18, 6, 52, 11],

  // Khulna
  ["Khalishpur Medicine Corner", "Khulna", "Khalishpur", false, "01000-000160", 43, 14, 58, 13],
  ["Sonadanga Pharmacy", "Khulna", "Sonadanga", true, "01000-000161", 11, 2, 36, 5],

  // Rajshahi
  ["Shaheb Bazar Pharmacy", "Rajshahi", "Shaheb Bazar", false, "01000-000170", 88, 27, 96, 24],
  ["Uposhohor Medicine Corner", "Rajshahi", "Uposhohor", false, "01000-000171", 26, 9, 61, 15],

  // Rangpur
  ["Jail Road Pharmacy", "Rangpur", "Jail Road", false, "01000-000180", 37, 12, 49, 12],
  ["Dhap Jail Road Medicine Corner", "Rangpur", "Dhap", false, "01000-000181", null, 4, 27, 6],

  // Mymensingh
  ["Ganginar Par Pharmacy", "Mymensingh", "Ganginar Par", false, "01000-000190", 59, 17, 66, 16],
  ["Charpara Medicine Corner", "Mymensingh", "Charpara", false, "01000-000191", 15, 5, 42, 9],
];

export const pharmacies: Pharmacy[] = RAW.map(
  ([name, district, area, open24h, phone, saline, ors, paracetamol, testkit], i) => ({
    id: `p${i + 1}`,
    name,
    district,
    area,
    open24h,
    phone,
    stock: [
      { medicine: "saline", units: saline },
      { medicine: "ors", units: ors },
      { medicine: "paracetamol", units: paracetamol },
      { medicine: "testkit", units: testkit },
    ],
  }),
);
