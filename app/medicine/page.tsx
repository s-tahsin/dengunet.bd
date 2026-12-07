import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { MedicineContent } from "@/components/medicine/medicine-content";

export const metadata: Metadata = {
  title: "Medicine",
  description:
    "Where to find saline, ORS, paracetamol and dengue test kits — pharmacy stock and supply agent shortage alerts.",
};

export default function MedicinePage() {
  return (
    <>
      <PageHeader
        title="Medicine"
        description="Where to find saline, ORS, paracetamol and dengue test kits. Pharmacies and hospitals update their stock here."
      />
      <MedicineContent />
    </>
  );
}
