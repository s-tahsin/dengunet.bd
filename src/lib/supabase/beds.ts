/**
 * Saves a hospital's free bed numbers to the database.
 *
 * The database only allows this for a signed-in, approved staff account linked
 * to that hospital (row-level security), and logs every change in
 * bed_availability_logs. Hospitals are matched by their app id ("h2"), which
 * the database keeps in hospitals.source_id.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

export type BedSaveResult = "saved" | "not-allowed" | "offline";

export async function saveBedsToDatabase(
  hospitalId: string,
  freeBeds: number,
  icuFree: number,
  supabase: SupabaseClient = createClient(),
): Promise<BedSaveResult> {
  if (freeBeds < 0 || icuFree < 0) return "not-allowed";
  try {
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) return "not-allowed";

    const { data, error } = await supabase
      .from("hospitals")
      .update({
        available_dengue_beds: freeBeds,
        available_icu_beds: icuFree,
        beds_updated_at: new Date().toISOString(),
      })
      .eq("source_id", hospitalId)
      .select("id");

    if (error) return "offline";
    // No row changed means the database refused: not staff of this hospital.
    return data && data.length > 0 ? "saved" : "not-allowed";
  } catch {
    return "offline";
  }
}
