import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** OAuth callback: exchange the provider's code for a Supabase session. */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}/auth/complete`);
    }
  }
  return NextResponse.redirect(`${origin}/login?error=google`);
}
