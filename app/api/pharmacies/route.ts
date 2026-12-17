import type { NextRequest } from "next/server";
import { adaptPharmacies } from "@/lib/data/adapters";
import { loadRawPharmacies } from "@/lib/server/data";
import type { MedicineKey } from "@/lib/types";

/** GET /api/pharmacies — ?district=<slug>&medicine=<key>&open24h=1 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const district = params.get("district");
  const medicine = params.get("medicine");
  const open24h = params.get("open24h");

  const raw = await loadRawPharmacies();
  let list = adaptPharmacies(raw);

  if (district) list = list.filter((p) => p.district === district);
  if (open24h === "1" || open24h === "true") list = list.filter((p) => p.open24h);
  if (medicine && medicine !== "any") {
    const key = medicine as MedicineKey;
    // Keep districts' pharmacies that stock the requested medicine at all.
    list = list.filter((p) => p.stock.some((s) => s.medicine === key));
  }

  return Response.json(list);
}
