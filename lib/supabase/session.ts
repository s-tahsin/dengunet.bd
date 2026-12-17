/**
 * After someone signs in with Supabase (Google or email/password), build the
 * app's session user from their profile: name, role, home district and, for
 * hospital staff, the hospital they are approved for.
 *
 * Ported from dengunet.bd/src/lib/supabase/session.ts.
 */

import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Role, SessionUser } from "@/lib/types";

// Database roles: public_user, hospital_staff, admin
export function toAppRole(dbRole: string | null | undefined): Role {
  if (dbRole === "admin") return "admin";
  if (dbRole === "hospital_staff") return "hospital";
  return "public";
}

export async function buildSessionUser(
  supabase: SupabaseClient,
  user: User,
): Promise<SessionUser> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, home_district_id")
    .eq("id", user.id)
    .single();

  const role = toAppRole(profile?.role);

  // Home district: profiles stores the database id; the app uses the slug ("dhaka").
  let districtId = "dhaka";
  if (profile?.home_district_id) {
    const { data: d } = await supabase
      .from("districts")
      .select("slug")
      .eq("id", profile.home_district_id)
      .single();
    if (d?.slug) districtId = d.slug;
  }

  // Hospital staff: the hospital this account is approved for.
  let hospitalId: string | undefined;
  if (role === "hospital") {
    const { data: link } = await supabase
      .from("hospital_staff")
      .select("hospital_id")
      .eq("user_id", user.id)
      .eq("approval_status", "approved")
      .limit(1)
      .maybeSingle();
    if (link?.hospital_id) {
      const { data: h } = await supabase
        .from("hospitals")
        .select("source_id")
        .eq("id", link.hospital_id)
        .single();
      hospitalId = h?.source_id ?? undefined;
    }
  }

  return {
    name: profile?.full_name || user.email?.split("@")[0] || "User",
    role,
    districtId,
    hospitalId,
  };
}
