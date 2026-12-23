# Iron Gate — Sales (React)

The sales module of Iron Gate Supplies, rebuilt with Vite + React + TypeScript.
It runs **next to** the legacy single-file app and uses the same Supabase project,
the same tables, RPCs and permission rules. Nothing in the database was changed.

**Version 0.3:** login (company on the same page), the sale orders list, the full sale order screen
(new order + edit, mobile and desktop, same look as the legacy app) and the legacy print.
**Saving is off on production.** It opens only with `VITE_SAVE=TEST` and a Supabase URL that is not
the production project (see below). The demo build (`VITE_DEMO=1`) saves in memory only.

## Stack
Vite 5 · React 18 · TypeScript · Tailwind CSS · TanStack Query / Table / Virtual ·
react-hook-form + zod · @supabase/supabase-js · react-router (hash, RTL) · vite-plugin-pwa ·
font: Readex Pro (like the legacy app) with Cairo as fallback, both bundled, work offline.

## Environment variables
Copy `.env.example` to `.env` and fill:

| Variable | What |
|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | the anon / publishable key (the same public key the legacy app uses) |
| `VITE_SAVE` | `TEST` turns the save button on. Ignored (save stays off) if the URL is the production project. |
| `VITE_DEMO` | `1` = QA build with in-memory fake data. Never for the real build. |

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

## Deploy (GitHub Pages, repo IRON-GATE-REACT)
The build uses relative paths (`base: './'`) and hash routes (`#/orders/…`),
so `dist/` works from any folder with no server rules.

1. `npm run build` with the right `.env`.
2. Put everything inside `dist/` (plus an empty `.nojekyll`) on the `gh-pages` branch, replacing what is there.
   Pages is set to serve `gh-pages` from `/ (root)`.
3. Open `https://ah7306771-lang.github.io/IRON-GATE-REACT/`.

The legacy app lives in its own repo (IRON-GATE) and is not touched by this one.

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

## App shell (copied from legacy)
- `src/app/shell/`: top bar, sidebar, footer, apps page data (`navdata.json`, legacy nav metadata), theme,
  and the ported legacy mobile passes (`igmxEngine.ts`, `mobileFix55.ts`, `mobileFix.ts`).
- `src/styles/legacy-shell.css` and `legacy-login.css` are generated from the legacy CSS (tooling outside
  the repo); edit the generator, not the files, when the legacy look changes.
- Favorites and recent pages are stored in localStorage (`igr_` prefix), not in the database.

## The sale order screen
- `features/sales/orders/edit/OrderEdit.tsx` holds the draft and the actions; `Mob.tsx` is the legacy
  mobile (g2) screen, `Desk.tsx` the legacy desktop page. Both use the legacy class names.
- `lib/legacy/edit.ts` = the legacy soDraft rules (pick group/item/unit, prices, discounts, totals).
  `lib/legacy/save.ts` = the legacy save (same rows, same `upsert` wrapper) behind the save gate.
- Desktop CSS: `styles/legacy-so-desk.css` is generated from the legacy page's own CSS
  (a CSSOM dump at 1366 px, rules scoped to `#content`), plus `legacy-so-desk-base.css`.
  Mobile sizes: `legacy-g2-edit.css` + `legacy-g2-fix.css`.
- Not ported yet (they show a message instead): credit box, stock panel, customer finance, OCR,
  column drag-resize, deal-cycle popup, auto purchase order, delete / close / convert / cancel approval.

## How the numbers are kept equal to the legacy app
The calculations (`solOrderValue`, collected/remaining, actual weight, approvals,
status, deal cycle, `soPriceRefresh` totals, total quantity) are ported line by line from
the legacy file into `src/lib/legacy` and `features/sales/orders/model.ts`.
The print uses the legacy print HTML and CSS unchanged, shown in an iframe.
