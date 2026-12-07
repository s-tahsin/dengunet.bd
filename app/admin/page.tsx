import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { AdminContent } from "@/components/admin/admin-content";

export const metadata: Metadata = {
  title: "Admin",
  description:
    "Simulate an outbreak, approve or override agent actions, and review the agent activity log.",
};

export default function AdminPage() {
  return (
    <>
      <PageHeader
        title="Admin console"
        description="Simulate an outbreak, then approve or override each agent action. Every decision is logged."
      />
      <AdminContent />
    </>
  );
}
