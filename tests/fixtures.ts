import type { District, Hospital, Pharmacy } from "@/types";

export const districts: District[] = [
  {
    id: "dhaka",
    name: "Dhaka",
    division: "Dhaka",
    lat: 23.8103,
    lng: 90.4125,
    cases7d: 1000,
    casesPrev7d: 500,
    rainfall7dMm: 150,
    dengueBeds: 100,
    freeBeds: 5,
  },
  {
    id: "gazipur",
    name: "Gazipur",
    division: "Dhaka",
    lat: 23.9999,
    lng: 90.4203,
    cases7d: 20,
    casesPrev7d: 25,
    rainfall7dMm: 10,
    dengueBeds: 100,
    freeBeds: 60,
  },
];

export const hospitals: Hospital[] = [
  {
    id: "h1",
    name: "Test Dhaka Hospital",
    district: "dhaka",
    lat: 23.8103,
    lng: 90.4125,
    dengueBeds: 100,
    freeBeds: 5,
    icuBeds: 10,
    icuFree: 0,
    phone: "00000000000",
    type: "Government",
  },
  {
    id: "h2",
    name: "Test Gazipur Hospital",
    district: "gazipur",
    lat: 23.9999,
    lng: 90.4203,
    dengueBeds: 100,
    freeBeds: 60,
    icuBeds: 10,
    icuFree: 5,
    phone: "00000000000",
    type: "Government",
  },
];

export const pharmacies: Pharmacy[] = [
  {
    id: "p1",
    name: "Test Dhaka Pharmacy",
    district: "dhaka",
    area: "Dhaka",
    lat: 23.8103,
    lng: 90.4125,
    stock: {
      saline: 10,
      ors: 20,
      paracetamol: 15,
      ns1Kit: 5,
    },
    open24h: true,
    phone: "00000000000",
  },
  {
    id: "p2",
    name: "Test Gazipur Pharmacy",
    district: "gazipur",
    area: "Gazipur",
    lat: 23.9999,
    lng: 90.4203,
    stock: {
      saline: 500,
      ors: 400,
      paracetamol: 300,
      ns1Kit: 200,
    },
    open24h: true,
    phone: "00000000000",
  },
];