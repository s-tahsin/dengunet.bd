import { describe, it, expect } from "vitest";
import {
  findShortages,
  LOW_STOCK,
} from "@/lib/agents/supply";
import type {
  District,
  Pharmacy,
  RiskResult,
} from "@/types";

const affected: District = {
  id: "dhaka",
  name: "Dhaka",
  division: "Dhaka",
  lat: 23.81,
  lng: 90.41,
  cases7d: 1000,
  casesPrev7d: 500,
  rainfall7dMm: 150,
  dengueBeds: 100,
  freeBeds: 5,
};

const donor: District = {
  ...affected,
  id: "gazipur",
  name: "Gazipur",
  cases7d: 10,
  casesPrev7d: 10,
  rainfall7dMm: 5,
  freeBeds: 80,
};

const districts = [affected, donor];

const risk: Record<string, RiskResult> = {
  dhaka: {
    districtId: "dhaka",
    score: 100,
    level: "very-high",
    growth: 2,
    reasons: ["High dengue cases"],
    forecast: [],
  },
  gazipur: {
    districtId: "gazipur",
    score: 10,
    level: "low",
    growth: 1,
    reasons: ["Low dengue cases"],
    forecast: [],
  },
};

const pharmacy: Pharmacy = {
  id: "p1",
  name: "Test Pharmacy",
  district: "dhaka",
  area: "Test Area",
  lat: 23.81,
  lng: 90.41,
  stock: {
    saline: 10,
    ors: 100,
    paracetamol: 100,
    ns1Kit: 100,
  },
  open24h: true,
  phone: "00000000000",
};

const donorPharmacy: Pharmacy = {
  ...pharmacy,
  id: "p2",
  district: "gazipur",
  stock: {
    saline: 300,
    ors: 100,
    paracetamol: 100,
    ns1Kit: 100,
  },
};

describe("Supply Monitoring Agent", () => {
  it("uses the correct low-stock threshold", () => {
    expect(LOW_STOCK).toBe(40);
  });

  it("detects medicine shortages in high-risk districts", () => {
    const result = findShortages(
      districts, [pharmacy], risk
    );

    expect(result).toHaveLength(1);
    expect(result[0].medicine).toBe("saline");
    expect(result[0].districtId).toBe("dhaka");
  });

  it("does not flag medicine with sufficient stock", () => {
    const result = findShortages(
      districts,
      [{
        ...pharmacy,
        stock: { ...pharmacy.stock, saline: 100 },
      }],
      risk
    );

    expect(result).toHaveLength(0);
  });

  it("does not flag shortages in low-risk districts", () => {
    const result = findShortages(
      districts,
      [pharmacy],
      {
        ...risk,
        dhaka: { ...risk.dhaka, level: "low" },
      }
    );

    expect(result).toHaveLength(0);
  });

  it("identifies a suitable donor district", () => {
    const result = findShortages(
      districts,
      [pharmacy, donorPharmacy],
      risk
    );

    expect(result[0].fromDistrictId).toBe("gazipur");
  });

  it("calculates available transfer units correctly", () => {
    const result = findShortages(
      districts,
      [pharmacy, donorPharmacy],
      risk
    );

    expect(result[0].units).toBe(200);
  });

  it("limits medicine transfers to 500 units", () => {
    const result = findShortages(
      districts,
      [
        pharmacy,
        {
          ...donorPharmacy,
          stock: {
            ...donorPharmacy.stock,
            saline: 1000,
          },
        },
      ],
      risk
    );

    expect(result[0].units).toBe(500);
  });

  it("handles shortages without an available donor", () => {
    const result = findShortages(
      districts, [pharmacy], risk
    );

    expect(result[0].fromDistrictId).toBeNull();
    expect(result[0].units).toBe(0);
  });

  it("handles an empty pharmacy list", () => {
    const result = findShortages(
      districts, [], risk
    );

    expect(result).toHaveLength(0);
  });

  it("detects shortages affecting at least half of pharmacies", () => {
    const result = findShortages(
      districts,
      [
        pharmacy,
        {
          ...pharmacy,
          id: "p3",
          stock: {
            ...pharmacy.stock,
            saline: 100,
          },
        },
      ],
      risk
    );

    expect(result).toHaveLength(1);
    expect(result[0].pharmaciesShort).toBe(1);
    expect(result[0].pharmaciesTotal).toBe(2);
  });
});

describe("Supply Monitoring Agent - Additional Tests", () => {
  it("handles shortages when no eligible donor district exists", () => {
    const result = findShortages(
      [affected],
      [pharmacy],
      {
        dhaka: risk.dhaka,
      }
    );

    expect(result).toHaveLength(1);
    expect(result[0].districtId).toBe("dhaka");
    expect(result[0].medicine).toBe("saline");
    expect(result[0].fromDistrictId).toBeNull();
    expect(result[0].units).toBe(0);
  });
});