import Link from "next/link";
import { Hospital, MapPinned, Pill, Siren } from "lucide-react";
import type { LucideIcon } from "lucide-react";

/** The four questions from the problem statement → four feature cards. */
interface Feature {
  icon: LucideIcon;
  question: string;
  answer: string;
  href: string;
  hrefLabel: string;
  accent: string;
}

const FEATURES: Feature[] = [
  {
    icon: MapPinned,
    question: "Which areas are dangerous?",
    answer:
      "Every one of the 64 districts coloured red to green by risk level, ranked worst to best, with a 7-day forecast from the Risk Prediction Agent.",
    href: "/map",
    hrefLabel: "See the risk map",
    accent: "#c1272d",
  },
  {
    icon: Hospital,
    question: "Which hospital has a bed?",
    answer:
      "Free dengue beds and ICU space by hospital, and an AI suggestion that ranks the best hospital and backups from your location and severity.",
    href: "/hospitals",
    hrefLabel: "Find a hospital",
    accent: "#0f5132",
  },
  {
    icon: Siren,
    question: "How do I get an ambulance?",
    answer:
      "999, 16263 and 333 always one tap away, plus ambulance numbers for every district and the warning signs that mean go to hospital now.",
    href: "/emergency",
    hrefLabel: "Open emergency help",
    accent: "#d62839",
  },
  {
    icon: Pill,
    question: "Where is the medicine?",
    answer:
      "Live stock of saline, ORS, paracetamol and dengue test kits at each pharmacy, with shortage alerts and transfer suggestions from the Supply Agent.",
    href: "/medicine",
    hrefLabel: "Check medicine stock",
    accent: "#e8590c",
  },
];

export function Features() {
  return (
    <section className="border-b py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-6">
        <h2 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
          Every monsoon the information is scattered. Not anymore.
        </h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Four questions, one screen each, all kept current by the agents.
        </p>

        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <article
              key={f.href}
              className="group flex flex-col rounded-xl border bg-card p-6 transition-shadow hover:shadow-lg hover:shadow-black/5"
            >
              <span
                className="grid size-10 place-items-center rounded-lg"
                style={{ backgroundColor: `${f.accent}1a`, color: f.accent }}
              >
                <f.icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-4 text-lg font-semibold">{f.question}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                {f.answer}
              </p>
              <Link
                href={f.href}
                className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-foreground underline-offset-4 hover:underline"
              >
                {f.hrefLabel} →
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
