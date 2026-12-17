"use client";

/**
 * The actual Leaflet map. Loaded with next/dynamic (ssr: false) from
 * risk-map.tsx because Leaflet touches `window`.
 *
 * Responsibilities:
 *  - fetch district boundaries once (lib/geo.ts) and color them by risk
 *  - toggle hospital / pharmacy marker layers
 *  - click a district → notify parent (sidebar swaps to district detail)
 *  - when a district is selected elsewhere (sidebar), zoom the map to it
 */

import { useEffect, useMemo, useState } from "react";
import L from "leaflet";
import { GeoJSON, MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

import { districtByGeoName, loadDistrictGeoJson } from "@/lib/geo";
import { RISK_META } from "@/lib/risk";
import type { DistrictFeature, DistrictGeoJson } from "@/lib/geo";
import type { District, Hospital, Pharmacy } from "@/lib/types";

const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION =
  '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

/** Hospital marker: white rounded square with a green + (as in prototype). */
function makeIcon(symbol: string, color: string): L.DivIcon {
  return L.divIcon({
    className: "",
    html: `<span style="display:grid;place-items:center;width:20px;height:20px;border-radius:5px;background:#fff;border:1.5px solid ${color};color:${color};font-size:14px;font-weight:700;line-height:1;box-shadow:0 1px 3px rgba(0,0,0,.3)">${symbol}</span>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}

const HOSPITAL_ICON = makeIcon("+", "#0f5132");
const PHARMACY_ICON = makeIcon("P", "#7c3aed");

/** Polygon centroid — used to place layer markers. */
function centroid(feature: DistrictFeature): [number, number] {
  const rings: number[][][] =
    feature.geometry.type === "Polygon"
      ? (feature.geometry.coordinates as number[][][])
      : (feature.geometry.coordinates as number[][][][])[0];
  let sx = 0;
  let sy = 0;
  let n = 0;
  for (const ring of rings) {
    for (const [x, y] of ring) {
      sx += x;
      sy += y;
      n++;
    }
  }
  // lat, lng order for Leaflet
  return [sy / n, sx / n];
}

interface LeafletMapProps {
  districts: District[];
  hospitals: Hospital[];
  pharmacies: Pharmacy[];
  selectedId: string | null;
  layer: "hospitals" | "pharmacies";
  onSelect: (id: string | null) => void;
}

/** Zoom helper — reacts to `selectedId` prop changes. */
function ZoomToDistrict({
  geo,
  selectedName,
}: {
  geo: DistrictGeoJson | null;
  selectedName: string | null;
}) {
  const map = useMap();
  useEffect(() => {
    if (!geo || !selectedName) return;
    const feature = geo.features.find(
      (f) => f.properties.ADM2_EN.toLowerCase() === selectedName.toLowerCase(),
    );
    if (!feature) return;
    const layer = L.geoJSON(feature as unknown as GeoJSON.Feature);
    map.fitBounds(layer.getBounds(), { padding: [30, 30], maxZoom: 9 });
  }, [geo, selectedName, map]);
  return null;
}

export default function LeafletMap({
  districts,
  hospitals,
  pharmacies,
  selectedId,
  layer,
  onSelect,
}: LeafletMapProps) {
  const [geo, setGeo] = useState<DistrictGeoJson | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);

  useEffect(() => {
    loadDistrictGeoJson().then(setGeo).catch((e: unknown) => {
      setGeoError(e instanceof Error ? e.message : "Could not load the map");
    });
  }, []);

  const byGeoName = useMemo(() => districtByGeoName(districts), [districts]);

  // Feature style: fill by risk, highlight the selected district.
  const style = useMemo(() => {
    return (feature?: GeoJSON.Feature) => {
      const name = (feature?.properties as { ADM2_EN?: string } | undefined)?.ADM2_EN;
      const district = name ? byGeoName.get(name.toLowerCase()) : undefined;
      const fill = district ? RISK_META[district.riskLevel].mapFill : "#cbd5e1";
      const isSelected = district != null && district.id === selectedId;
      return {
        fillColor: fill,
        fillOpacity: district ? 0.85 : 0.4,
        color: isSelected ? "#0f2f21" : "#ffffff",
        weight: isSelected ? 3 : 1.2,
        opacity: 1,
      };
    };
  }, [byGeoName, selectedId]);

  // Layer markers (district centroids that have facilities).
  const markers = useMemo(() => {
    if (!geo) return [];
    if (layer === "hospitals") {
      const districtsWith = new Set(hospitals.map((h) => h.district.toLowerCase()));
      return geo.features
        .filter((f) => districtsWith.has(f.properties.ADM2_EN.toLowerCase()))
        .map((f) => {
          const d = byGeoName.get(f.properties.ADM2_EN.toLowerCase());
          return d
            ? { id: d.id, pos: centroid(f) as [number, number], icon: HOSPITAL_ICON }
            : null;
        })
        .filter((m): m is NonNullable<typeof m> => m !== null);
    }
    const districtsWith = new Set(pharmacies.map((p) => p.district.toLowerCase()));
    return geo.features
      .filter((f) => districtsWith.has(f.properties.ADM2_EN.toLowerCase()))
      .map((f) => {
        const d = byGeoName.get(f.properties.ADM2_EN.toLowerCase());
        return d
          ? { id: d.id, pos: centroid(f) as [number, number], icon: PHARMACY_ICON }
          : null;
      })
      .filter((m): m is NonNullable<typeof m> => m !== null)
      .filter((m, i, arr) => arr.findIndex((x) => x.id === m.id) === i);
  }, [geo, layer, hospitals, pharmacies, byGeoName]);

  const selectedName = useMemo(() => {
    const d = districts.find((x) => x.id === selectedId);
    return d ? d.name : null;
  }, [districts, selectedId]);

  if (geoError) {
    return (
      <div className="grid place-items-center p-6 text-center text-sm text-muted-foreground">
        {geoError}
      </div>
    );
  }

  return (
    <MapContainer
      center={[23.685, 90.3563]}
      zoom={7}
      minZoom={6}
      maxZoom={12}
      scrollWheelZoom
      className="absolute inset-0"
      zoomControl={false}
    >
      <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />

      {geo ? (
        <GeoJSON
          key={selectedId ?? "all"}
          data={geo as unknown as GeoJSON.GeoJsonObject}
          style={style}
          eventHandlers={{
            click: (e) => {
              const feature = (e.sourceTarget as { feature?: DistrictFeature })
                .feature;
              const name = feature?.properties.ADM2_EN;
              if (!name) return;
              const d = byGeoName.get(name.toLowerCase());
              if (d) onSelect(d.id);
            },
          }}
        />
      ) : null}

      {markers.map((m) => (
        <Marker
          key={`${layer}-${m.id}`}
          position={m.pos}
          icon={m.icon}
          eventHandlers={{ click: () => onSelect(m.id) }}
        />
      ))}

      <ZoomToDistrict geo={geo} selectedName={selectedName} />
    </MapContainer>
  );
}
