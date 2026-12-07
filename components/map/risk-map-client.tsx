"use client";

/**
 * /map — the main screen: fixed sidebar (risk summary → district list →
 * district detail) + full-bleed Leaflet map with layer toggles and legend.
 *
 * State lives here; children are presentational.
 */

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { DistrictList } from "./district-list";
import { DistrictDetail } from "./district-detail";
import { RiskCountTiles, RiskStrip } from "./risk-summary";
import { MapLegend } from "./map-legend";
import { LayerToggle } from "./layer-toggle";
import { ListSkeleton } from "@/components/shared/list-skeleton";
import { useDistricts, useHospitals } from "@/hooks/use-dengue-data";
import { getPharmacies } from "@/lib/api";
import type { Pharmacy } from "@/lib/types";

// Leaflet touches `window` — must never render on the server.
const LeafletMap = dynamic(() => import("./leaflet-map"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 grid place-items-center bg-muted/60 text-sm text-muted-foreground">
      <span className="inline-flex items-center gap-2">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        Loading the map…
      </span>
    </div>
  ),
});

export function RiskMapClient() {
  const { data: districts, loading } = useDistricts();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [layer, setLayer] = useState<"hospitals" | "pharmacies">("hospitals");

  const selected = districts?.find((d) => d.id === selectedId) ?? null;
  // Hospitals of the selected district (for the detail panel) …
  const { data: selectedHospitals } = useHospitals(selected?.name);
  // … and every hospital, for the map's layer markers.
  const { data: allHospitals } = useHospitals();

  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([]);
  useEffect(() => {
    let alive = true;
    getPharmacies().then((list) => {
      if (alive) setPharmacies(list);
    });
    return () => {
      alive = false;
    };
  }, []);

  const list = districts ?? [];

  return (
    <div className="flex flex-col lg:h-[calc(100vh-3.5rem)] lg:flex-row">
      {/* Sidebar — its own scroll pane on desktop; normal flow on mobile */}
      <aside className="w-full border-b bg-card lg:w-[26rem] lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <div className="space-y-5 p-5">
          {selected ? (
            <DistrictDetail
              district={selected}
              hospitals={selectedHospitals ?? []}
              onBack={() => setSelectedId(null)}
            />
          ) : (
            <>
              <div>
                <h1 className="text-2xl font-bold tracking-tight">
                  Dengue risk in Bangladesh
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {list.reduce((s, d) => s + d.cases7d, 0).toLocaleString()} cases
                  reported in the last 7 days. Colours are updated by the risk
                  agent.
                </p>
              </div>

              {loading ? (
                <ListSkeleton rows={4} />
              ) : (
                <>
                  <RiskStrip districts={list} />
                  <RiskCountTiles districts={list} />
                  <section>
                    <h2 className="mb-2 text-sm font-semibold">
                      Districts, most to least dangerous
                    </h2>
                    <DistrictList
                      districts={list}
                      loading={loading}
                      selectedId={selectedId}
                      onSelect={setSelectedId}
                    />
                  </section>
                </>
              )}
            </>
          )}
        </div>
      </aside>

      {/* Map */}
      <div className="relative min-h-[26rem] flex-1 overflow-hidden lg:min-h-0">
        {list.length > 0 ? (
          <LeafletMap
            districts={list}
            hospitals={allHospitals ?? []}
            pharmacies={pharmacies}
            selectedId={selectedId}
            layer={layer}
            onSelect={setSelectedId}
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center bg-muted/60 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Loading the map…
            </span>
          </div>
        )}

        {/* Layer toggles (top-left of the map) */}
        <div className="absolute left-3 top-3 z-[1000] flex gap-1 rounded-lg border bg-card/95 p-1 shadow-sm backdrop-blur">
          <LayerToggle
            active={layer === "hospitals"}
            onClick={() => setLayer("hospitals")}
          >
            Hospitals
          </LayerToggle>
          <LayerToggle
            active={layer === "pharmacies"}
            onClick={() => setLayer("pharmacies")}
          >
            Pharmacies
          </LayerToggle>
        </div>

        {/* Legend (bottom-left) */}
        <MapLegend districts={list} className="absolute bottom-8 left-3 z-[1000]" />
      </div>
    </div>
  );
}
