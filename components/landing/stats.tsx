/** Headline numbers from the prototype (slide "Progress so far"). */
const STATS = [
  { value: "64", label: "districts mapped" },
  { value: "73", label: "hospitals in sample data" },
  { value: "4", label: "working AI agents" },
  { value: "3s", label: "target load on mobile" },
];

export function Stats() {
  return (
    <section className="border-b py-14">
      <div className="mx-auto max-w-6xl px-6">
        <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {STATS.map((s) => (
            <div
              key={s.label}
              className="rounded-xl border bg-card px-4 py-7 text-center"
            >
              <dt className="sr-only">{s.label}</dt>
              <dd>
                <span className="block text-4xl font-bold tracking-tight text-emergency">
                  {s.value}
                </span>
                <span className="mt-1 block text-sm text-muted-foreground">
                  {s.label}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
