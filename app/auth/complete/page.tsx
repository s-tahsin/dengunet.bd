"use client";

/** Post-OAuth landing: build the session user, then go to their portal. */

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { PORTAL } from "@/components/auth/auth-card";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";
import { buildSessionUser } from "@/lib/supabase/session";
import { useApp } from "@/lib/store";

export default function AuthCompletePage() {
  const router = useRouter();
  const { signIn } = useApp();
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;

    if (!supabaseConfigured()) {
      router.replace("/login?error=google");
      return;
    }

    const supabase = createClient();
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login?error=google");
        return;
      }

      const sessionUser = await buildSessionUser(supabase, user);
      signIn(sessionUser);
      router.replace(PORTAL[sessionUser.role]);
    })();
  }, [router, signIn]);

  return (
    <p className="p-10 text-center text-sm text-muted-foreground">
      Signing you in…
    </p>
  );
}
