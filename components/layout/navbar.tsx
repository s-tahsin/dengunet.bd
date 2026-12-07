"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShieldPlus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { NAV_LINKS } from "./nav-links";

/** Global navbar: logo, links, always-visible 999 button, sign-in. */
export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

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
          {NAV_LINKS.map((link) => {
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

          {/* TODO(backend): wire to Supabase Auth */}
          <Link
            href="/map"
            className={cn(buttonVariants({ variant: "default" }), "hidden sm:inline-flex")}
          >
            Sign in
          </Link>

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
          {NAV_LINKS.map((link) => {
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
        </nav>
      ) : null}
    </header>
  );
}
