"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/store";
import { PORTAL } from "@/components/AuthCard";
import { createClient } from "@/lib/supabase/client";
import type { Role } from "@/types";

// Database roles: public_user, hospital_staff, admin
function toAppRole(dbRole: string | null | undefined): Role {
  if (dbRole === "admin") return "admin";
  if (dbRole === "hospital_staff") return "hospital";
  return "public";
}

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

      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .single();

      const role = toAppRole(profile?.role);
      signIn({
        name: profile?.full_name || user.email?.split("@")[0] || "User",
        role,
        districtId: "dhaka",
        hospitalId: role === "hospital" ? "h2" : undefined,
      });
      router.replace(PORTAL[role]);
    })();
  }, [router, signIn]);

  return (
    <p className="p-10 text-center text-[15px] text-muted">Signing you in…</p>
  );
}