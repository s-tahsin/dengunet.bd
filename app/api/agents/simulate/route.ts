import { assessAll, RISK_LABEL } from "@/lib/agents/risk";
import { buildPlan } from "@/lib/agents/coordinator";
import type { AgentEvent, PlanAction } from "@/lib/data/raw-types";
import { persistSimulation } from "@/lib/server/agents";
import { loadRawAll } from "@/lib/server/data";

interface SimulateBody {
  districtId?: string;
  caseMultiplier?: number;
  rainfallMm?: number;
}

/**
 * POST /api/agents/simulate — run the agents against a simulated outbreak
 * report and (for admins) persist the resulting plan to Supabase.
 *
 * Body: { districtId, caseMultiplier, rainfallMm }
 * Response: { plan: PlanAction[], events: AgentEvent[], persisted: boolean }
 */
export async function POST(request: Request) {
  let body: SimulateBody;
  try {
    body = (await request.json()) as SimulateBody;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const districtId = body.districtId;
  const caseMultiplier = Number(body.caseMultiplier);
  const rainfallMm = Number(body.rainfallMm);
  if (
    !districtId ||
    !Number.isFinite(caseMultiplier) ||
    caseMultiplier <= 0 ||
    !Number.isFinite(rainfallMm)
  ) {
    return Response.json({ error: "Invalid simulation parameters" }, { status: 400 });
  }

  const { districts, hospitals, pharmacies } = await loadRawAll();
  const before = assessAll(districts);
  if (!districts.some((d) => d.id === districtId)) {
    return Response.json({ error: "Unknown district" }, { status: 404 });
  }

  // New reports arrive: more cases, more rain, fuller hospitals, emptier shelves.
  const draft = districts.map((d) =>
    d.id === districtId
      ? {
          ...d,
          casesPrev7d: d.cases7d,
          cases7d: Math.round(d.cases7d * caseMultiplier),
          rainfall7dMm: rainfallMm,
          freeBeds: Math.max(0, Math.round(d.freeBeds / caseMultiplier)),
        }
      : d,
  );
  const nextHospitals = hospitals.map((h) =>
    h.district === districtId
      ? {
          ...h,
          freeBeds: Math.floor(h.freeBeds / (caseMultiplier * 2.5)),
          icuFree: Math.floor(h.icuFree / caseMultiplier),
        }
      : h,
  );
  const nextPharmacies = pharmacies.map((p) =>
    p.district === districtId
      ? {
          ...p,
          stock: Object.fromEntries(
            Object.entries(p.stock).map(([m, q]) => [
              m,
              Math.floor(Number(q) / (caseMultiplier * 2)),
            ]),
          ) as typeof p.stock,
        }
      : p,
  );

  const risk = assessAll(draft);
  const d = draft.find((x) => x.id === districtId)!;
  const after = risk[districtId];
  const plan: PlanAction[] = buildPlan(
    districtId,
    draft,
    nextHospitals,
    nextPharmacies,
    risk,
  );

  const now = new Date().toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const log = (agent: AgentEvent["agent"], message: string): AgentEvent => ({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    time: now,
    agent,
    message,
  });

  const events: AgentEvent[] = [
    log(
      "Coordinator",
      `Built a plan with ${plan.length} action(s) for ${d.name}. Waiting for admin approval.`,
    ),
    ...plan
      .filter((a) => a.agent !== "Risk")
      .map((a) => log(a.agent, `Suggests: ${a.title}.`)),
    log(
      "Risk",
      `${d.name}: ${RISK_LABEL[before[districtId].level].toLowerCase()} → ${RISK_LABEL[after.level].toLowerCase()} (score ${before[districtId].score} → ${after.score}). ${after.reasons.join(", ")}.`,
    ),
  ];

  const persistedPlan = await persistSimulation(districtId, d.name, plan, events);

  return Response.json({
    plan: persistedPlan ?? plan,
    events,
    persisted: persistedPlan !== null,
  });
}
