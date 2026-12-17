import type { NextRequest } from "next/server";
import { assessAll } from "@/lib/agents/risk";
import { adaptDistricts } from "@/lib/data/adapters";
import { loadRawDistricts } from "@/lib/server/data";

/** GET /api/districts — all districts (risk-scored), optional ?q= search. */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim().toLowerCase() ?? "";

  const raw = await loadRawDistricts();
  const risk = assessAll(raw);
  let districts = adaptDistricts(raw, risk);

  if (q) {
    districts = districts.filter((d) => d.name.toLowerCase().includes(q));
  }

  return Response.json(districts);
}
