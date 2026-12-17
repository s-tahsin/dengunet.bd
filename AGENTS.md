<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project notes

## Repo shape

- Single Next.js App Router app, one package, npm (`package-lock.json`). No monorepo, test suite, CI, or env files yet.
- `app/` is the only route tree. `components/ui/` is a large shadcn component kit; `lib/` and `hooks/` hold app utilities.
- Next.js 16.4.6, React 19.3, Tailwind CSS 4.3 via Turbopack. There is no `tailwind.config.*`: theme tokens live in `app/globals.css`, and `next.config.ts` wires `@tailwindcss/turbopack` for `*.css`.
- `cacheComponents: true` and `partialPrefetching: true` are enabled. This changes data fetching and prefetch behavior; read `node_modules/next/dist/docs/01-app/01-getting-started/08-caching.md` and `node_modules/next/dist/docs/01-app/02-guides/adopting-partial-prefetching.md` before changing it.
- Route types (`LayoutProps<"/">`, `.next/types`) are generated. On a fresh clone, run the dev server or build once before `tsc`.

## Commands

- `npm run dev` — dev server. It rewrites the managed block at the top of this file, so commit that block rather than deleting it.
- `npm run build` — production build. It runs TypeScript but **not** ESLint.
- `npm run lint` — bare `eslint` across the repo. Pass a path for one file: `npx eslint app/page.tsx`.
- `npx tsc --noEmit` — full typecheck; there is no `typecheck` script.
- Known lint baseline, not caused by your change: `app/page.tsx` has an unused import and an unescaped apostrophe, and `react-hooks/set-state-in-effect` fires in `components/ui/carousel.tsx` and `hooks/use-mobile.ts`.

## UI conventions

- shadcn is configured with style `base-nova` and Base UI (`@base-ui/react`), not Radix. Add components with `npx shadcn@latest add <name>` instead of hand-rolling equivalents.
- Import `cn` from `"cn"` in components. `@/lib/utils` only re-exports it; do not add clsx/tailwind-merge locally.
- Treat `components/ui/*` as generated primitives: compose and restyle at call sites rather than rewriting them.
- `@/*` maps to the repo root. Server Components are the default; add `"use client"` only for state, effects, or event handlers.

## Shiki highlighter

- `lib/highlighter.tsx` lazy-loads only the languages in its `languages` map. Register new languages there (and in `aliases`) or they silently render as plain text.
- `hooks/use-highlighted-code.ts` tokenizes streaming code incrementally with Shiki grammar state. Keep the append/state model instead of re-highlighting the full string on every render.
