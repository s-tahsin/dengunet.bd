"use client";

/** Sign in: Google OAuth, email/password, or a one-click demo role. */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { GoogleButton } from "@/components/auth/google-button";
import { AuthCard, PORTAL } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";
import { buildSessionUser } from "@/lib/supabase/session";
import { useApp } from "@/lib/store";
import type { Role } from "@/lib/types";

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
    if (!supabaseConfigured()) {
      setError("Email sign-in is not configured yet — use Google or a demo view.");
      return;
    }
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
    <AuthCard
      title="Sign in to DengueNet BD"
      intro="You don't need an account to see the map or call for help."
    >
      <div className="mt-6">
        <GoogleButton />
      </div>

      <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or sign in with email
        <span className="h-px flex-1 bg-border" />
      </div>

      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            required
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error ? (
          <p role="alert" className="text-sm font-medium text-risk-very-high">
            {error}
          </p>
        ) : null}
        <Button
          type="submit"
          disabled={busy}
          className="bg-primary-brand text-primary-brand-foreground hover:bg-primary-brand/90"
        >
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted-foreground">
        New here?{" "}
        <Link
          href="/signup"
          className="font-semibold text-primary-brand hover:underline"
        >
          Create an account
        </Link>
      </p>

      <div className="mt-6 border-t pt-5">
        <p className="text-[13px] font-medium">
          Just looking around? Try a demo view
        </p>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {DEMO.map((d) => (
            <button
              key={d.role}
              type="button"
              onClick={() => tryDemo(d.role)}
              className="rounded-lg border px-3 py-2 text-left transition-colors hover:bg-accent"
            >
              <span className="block text-sm font-semibold">{d.label}</span>
              <span className="block text-xs text-muted-foreground">{d.hint}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Demo views don&apos;t save anything to the database.
        </p>
      </div>
    </AuthCard>
  );
}
