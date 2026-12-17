/**
 * How the agents work — pipeline diagram of the approval flow shown in the
 * prototype (risk agent → coordinator plan → admin approval → public map).
 */

const STEPS = [
  {
    step: "1",
    title: "Agents watch the data",
    body: "Risk, Hospital and Supply agents track cases, rainfall, beds and stock across all 64 districts.",
    accent: "#0f5132",
  },
  {
    step: "2",
    title: "Coordinator builds a plan",
    body: "The Coordinator Agent groups their suggestions into one plan, each with a plain-language reason.",
    accent: "#7c3aed",
  },
  {
    step: "3",
    title: "Admin approves",
    body: "Nothing reaches the public map until an admin approves it — or overrides it. Every decision is logged.",
    accent: "#d62839",
  },
  {
    step: "4",
    title: "The map updates",
    body: "District colours, forecasts, hospital ranks and stock alerts change the moment approval lands.",
    accent: "#e8590c",
  },
];

export function HowItWorks() {
  return (
    <section className="border-b bg-muted/40 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-6">
        <h2 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
          Four agents, one approval step.
        </h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          AI suggests, humans decide. That is the reliability requirement built
          into the product.
        </p>

        <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li
              key={s.step}
              className="relative rounded-xl border bg-card p-5"
            >
              <span
                className="grid size-8 place-items-center rounded-full text-sm font-bold text-white"
                style={{ backgroundColor: s.accent }}
              >
                {s.step}
              </span>
              <h3 className="mt-3 font-semibold">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {s.body}
              </p>
              {i < STEPS.length - 1 ? (
                <span
                  className="absolute top-9 -right-3 hidden text-xl text-muted-foreground/50 lg:block"
                  aria-hidden
                >
                  →
                </span>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
