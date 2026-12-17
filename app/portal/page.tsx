import type { Metadata } from "next";
import { PortalContent } from "@/components/portal/portal-content";

export const metadata: Metadata = {
  title: "My portal",
  description: "Your dengue alerts, followed districts and free beds nearby.",
};

export default function PortalPage() {
  return <PortalContent />;
}
