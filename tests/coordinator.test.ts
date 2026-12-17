import { describe, it, expect, vi } from "vitest";
import * as supplyAgent from "@/lib/agents/supply";
import { buildPlan } from "@/lib/agents/coordinator";
import type {
  District,
  Hospital,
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
  lat: 24.00,
  lng: 90.42,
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

const fullHospital: Hospital = {
  id: "h1",
  name: "Dhaka Test Hospital",
  district: "dhaka",
  lat: 23.81,
  lng: 90.41,
  dengueBeds: 100,
  freeBeds: 5,
  icuBeds: 10,
  icuFree: 1,
  phone: "00000000000",
  type: "Government",
};

const availableHospital: Hospital = {
  ...fullHospital,
  id: "h2",
  name: "Gazipur Test Hospital",
  district: "gazipur",
  lat: 24.00,
  lng: 90.42,
  freeBeds: 50,
  icuFree: 5,
};

const hospitals = [
  fullHospital,
  availableHospital,
];

const pharmacy: Pharmacy = {
  id: "p1",
  name: "Dhaka Test Pharmacy",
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
  name: "Gazipur Test Pharmacy",
  district: "gazipur",
  stock: {
    saline: 300,
    ors: 100,
    paracetamol: 100,
    ns1Kit: 100,
  },
};

const pharmacies = [
  pharmacy,
  donorPharmacy,
];

describe("Coordinator Agent", () => {
  it("generates an action plan", () => {
    const result = buildPlan(
      "dhaka", districts, hospitals, pharmacies, risk
    );

    expect(result.length).toBeGreaterThan(0);
  });

  it("creates a risk update action", () => {
    const result = buildPlan(
      "dhaka", districts, hospitals, pharmacies, risk
    );

    expect(
      result.some((a) => a.agent === "Risk")
    ).toBe(true);
  });

  it("creates a hospital redistribution action", () => {
    const result = buildPlan(
      "dhaka", districts, hospitals, pharmacies, risk
    );

    expect(
      result.some((a) => a.agent === "Hospital")
    ).toBe(true);
  });

  it("creates a medicine transfer action", () => {
    const result = buildPlan(
      "dhaka", districts, hospitals, pharmacies, risk
    );

    expect(
      result.some((a) => a.agent === "Supply")
    ).toBe(true);
  });

  it("sets all new actions to pending approval", () => {
    const result = buildPlan(
      "dhaka", districts, hospitals, pharmacies, risk
    );

    expect(result.length).toBeGreaterThan(0);

    expect(
      result.every((a) => a.status === "pending")
    ).toBe(true);
  });

  it("returns an empty plan for an unknown district", () => {
    const result = buildPlan(
      "unknown", districts, hospitals, pharmacies, risk
    );

    expect(result).toHaveLength(0);
  });

  it("handles missing risk information", () => {
    const result = buildPlan(
      "dhaka", districts, hospitals, pharmacies, {}
    );

    expect(result).toHaveLength(0);
  });

  it("provides a reason for every action", () => {
    const result = buildPlan(
      "dhaka", districts, hospitals, pharmacies, risk
    );

    expect(result.length).toBeGreaterThan(0);

    expect(
      result.every((a) => a.reason.length > 0)
    ).toBe(true);
  });

  it("avoids hospital transfers when capacity is sufficient", () => {
    const result = buildPlan(
      "dhaka",
      districts,
      [
        { ...fullHospital, freeBeds: 50 },
        availableHospital,
      ],
      pharmacies,
      risk
    );

    expect(
      result.some((a) => a.agent === "Hospital")
    ).toBe(false);
  });

  it("avoids medicine transfers without spare stock", () => {
    const result = buildPlan(
      "dhaka",
      districts,
      hospitals,
      [pharmacy],
      risk
    );

    expect(
      result.some((a) => a.agent === "Supply")
    ).toBe(false);
  });
});

describe("Coordinator Agent - Additional Tests", () => {
  it("uses the district ID when the donor district name is missing", () => {
    const spy = vi.spyOn(supplyAgent, "findShortages")
      .mockReturnValue([
        {
          districtId: "dhaka",
          medicine: "saline",
          pharmaciesShort: 1,
          pharmaciesTotal: 1,
          fromDistrictId: "unknown-donor",
          units: 50,
        } as ReturnType<typeof supplyAgent.findShortages>[number],
      ]);

    try {
      const result = buildPlan(
        "dhaka",
        districts,
        hospitals,
        pharmacies,
        risk
      );

      const supplyAction = result.find(
        (a) => a.agent === "Supply"
      );

      expect(supplyAction).toBeDefined();
      expect(supplyAction?.title).toContain("unknown-donor");
      expect(supplyAction?.status).toBe("pending");
    } finally {
      spy.mockRestore();
    }
  });
});

describe("Coordinator Agent - Hospital Distance Sorting", () => {
  it("selects the nearest eligible hospital", () => {
    const fartherHospital: Hospital = {
      ...availableHospital,
      id: "h3",
      name: "Farther Test Hospital",
      lat: 24.30,
      lng: 90.42,
      freeBeds: 60,
    };

    const result = buildPlan(
      "dhaka",
      districts,
      [
        fullHospital,
        fartherHospital,
        availableHospital,
      ],
      pharmacies,
      risk
    );

    const hospitalAction = result.find(
      (a) => a.agent === "Hospital"
    );

    expect(hospitalAction).toBeDefined();

    expect(hospitalAction?.title).toContain(
      availableHospital.name
    );

    expect(hospitalAction?.title).not.toContain(
      fartherHospital.name
    );

    expect(hospitalAction?.status).toBe("pending");
  });
});