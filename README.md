**Live demo:** https://dengunet-bd.vercel.app

# dengunet.bd

Map-based dengue risk and emergency support system for Bangladesh. Shows districts coloured by risk, hospital beds, ambulances and medicine, using AI agents. CSE327 project.

## What's in here

- **Frontend** — Next.js App Router app (`app/`, `components/`, `hooks/`, `lib/`) with the risk map, hospital finder, emergency numbers, medicine stock, and role-based portals (public / hospital staff / admin).
- **AI agents** — rule-based Risk, Hospital, Supply and Coordinator agents in `lib/agents/`, run from the admin console with human approve/override.
- **Backend API** — Next.js route handlers in `app/api/*` serve the UI; they read Supabase `app_*` views and fall back to the seed JSON in `lib/data/seed` when the database is unreachable.
- **Auth** — Google + email/password sign-in via Supabase (`/login`, `/signup`, `/auth/callback`), role-gated `/portal`, `/staff`, `/admin`.
- **Database** — schema and migrations in `supabase/`.

## Getting started

```bash
npm install
cp .env.local.example .env.local   # then fill in your Supabase URL + publishable key
npm run dev
```

Open http://localhost:3000.

- Without `.env.local` the app still runs — API routes serve the seed JSON data.
- With it, data comes from Supabase and sign-in (Google/email) works. Enable the Google provider in Supabase → Authentication → Providers.

## Commands

- `npm run dev` — dev server
- `npm run build` — production build
- `npm run lint` — ESLint
- `npx tsc --noEmit` — typecheck
