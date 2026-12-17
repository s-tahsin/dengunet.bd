"use client";

/** Create an account with Supabase email/password (new accounts are public users). */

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

export default function SignupPage() {
  const router = useRouter();
  const { signIn } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsConfirm, setNeedsConfirm] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError("Choose a password with at least 8 characters.");
      return;
    }
    if (!supabaseConfigured()) {
      setError("Sign-up is not configured yet — use Google or a demo view.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const supabase = createClient();
      const { data, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: name.trim() } },
      });
      if (authError) {
        setError(authError.message);
        return;
      }
      if (data.session && data.user) {
        const sessionUser = await buildSessionUser(supabase, data.user);
        signIn(sessionUser);
        router.push(PORTAL[sessionUser.role]);
      } else {
        // Email confirmation is on: the account activates from the inbox.
        setNeedsConfirm(true);
      }
    } catch {
      setError("Couldn't reach the server. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  };

  if (needsConfirm) {
    return (
      <AuthCard
        title="Check your email"
        intro={`We sent a confirmation link to ${email}. Open it, then sign in.`}
      >
        <div className="mt-6">
          <Link
            href="/login"
            className="inline-block rounded-lg bg-primary-brand px-4 py-2 text-sm font-semibold text-primary-brand-foreground hover:bg-primary-brand/90"
          >
            Back to sign in
          </Link>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Create your account"
      intro="New accounts start as public users — an admin can upgrade you to staff."
    >
      <div className="mt-6">
        <GoogleButton />
      </div>

      <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or sign up with email
        <span className="h-px flex-1 bg-border" />
      </div>

      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <div className="space-y-1.5">
          <Label htmlFor="name">Full name</Label>
          <Input
            id="name"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="signup-email">Email</Label>
          <Input
            id="signup-email"
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="signup-password">Password</Label>
          <Input
            id="signup-password"
            required
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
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
          {busy ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-primary-brand hover:underline"
        >
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
}
