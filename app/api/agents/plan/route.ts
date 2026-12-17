import { loadPersistedPlan, starterPlan } from "@/lib/server/agents";

/**
 * GET //api/agents/plan — pending Coordinator actions for the admin console.
 * Admin sessions see their newest persisted plan; otherwise the starter plan.
 */
export async function GET() {
  const persisted = await loadPersistedPlan();
  return Response.json(persisted ?? starterPlan());
}
