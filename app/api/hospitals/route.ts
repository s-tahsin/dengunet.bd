import type { NextRequest } from "next/server";
import { adaptHospitals } from "@/lib/data/adapters";
import { loadRawDistricts, loadRawHospitals } from "@/lib/server/data";

/** GET /api/hospitals — all hospitals, optional ?district=<slug>. */
export async function GET(request: NextRequest) {
  const district = request.nextUrl.searchParams.get("district");

  const [raw, districts] = await Promise.all([
    loadRawHospitals(),
    loadRawDistricts(),
  ]);
  // Adapt the full list first: distance needs every hospital to find the
  // district's main (government) hospital as the origin town.
  const all = adaptHospitals(raw, districts);
  const list = district ? all.filter((h) => h.district === district) : all;

  return Response.json(list);
}
