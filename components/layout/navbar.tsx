"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, ShieldPlus, User, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { PORTAL } from "@/components/auth/auth-card";
import { useApp } from "@/lib/store";
import { NAV_LINKS } from "./nav-links";

/** Global navbar: logo, links, always-visible 999 button, auth controls. */
export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { user, authReady, signOut } = useApp();

  // Base links; /admin only appears via the role link below (admins only).
  const roleLinks = user
    ? [
        { href: PORTAL[user.role], label:
          user.role === "public" ? "My portal" : user.role === "hospital" ? "Staff portal" : "Admin" },
      ]
    : [];

  const links = [
    ...NAV_LINKS.filter((l) => l.href !== "/admin"),
    ...roleLinks,
  ];

  const handleSignOut = () => {
    signOut();
    setOpen(false);
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-50 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
        {/* Logo */}
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-emergency text-emergency-foreground">
            <ShieldPlus className="size-4.5" aria-hidden />
          </span>
          <span className="text-base font-bold tracking-tight">
            DengueNet <span className="text-emergency">BD</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Main">
          {links.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-risk-low/15 text-primary-brand"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
                aria-current={active ? "page" : undefined}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {/* Emergency 999 — visible on every page, per non-functional req */}
          <Link
            href="/emergency"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "border-emergency/40 text-emergency hover:bg-emergency/10 hover:text-emergency",
            )}
          >
            Emergency 999
          </Link>

          {/* Auth controls */}
          {authReady && user ? (
            <div className="hidden items-center gap-2 md:flex">
              <Link
                href={PORTAL[user.role]}
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "max-w-40 gap-1.5",
                )}
                title={user.name}
              >
                <User className="size-4" aria-hidden />
                <span className="truncate">{user.name}</span>
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className={cn(
                  buttonVariants({ variant: "ghost" }),
                  "text-muted-foreground",
                )}
                title="Sign out"
              >
                <LogOut className="size-4" aria-hidden />
                <span className="hidden lg:inline">Sign out</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className={cn(
                buttonVariants({ variant: "default" }),
                "hidden bg-primary-brand text-primary-brand-foreground hover:bg-primary-brand/90 sm:inline-flex",
              )}
            >
              Sign in
            </Link>
          )}

          <button
            type="button"
            className="grid size-9 place-items-center rounded-md hover:bg-accent md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open ? (
        <nav className="border-t px-4 py-2 md:hidden" aria-label="Mobile">
          {links.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "block rounded-md px-3 py-2.5 text-sm font-medium",
                  active
                    ? "bg-risk-low/15 text-primary-brand"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
                aria-current={active ? "page" : undefined}
              >
                {link.label}
              </Link>
            );
          })}
          {authReady ? (
            user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="block w-full rounded-md px-3 py-2.5 text-left text-sm font-medium text-muted-foreground hover:bg-accent"
              >
                Sign out ({user.name})
              </button>
            ) : (
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="mt-1 block rounded-md bg-primary-brand px-3 py-2.5 text-sm font-semibold text-primary-brand-foreground"
              >
                Sign in
              </Link>
            )
          ) : null}
        </nav>
      ) : null}
    </header>
  );
}
