"use client";

import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

/** Continue with Google — Supabase OAuth, returning to /auth/callback. */
export function GoogleButton({ className }: { className?: string }) {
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
      className={cn(
        buttonVariants({ variant: "outline" }),
        "w-full justify-center gap-2 py-6 text-[15px]",
        className,
      )}
    >
      <span className="text-base font-bold text-[#4285F4]" aria-hidden>
        G
      </span>
      Continue with Google
    </button>
  );
}

export default GoogleButton;
