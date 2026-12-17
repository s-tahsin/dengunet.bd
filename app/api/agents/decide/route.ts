import { kindToName } from "@/lib/data/adapters";
import type { AgentKind } from "@/lib/types";
import { persistDecision } from "@/lib/server/agents";

interface DecideBody {
  actionId?: string;
  status?: "approved" | "overridden";
  title?: string;
  agent?: AgentKind;
}

/**
 * POST /api/agents/decide — record an admin's approve/override.
 * Local-only plans (no Supabase id) are acknowledged without a write.
 *
 * Body: { actionId, status, title, agent }
 * Response: { ok: true, persisted: boolean }
 */
export async function POST(request: Request) {
  let body: DecideBody;
  try {
    body = (await request.json()) as DecideBody;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { actionId, status, title, agent } = body;
  if (!actionId || (status !== "approved" && status !== "overridden") || !title) {
    return Response.json({ error: "Invalid decision" }, { status: 400 });
  }

  const persisted = await persistDecision(
    actionId,
    status,
    title,
    kindToName(agent ?? "coordinator"),
  );

  return Response.json({ ok: true, persisted });
}
