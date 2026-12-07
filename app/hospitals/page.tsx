import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { HospitalFinder } from "@/components/hospitals/hospital-finder";

export const metadata: Metadata = {
  title: "Hospitals",
  description:
    "Find hospitals with free dengue beds and ICU space, ranked by free beds, distance and crowding.",
};

export default function HospitalsPage() {
  return (
    <>
      <PageHeader
        title="Hospital availability finder"
        description="See which hospitals have free dengue beds and ICU beds, or let the allocation agent suggest the best one from your location and severity."
      />
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        <HospitalFinder />
      </div>
    </>
  );
}
