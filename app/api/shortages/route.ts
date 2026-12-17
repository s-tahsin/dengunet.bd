import { assessAll } from "@/lib/agents/risk";
import { findShortages } from "@/lib/agents/supply";
import { shortagesToCards } from "@/lib/data/adapters";
import { loadRawDistricts, loadRawPharmacies } from "@/lib/server/data";

/** GET /api/shortages — Supply Agent output as the medicine page's cards. */
export async function GET() {
  const [districts, pharmacies] = await Promise.all([
    loadRawDistricts(),
    loadRawPharmacies(),
  ]);
  const risk = assessAll(districts);
  const alerts = findShortages(districts, pharmacies, risk);

  return Response.json(shortagesToCards(alerts, districts));
}
