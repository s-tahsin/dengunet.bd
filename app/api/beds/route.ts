import { createClientOrNull } from "@/lib/supabase/server";

type BedSaveResult = "saved" | "not-allowed" | "offline";

interface BedsBody {
  hospitalId?: string;
  freeBeds?: number;
  icuFree?: number;
}

/**
 * POST /api/beds — save a hospital's free bed numbers.
 *
 * Row-level security decides the outcome: only an approved staff account
 * linked to that hospital changes a row (the bed trigger writes the audit
 * log). No row changed → "not-allowed".
 *
 * Body: { hospitalId, freeBeds, icuFree }
 * Response: { result: BedSaveResult }
 */
export async function POST(request: Request) {
  let body: BedsBody;
  try {
    body = (await request.json()) as BedsBody;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const hospitalId = body.hospitalId;
  const freeBeds = Number(body.freeBeds);
  const icuFree = Number(body.icuFree);
  if (
    !hospitalId ||
    !Number.isFinite(freeBeds) ||
    !Number.isFinite(icuFree) ||
    freeBeds < 0 ||
    icuFree < 0
  ) {
    return Response.json({ error: "Invalid bed numbers" }, { status: 400 });
  }

  const supabase = await createClientOrNull();
  if (!supabase) return Response.json({ result: "offline" satisfies BedSaveResult });

  try {
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) {
      return Response.json({ result: "not-allowed" satisfies BedSaveResult });
    }

    const { data, error } = await supabase
      .from("hospitals")
      .update({
        available_dengue_beds: freeBeds,
        available_icu_beds: icuFree,
        beds_updated_at: new Date().toISOString(),
      })
      .eq("source_id", hospitalId)
      .select("id");

    if (error) return Response.json({ result: "offline" satisfies BedSaveResult });
    // No row changed means the database refused: not staff of this hospital.
    return Response.json({
      result: (data && data.length > 0
        ? "saved"
        : "not-allowed") satisfies BedSaveResult,
    });
  } catch {
    return Response.json({ result: "offline" satisfies BedSaveResult });
  }
}
