# Iron Gate — Sales (React)

The sales module of Iron Gate Supplies, rebuilt with Vite + React + TypeScript.
It runs **next to** the legacy single-file app and uses the same Supabase project,
the same tables, RPCs and permission rules. Nothing in the database was changed.

**Phase 1 (this version) is read-only:** login, the sale orders list and the order view
with the legacy print. It never inserts, updates or deletes anything.

## Stack
Vite 5 · React 18 · TypeScript · Tailwind CSS · TanStack Query / Table / Virtual ·
react-hook-form + zod · @supabase/supabase-js · react-router (hash, RTL) · vite-plugin-pwa ·
font: Cairo (legacy TTF) (bundled, works offline).

## Environment variables
Copy `.env.example` to `.env` and fill:

| Variable | What |
|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | the anon / publishable key (the same public key the legacy app uses) |

Keys are read only from env; none are written in the code.
**Right now `.env` points at the production project, read-only** (agreed for phase 1).
Before any phase that saves data, switch `.env` to a TEST project (a restored copy of production)
and rebuild. Nothing else has to change.

Never put a `service_role` key here: it ends up in the browser bundle.

## Install / run
```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck
npm run build      # output in dist/
npm run preview    # serve dist/ locally
```

## Deploy under `/app` on the same domain
The build uses relative paths (`base: './'`) and hash routes (`#/orders/…`),
so `dist/` works from any sub-folder with no server rules.

1. `npm run build` with the right `.env`.
2. Copy everything inside `dist/` into an `app/` folder at the root of the site
   (for GitHub Pages: the `app/` folder of the Pages branch). Do not touch the legacy `index.html`.
3. Open `https://<your-domain>/app/`.

The legacy app keeps its login per browser tab (sessionStorage), so the new app asks for the
same user number and password once per tab. Users, permissions and company choice are the same.

## Structure
```
src/app                     router, layout, providers, session (login → company → ready)
src/features/auth           login and company pages
src/features/sales/orders   api.ts, hooks.ts, model.ts, print.ts, list/, view/, components/
src/lib/supabase.ts         client from env, company header, upsert wrapper (same as legacy)
src/lib/format.ts           numbers, dates (day/month/year), escaping — copied from legacy
src/lib/legacy/             legacy rules ported 1:1 (permissions, units, calculations, loading)
src/ui                      button, input, select, card, table, badge, states
src/demo                    QA only (VITE_DEMO=1), never used by the real build
```

## How the numbers are kept equal to the legacy app
The calculations (`solOrderValue`, collected/remaining, actual weight, approvals,
status, deal cycle, `soPriceRefresh` totals, total quantity) are ported line by line from
the legacy file into `src/lib/legacy` and `features/sales/orders/model.ts`.
The print uses the legacy print HTML and CSS unchanged, shown in an iframe.
