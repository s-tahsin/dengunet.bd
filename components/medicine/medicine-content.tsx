"use client";

/** Medicine page: stock table with filters + supply-agent shortage cards. */

import { useEffect, useMemo, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ListSkeleton } from "@/components/shared/list-skeleton";
import { getPharmacies, getShortages } from "@/lib/api";
import { useApp } from "@/lib/store";
import type { MedicineKey, Pharmacy, Shortage } from "@/lib/types";

const MEDICINES: { value: MedicineKey | "any"; label: string }[] = [
  { value: "any", label: "Any medicine" },
  { value: "saline", label: "IV saline" },
  { value: "ors", label: "ORS" },
  { value: "paracetamol", label: "Paracetamol" },
  { value: "testkit", label: "NS1 test kit" },
];

const MEDICINE_COLUMNS: { key: MedicineKey; label: string }[] = [
  { key: "saline", label: "IV saline" },
  { key: "ors", label: "ORS" },
  { key: "paracetamol", label: "Paracetamol" },
  { key: "testkit", label: "NS1 test kit" },
];

/** Stock cell: green "In stock · N", amber "Low · N", red "Out". */
function StockCell({ units }: { units: number | null }) {
  if (units === null)
    return <span className="font-medium text-emergency">Out</span>;
  if (units < 30)
    return (
      <span className="font-medium text-risk-high">
        Low · <span className="tabular-nums">{units}</span>
      </span>
    );
  return (
    <span className="font-medium text-risk-low">
      In stock · <span className="tabular-nums">{units}</span>
    </span>
  );
}

export function MedicineContent() {
  const { districts } = useApp();
  const [district, setDistrict] = useState("all");
  const [medicine, setMedicine] = useState<MedicineKey | "any">("any");
  const [open24h, setOpen24h] = useState(false);
  // Result is tagged with the filters it was fetched for, so `loading` is
  // derived instead of set synchronously inside the effect.
  const [result, setResult] = useState<{
    key: string;
    pharmacies: Pharmacy[];
    shortages: Shortage[];
  } | null>(null);

  const filterKey = `${district}|${medicine}|${open24h}`;

  useEffect(() => {
    let alive = true;
    Promise.all([
      getPharmacies({
        district: district === "all" ? undefined : district,
        medicine,
        open24h: open24h || undefined,
      }),
      getShortages(),
    ]).then(([p, s]) => {
      if (alive) setResult({ key: filterKey, pharmacies: p, shortages: s });
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [district, medicine, open24h]);

  const loading = result?.key !== filterKey;
  const pharmacies = loading ? [] : (result?.pharmacies ?? []);
  const shortages = result?.shortages ?? [];

  // Filter values are district slugs; labels are display names.
  const districtNames = useMemo(
    () =>
      [...districts]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((d) => ({ id: d.id, name: d.name })),
    [districts],
  );

  return (
    <div className="mx-auto grid max-w-6xl items-start gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[1fr_20rem]">
      <section>
        {/* Filters */}
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-48 flex-1">
            <Label htmlFor="med-district">District</Label>
            <Select
              value={district}
              onValueChange={(v) => v && setDistrict(v)}
              items={{
                all: "All districts",
                ...districtNames.reduce<Record<string, string>>((acc, d) => {
                  acc[d.id] = d.name;
                  return acc;
                }, {}),
              }}
            >
              <SelectTrigger id="med-district" className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All districts</SelectItem>
                {districtNames.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="min-w-44 flex-1">
            <Label htmlFor="med-medicine">I need</Label>
            <Select
              value={medicine}
              onValueChange={(v) => setMedicine((v ?? "any") as MedicineKey | "any")}
              items={MEDICINES.reduce<Record<string, string>>((acc, m) => {
                acc[m.value] = m.label;
                return acc;
              }, {})}
            >
              <SelectTrigger id="med-medicine" className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MEDICINES.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <label className="flex h-9 cursor-pointer items-center gap-2 text-sm">
            <Checkbox
              checked={open24h}
              onCheckedChange={(v) => setOpen24h(v === true)}
            />
            Open 24 hours
          </label>
        </div>

        {/* Stock table */}
        <div className="mt-4 overflow-x-auto rounded-lg border bg-card">
          <table className="w-full min-w-[40rem] text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="px-4 py-2.5 font-medium">Pharmacy</th>
                {MEDICINE_COLUMNS.map((c) => (
                  <th key={c.key} className="px-4 py-2.5 font-medium">
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-4">
                    <ListSkeleton rows={5} />
                  </td>
                </tr>
              ) : pharmacies.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-muted-foreground"
                  >
                    No pharmacies match these filters.
                  </td>
                </tr>
              ) : (
                pharmacies.map((p) => (
                  <tr
                    key={p.id}
                    className="border-b last:border-0 hover:bg-accent/40"
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium">{p.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {p.area} · {p.open24h ? "open 24 hours" : "day hours"} ·{" "}
                        <a href={`tel:${p.phone.replace(/[^0-9]/g, "")}`} className="hover:underline">
                          {p.phone}
                        </a>
                      </div>
                    </td>
                    {MEDICINE_COLUMNS.map((c) => {
                      const stock = p.stock.find((s) => s.medicine === c.key);
                      return (
                        <td key={c.key} className="px-4 py-3">
                          <StockCell units={stock?.units ?? null} />
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Shortages (Supply Agent) */}
      <aside>
        <h2 className="text-lg font-bold">Shortages the supply agent found</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          High-risk districts where most pharmacies are low on something.
        </p>
        <ul className="mt-4 space-y-3">
          {shortages.map((s) => (
            <li
              key={s.id}
              className="rounded-lg border border-l-4 border-l-[#7c3aed] bg-card p-3.5"
            >
              <p className="text-sm font-semibold">{s.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {s.detail}
              </p>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
