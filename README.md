# DengueNet BD — Frontend

A map-based dengue risk and emergency support system for Bangladesh.
**This repository currently contains the frontend only** — data is served from
local sample data through a single typed API layer, so the backend team can
plug in Supabase / API routes without touching any UI.

CSE327 Software Engineering · Section 07 · Group 04

## Quick start

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build (runs TypeScript)
npm run lint     # eslint
npx tsc --noEmit # typecheck only
```

## Pages

| Route        | What it shows                                                        |
| ------------ | -------------------------------------------------------------------- |
| `/`          | Landing page: hero, features, agent pipeline, stats, CTA             |
| `/map`       | Main screen: risk map of all 64 districts + district detail sidebar  |
| `/hospitals` | Hospital finder: AI ranking of free beds / ICU / distance            |
| `/emergency` | 999 / 16263 / 333, ambulances by district, warning signs             |
| `/medicine`  | Pharmacy stock table + supply-agent shortage alerts                  |
| `/admin`     | Outbreak simulation, approve/override agent plan, activity log       |

## Folder structure

```
app/                      Route tree (Next.js App Router)
├── layout.tsx            Root layout: fonts, metadata, Navbar, Footer
├── page.tsx              Landing page
├── globals.css           Theme tokens: risk colors, emergency red, brand green
└── map|hospitals|emergency|medicine|admin/page.tsx   One file per route

components/
├── ui/                   shadcn primitives — GENERATED, do not hand-edit
├── layout/               Navbar, Footer, nav-links.ts (shared link list)
├── landing/              One file per landing section: hero, features, …
├── map/                  risk-map-client (page state), leaflet-map,
│                         district-list, district-detail, map-legend, …
├── hospitals/            hospital-finder (includes rankHospitals — reuse this)
├── emergency/            emergency-content
├── medicine/             medicine-content
├── admin/                admin-content
└── shared/               RiskBadge, RiskBar, StatTile, CallButton, PageHeader

lib/                      All logic and data live here
├── api.ts                ★ THE SEAM — every fetch goes through these functions
├── types.ts              District, Hospital, Pharmacy, Ambulance, AgentAction…
├── risk.ts               Risk levels, colors, score→level thresholds
├── geo.ts                GeoJSON loading + district-name alias mapping
└── data/                 Sample data (barrel: data/index.ts)
    ├── districts.ts      64 districts, ranked
    ├── hospitals.ts      73 hospitals
    ├── pharmacies.ts     pharmacy stock
    ├── ambulances.ts     ambulance directory
    └── agents.ts         agent plan, activity log, shortages

hooks/use-dengue-data.ts  React hooks wrapping lib/api (useDistricts, …)
public/data/              bangladesh-districts.geojson (64 boundaries)
```

## How to wire the backend (for the backend team)

1. Keep every exported function signature in **`lib/api.ts`** unchanged.
2. Replace the body of each function with `fetch("/api/…")` or a Supabase
   query, returning the same types from **`lib/types.ts`**.
3. Nothing else changes. Components only ever import from `lib/api` and
   `lib/types` — they never touch `lib/data/*` directly.

Search for `TODO(backend)` to find the two UI-only stubs (the Sign in button).

## Design system

- **Risk colors** are defined twice and must stay in sync:
  CSS vars `--color-risk-*` in `app/globals.css`, and `RISK_META` in
  `lib/risk.ts` (used for badges, bars and map fills).
- Score → level thresholds live in `lib/risk.ts` (`riskLevelForScore`).
- Fonts: Inter (UI) + Hind Siliguri (Latin + Bengali, Bangla-ready).
- Primary brand green `#0f5132`, emergency red `#d62839`.

## Map notes

- Leaflet + react-leaflet, loaded with `dynamic(..., { ssr: false })`
  (Leaflet needs `window`).
- Boundaries: `public/data/bangladesh-districts.geojson`, fetched once and
  memoized in `lib/geo.ts`.
- The GeoJSON uses pre-2018 spellings (Chittagong, Comilla, Jessore…);
  `lib/geo.ts` maps our modern names to them. **Add new aliases there** if a
  district fails to color in.

## Testing plan (not yet added)

- Vitest for pure logic: `rankHospitals`, `riskLevelForScore`, `lib/api`
- Playwright for the six routes
