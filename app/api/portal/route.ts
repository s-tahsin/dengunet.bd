import { createClientOrNull } from "@/lib/supabase/server";
import { buildSessionUser } from "@/lib/supabase/session";

/**
 * GET /api/portal — the signed-in user as the app sees it, or null.
 * Used to rehydrate the client store after a refresh (Supabase cookies are
 * the source of truth; sessionStorage covers demo sign-ins).
 */
export async function GET() {
  const supabase = await createClientOrNull();
  if (!supabase) return Response.json({ user: null });

  try {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return Response.json({ user: null });

    const user = await buildSessionUser(supabase, data.user);
    return Response.json({ user });
  } catch {
    return Response.json({ user: null });
  }
}

/**
 * POST /api/portal — save the user's home district (self-service profile
 * update, allowed by RLS on profiles.home_district_id).
 * Body: { districtId: slug }
 */
export async function POST(request: Request) {
  let body: { districtId?: string };
  try {
    body = (await request.json()) as { districtId?: string };
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!body.districtId) {
    return Response.json({ error: "districtId required" }, { status: 400 });
  }

  const supabase = await createClientOrNull();
  if (!supabase) return Response.json({ saved: false });

  try {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return Response.json({ saved: false });

    const { data: district } = await supabase
      .from("districts")
      .select("id")
      .eq("slug", body.districtId)
      .single();
    if (!district) return Response.json({ saved: false });

    const { error } = await supabase
      .from("profiles")
      .update({ home_district_id: district.id })
      .eq("id", auth.user.id);
    return Response.json({ saved: !error });
  } catch {
    return Response.json({ saved: false });
  }
}
