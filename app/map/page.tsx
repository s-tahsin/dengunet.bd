import type { Metadata } from "next";
import { RiskMapClient } from "@/components/map/risk-map-client";

export const metadata: Metadata = {
  title: "Risk map",
  description:
    "Colour-coded dengue risk map of all 64 districts of Bangladesh, ranked worst to least dangerous with a 7-day forecast.",
};

export default function MapPage() {
  return <RiskMapClient />;
}
