import { describe, it, expect } from "vitest";
import {
  levelFromScore,
  assessDistrict,
  assessAll,
} from "@/lib/agents/risk";
import { districts } from "./fixtures";

describe("Risk Prediction Agent", () => {
  it("classifies low risk correctly", () => {
    expect(levelFromScore(20)).toBe("low");
  });

  it("classifies moderate risk correctly", () => {
    expect(levelFromScore(30)).toBe("moderate");
  });

  it("classifies high risk correctly", () => {
    expect(levelFromScore(50)).toBe("high");
  });

  it("classifies very high risk correctly", () => {
    expect(levelFromScore(70)).toBe("very-high");
  });

  it("calculates the expected outbreak score", () => {
    const result = assessDistrict(districts[0]);
    expect(result.score).toBe(100);
    expect(result.level).toBe("very-high");
  });

  it("identifies a low-risk district", () => {
    const result = assessDistrict(districts[1]);
    expect(result.level).toBe("low");
  });

  it("generates a seven-day forecast", () => {
    const result = assessDistrict(districts[0]);
    expect(result.forecast).toHaveLength(7);
  });

  it("provides reasons for risk prediction", () => {
    const result = assessDistrict(districts[0]);
    expect(result.reasons.length).toBeGreaterThan(0);
  });

  it("handles zero previous dengue cases", () => {
    const result = assessDistrict({
      ...districts[0],
      casesPrev7d: 0,
    });

    expect(Number.isFinite(result.growth)).toBe(true);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it("assesses multiple districts", () => {
    const result = assessAll(districts);

    expect(Object.keys(result)).toHaveLength(2);
    expect(result.dhaka.level).toBe("very-high");
    expect(result.gazipur.level).toBe("low");
  });
});