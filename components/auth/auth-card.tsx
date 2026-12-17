"use client";

import Link from "next/link";
import { ShieldPlus } from "lucide-react";
import type { Role } from "@/lib/types";

export const ROLES: { id: Role; label: string; hint: string }[] = [
  { id: "public", label: "Public", hint: "Save your district and get alerts" },
  { id: "hospital", label: "Hospital staff", hint: "Update beds and see referrals" },
  { id: "admin", label: "Admin", hint: "Approve agent decisions" },
];

/** Where each role lands after signing in. */
export const PORTAL: Record<Role, string> = {
  public: "/portal",
  hospital: "/staff",
  admin: "/admin",
};

/** Branded card shell for the sign-in / sign-up pages. */
export function AuthCard({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-md px-5 py-12">
      <div className="rounded-xl border bg-card p-7">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-emergency text-emergency-foreground">
            <ShieldPlus className="size-4.5" aria-hidden />
          </span>
          <h1 className="text-[22px] font-bold tracking-tight">{title}</h1>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">{intro}</p>
        {children}
      </div>
    </div>
  );
}

/** Radio grid for picking a role (demo sign-in / sign-up). */
export function RolePicker({
  value,
  onChange,
  roles = ROLES,
}: {
  value: Role;
  onChange: (r: Role) => void;
  roles?: typeof ROLES;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">I am</legend>
      <div
        className={`grid gap-2 ${roles.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}
      >
        {roles.map((r) => (
          <label
            key={r.id}
            className={`cursor-pointer rounded-lg border p-2.5 text-[13.5px] transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary-brand ${
              value === r.id
                ? "border-primary-brand bg-risk-low/10"
                : "hover:border-foreground/40"
            }`}
          >
            <input
              type="radio"
              name="role"
              value={r.id}
              checked={value === r.id}
              onChange={() => onChange(r.id)}
              className="sr-only"
            />
            <span className="block font-semibold">{r.label}</span>
            <span className="block text-xs leading-snug text-muted-foreground">
              {r.hint}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Gate placeholder for role-restricted pages. */
export function SignInFirst({ what }: { what: string }) {
  return (
    <div className="mx-auto max-w-md px-5 py-16 text-center">
      <div className="rounded-xl border bg-card p-7">
        <h1 className="text-[22px] font-bold">Sign in to see {what}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The map, hospitals and emergency numbers stay open to everyone.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link
            href="/login"
            className="rounded-lg bg-primary-brand px-4 py-2 text-[15px] font-semibold text-primary-brand-foreground hover:bg-primary-brand/90"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="rounded-lg border px-4 py-2 text-[15px] font-medium hover:bg-accent"
          >
            Create account
          </Link>
        </div>
      </div>
    </div>
  );
}
