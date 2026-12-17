import { assessAll } from "@/lib/agents/risk";
import { adaptDistrict } from "@/lib/data/adapters";
import { loadRawDistricts } from "@/lib/server/data";

/** GET /api/districts/[id] — one district by slug. */
export async function GET(
  _request: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const raw = await loadRawDistricts();
  const found = raw.find((d) => d.id === id);
  if (!found) return Response.json({ error: "District not found" }, { status: 404 });

  const risk = assessAll(raw);
  return Response.json(adaptDistrict(found, risk[id]));
}
