import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { EmergencyContent } from "@/components/emergency/emergency-content";

export const metadata: Metadata = {
  title: "Emergency help",
  description:
    "Ambulance, helpline and emergency numbers for dengue anywhere in Bangladesh, plus the warning signs that mean go to hospital now.",
};

export default function EmergencyPage() {
  return (
    <>
      <PageHeader
        title="Emergency help"
        description="Numbers to call for an ambulance or medical advice, anywhere in Bangladesh."
      />
      <EmergencyContent />
    </>
  );
}
