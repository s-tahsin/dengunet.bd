import { describe, it, expect } from "vitest";
import { recommendHospitals } from "@/lib/agents/hospital";
import type { Hospital } from "@/types";
import { districts } from "./fixtures";

const hospital: Hospital = {
  id: "h1",
  name: "Test Hospital",
  district: districts[0].id,
  lat: districts[0].lat,
  lng: districts[0].lng,
  dengueBeds: 100,
  freeBeds: 30,
  icuBeds: 10,
  icuFree: 5,
  phone: "00000000000",
  type: "Government",
};

const request = {
  districtId: districts[0].id,
  severity: "mild" as const,
  needsIcu: false,
};

describe("Hospital Allocation Agent", () => {
  it("recommends an available hospital", () => {
    const result = recommendHospitals(
      request, districts, [hospital]
    );

    expect(result).toHaveLength(1);
    expect(result[0].hospital.id).toBe("h1");
  });

  it("excludes hospitals with no free beds", () => {
    const result = recommendHospitals(
      request,
      districts,
      [{ ...hospital, freeBeds: 0 }]
    );

    expect(result).toHaveLength(0);
  });

  it("excludes hospitals without free ICU beds when required", () => {
    const result = recommendHospitals(
      { ...request, needsIcu: true },
      districts,
      [{ ...hospital, icuFree: 0 }]
    );

    expect(result).toHaveLength(0);
  });

  it("recommends hospitals with available ICU beds", () => {
    const result = recommendHospitals(
      { ...request, needsIcu: true },
      districts,
      [hospital]
    );

    expect(result).toHaveLength(1);
    expect(result[0].hospital.icuFree)
      .toBeGreaterThan(0);
  });

  it("ranks hospitals with more free beds higher", () => {
    const result = recommendHospitals(
      request,
      districts,
      [
        { ...hospital, id: "h2", freeBeds: 5 },
        hospital,
      ]
    );

    expect(result[0].hospital.id).toBe("h1");
  });

  it("returns a maximum of three recommendations", () => {
    const hospitals = Array.from(
      { length: 5 },
      (_, i) => ({
        ...hospital,
        id: `hospital-${i}`,
      })
    );

    const result = recommendHospitals(
      request, districts, hospitals
    );

    expect(result).toHaveLength(3);
  });

  it("returns no results for an unknown district", () => {
    const result = recommendHospitals(
      { ...request, districtId: "unknown" },
      districts,
      [hospital]
    );

    expect(result).toHaveLength(0);
  });

  it("handles an empty hospital list", () => {
    const result = recommendHospitals(
      request, districts, []
    );

    expect(result).toHaveLength(0);
  });

  it("provides reasons for recommendations", () => {
    const result = recommendHospitals(
      request, districts, [hospital]
    );

    expect(result[0].reasons.length)
      .toBeGreaterThan(0);
  });

  it("excludes distant hospitals for mild cases", () => {
    const result = recommendHospitals(
      request,
      districts,
      [{
        ...hospital,
        district: "other-district",
        lat: districts[0].lat + 1,
      }]
    );

    expect(result).toHaveLength(0);
  });
});

describe("Hospital Allocation Agent - Additional Tests", () => {
  it("prioritizes hospitals with ICU facilities for severe cases", () => {
    const result = recommendHospitals(
      { ...request, severity: "severe", needsIcu: false },
      districts,
      [
        { ...hospital, id: "no-icu", icuBeds: 0, icuFree: 0 },
        { ...hospital, id: "with-icu" }
      ]
    );

    expect(result).toHaveLength(2);
    expect(result[0].hospital.id).toBe("with-icu");
    expect(result[0].reasons).toContain(
      "has an ICU if the patient gets worse"
    );
    expect(result[0].score - result[1].score).toBe(20);
  });

  it("allows severe cases without immediate ICU need at hospitals without ICU", () => {
    const result = recommendHospitals(
      { ...request, severity: "severe", needsIcu: false },
      districts,
      [{ ...hospital, icuBeds: 0, icuFree: 0 }]
    );

    expect(result).toHaveLength(1);
    expect(result[0].reasons).not.toContain(
      "has an ICU if the patient gets worse"
    );
  });

  it("warns when a hospital is almost full", () => {
    const result = recommendHospitals(
      request,
      districts,
      [{ ...hospital, freeBeds: 5 }]
    );

    expect(result).toHaveLength(1);
    expect(result[0].reasons).toContain(
      "almost full, expect a wait"
    );
  });

  it("allows hospitals within 120 km for severe cases", () => {
    const result = recommendHospitals(
      { ...request, severity: "severe", needsIcu: false },
      districts,
      [{
        ...hospital,
        district: "other-district",
        lat: districts[0].lat + 1
      }]
    );

    expect(result).toHaveLength(1);
    expect(result[0].distanceKm).toBeGreaterThan(60);
    expect(result[0].distanceKm).toBeLessThan(120);
  });
});