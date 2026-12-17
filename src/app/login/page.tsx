"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useApp } from "@/lib/store";
import { Field, inputClass } from "@/components/PageHeader";
import { AuthCard, PORTAL } from "@/components/AuthCard";
import GoogleButton from "@/components/GoogleButton";
import { createClient } from "@/lib/supabase/client";
import { buildSessionUser } from "@/lib/supabase/session";
import type { Role } from "@/types";

/** One-click demo accounts for presentations (no database account needed). */
const DEMO: { role: Role; label: string; hint: string }[] = [
  { role: "public", label: "Public user", hint: "District alerts" },
  { role: "hospital", label: "Hospital staff", hint: "Beds and referrals" },
  { role: "admin", label: "Admin", hint: "Approve agent plans" },
];

export default function LoginPage() {
  const router = useRouter();
  const { signIn } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Real sign-in with a Supabase email/password account.
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const supabase = createClient();
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authError || !data.user) {
        setError("Wrong email or password. Please try again.");
        return;
      }
      const sessionUser = await buildSessionUser(supabase, data.user);
      signIn(sessionUser);
      router.push(PORTAL[sessionUser.role]);
    } catch {
      setError("Couldn't reach the server. Check your internet connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  // Demo sign-in: explore a role without an account (nothing is saved to the database).
  const tryDemo = (role: Role) => {
    signIn({
      name: role === "admin" ? "Admin (demo)" : role === "hospital" ? "Staff (demo)" : "Guest (demo)",
      role,
      districtId: "dhaka",
      hospitalId: role === "hospital" ? "h2" : undefined,
    });
    router.push(PORTAL[role]);
  };

  return (
    <AuthCard title="Sign in to DengueNet BD" intro="You don’t need an account to see the map or call for help.">
      <div className="mt-6">
        <GoogleButton />
      </div>

      <div className="my-5 flex items-center gap-3 text-[12.5px] text-muted-foreground">
        <span className="h-px flex-1 bg-gray-200" />
        or sign in with email
        <span className="h-px flex-1 bg-gray-200" />
      </div>

      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <Field label="Email">
          <input
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
            placeholder="name@example.com"
          />
        </Field>
        <Field label="Password">
          <input
            required
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </Field>
        {error ? (
          <p role="alert" className="text-[13.5px] font-medium text-risk-very-high">
            {error}
          </p>
        ) : null}
        <button
          disabled={busy}
          className="rounded-md bg-brand px-4 py-2.5 text-[15px] font-semibold text-white hover:bg-[#094c38] disabled:opacity-60"
        >
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className="mt-5 text-center text-[14px] text-muted-foreground">
        New here?{" "}
        <Link href="/signup" className="font-semibold text-brand hover:underline">
          Create an account
        </Link>
      </p>

      <div className="mt-6 border-t border-line pt-5">
        <p className="text-[13px] font-medium">Just looking around? Try a demo view</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {DEMO.map((d) => (
            <button
              key={d.role}
              type="button"
              onClick={() => tryDemo(d.role)}
              className="rounded-md border border-line px-3 py-2 text-left hover:border-ink"
            >
              <span className="block text-[14px] font-semibold">{d.label}</span>
              <span className="block text-[12px] text-muted-foreground">{d.hint}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-[12px] text-muted-foreground">
          Demo views don’t save anything to the database.
        </p>
      </div>
    </AuthCard>
  );
}
