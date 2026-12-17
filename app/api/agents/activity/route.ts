import {
  loadPersistedEvents,
  starterEvents,
} from "@/lib/server/agents";

/**
 * GET /api/agents/activity — the agent feed.
 * Admin sessions see their persisted agent_logs (newest first); everyone else
 * gets the starter entries computed from the seed data.
 */
export async function GET() {
  const persisted = await loadPersistedEvents();
  return Response.json(persisted ?? starterEvents());
}
