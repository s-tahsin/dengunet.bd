import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CallButton } from "@/components/shared/call-button";

/** Closing CTA band: open the map, or call 999 directly. */
export function CTA() {
  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="relative overflow-hidden rounded-2xl bg-primary-brand px-6 py-12 text-center text-primary-brand-foreground sm:px-12">
          <h2 className="mx-auto max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
            Before the fever spikes, know your district.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-primary-brand-foreground/80 sm:text-base">
            Free, no sign-up, works on any phone. Emergency numbers are one tap
            away on every page.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/map"
              className={cn(
                buttonVariants({ size: "lg" }),
                "bg-white text-primary-brand hover:bg-white/90",
              )}
            >
              Open the risk map
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <a
              href="tel:999"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white",
              )}
            >
              Call 999
            </a>
          </div>
          <div className="mt-6 flex justify-center gap-2 text-xs text-primary-brand-foreground/70">
            <CallButton number="16263" label="16263 Shastho Batayon" className="border-white/30 bg-transparent text-white hover:bg-white/10" />
          </div>
        </div>
      </div>
    </section>
  );
}
