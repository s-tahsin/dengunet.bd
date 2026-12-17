"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/store";
import { PORTAL } from "@/components/AuthCard";
import { createClient } from "@/lib/supabase/client";
import { buildSessionUser } from "@/lib/supabase/session";

export default function AuthCompletePage() {
  const router = useRouter();
  const { signIn } = useApp();
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;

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
    <p className="p-10 text-center text-[15px] text-muted-foreground">Signing you in…</p>
  );
}
