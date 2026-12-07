import Link from "next/link";
import { ShieldPlus } from "lucide-react";
import { NAV_LINKS } from "./nav-links";

/** Global footer: project blurb, link columns, disclaimer. */
export function Footer() {
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded-lg bg-emergency text-emergency-foreground">
              <ShieldPlus className="size-4" aria-hidden />
            </span>
            <span className="font-bold">
              DengueNet <span className="text-emergency">BD</span>
            </span>
          </div>
          <p className="max-w-sm text-sm text-muted-foreground">
            One map that answers the four questions in an outbreak: which areas
            are dangerous, which hospital has a bed, how do I get an ambulance,
            and where is the medicine.
          </p>
        </div>

        <nav aria-label="Footer">
          <h3 className="mb-3 text-sm font-semibold">Pages</h3>
          <ul className="space-y-2 text-sm">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="text-muted-foreground hover:text-foreground"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h3 className="mb-3 text-sm font-semibold">Emergency</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>
              <a href="tel:999" className="font-medium text-emergency hover:underline">
                999 — National emergency
              </a>
            </li>
            <li>
              <a href="tel:16263" className="hover:text-foreground">
                16263 — Shastho Batayon
              </a>
            </li>
            <li>
              <a href="tel:333" className="hover:text-foreground">
                333 — National helpline
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t px-6 py-4 text-center text-xs text-muted-foreground">
        CSE327 Software Engineering · Section 07 · Group 04 · Prototype with
        sample data
      </div>
    </footer>
  );
}
