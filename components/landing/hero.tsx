import Link from "next/link";
import { ArrowRight, Siren } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { HeroMapPreview } from "./hero-map-preview";

/** Landing hero: headline, sub, CTAs, and a stylised risk-map preview. */
export function Hero() {
  return (
    <section className="relative overflow-hidden border-b bg-gradient-to-b from-risk-low/8 via-background to-background">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-16 sm:py-20 lg:grid-cols-2 lg:gap-14">
        <div className="animate-rise-in">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-risk-moderate/40 bg-risk-moderate/10 px-3 py-1 text-xs font-medium text-foreground">
            <Siren className="size-3.5 text-emergency" aria-hidden />
            Monsoon 2026 · live risk levels for all 64 districts
          </span>

          <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
            One map that answers
            <span className="text-emergency"> all four questions </span>
            in a dengue outbreak.
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Which areas are dangerous? Which hospital has a free bed? How do I
            get an ambulance? Where is the saline? DengueNet BD answers all of
            it — kept up to date by AI agents.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/map"
              className={cn(buttonVariants({ size: "lg" }), "bg-primary-brand text-primary-brand-foreground hover:bg-primary-brand/90")}
            >
              Open the risk map
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link
              href="/emergency"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "border-emergency/40 text-emergency hover:bg-emergency/10 hover:text-emergency",
              )}
            >
              Emergency 999
            </Link>
          </div>

          <p className="mt-4 text-xs text-muted-foreground">
            No account needed to view the map or call for help.
          </p>
        </div>

        <div className="animate-rise-in [animation-delay:120ms]">
          <HeroMapPreview />
        </div>
      </div>
    </section>
  );
}
