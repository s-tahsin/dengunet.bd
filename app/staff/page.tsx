import type { Metadata } from "next";
import { StaffContent } from "@/components/staff/staff-content";

export const metadata: Metadata = {
  title: "Staff portal",
  description: "Update your hospital's free dengue beds and see incoming referrals.",
};

export default function StaffPage() {
  return <StaffContent />;
}
