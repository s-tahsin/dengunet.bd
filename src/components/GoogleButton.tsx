"use client";

import { createClient } from "@/lib/supabase/client";

export default function GoogleButton() {
  async function handleGoogleLogin() {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  }

  return (
    <button
      type="button"
      onClick={handleGoogleLogin}
      className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 font-medium text-gray-800 hover:bg-gray-50"
    >
      <span className="text-lg font-bold text-blue-600">G</span>
      Continue with Google
    </button>
  );
}