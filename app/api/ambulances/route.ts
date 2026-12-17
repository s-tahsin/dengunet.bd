import type { NextRequest } from "next/server";
import { adaptAmbulances } from "@/lib/data/adapters";
import { loadRawAmbulances } from "@/lib/server/data";

/** GET /api/ambulances — all ambulances, optional ?district=<slug>. */
export async function GET(request: NextRequest) {
  const district = request.nextUrl.searchParams.get("district");

  const raw = await loadRawAmbulances();
  const list = adaptAmbulances(
    district ? raw.filter((a) => a.district === district) : raw,
  );

  return Response.json(list);
}
