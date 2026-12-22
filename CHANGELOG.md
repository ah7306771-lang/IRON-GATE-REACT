# Changelog

## 0.2.0 — 2026-12-22 — Legacy look (file 26), read-only
- Same design as file 26 on mobile and desktop: Cairo font (the legacy TTF files), legacy navy/gold colors,
  cards, field boxes, sizes and SVG icons (no emoji).
- Login: legacy banner page on desktop, legacy mobile login with the hm+ brand at the bottom.
  "Remember me" keeps the user number only, never the password.
- Top bars and menus like the legacy app (mobile navy bar + desktop two-line bar).
- Orders list: legacy mobile cards and the legacy desktop table.
- Order view: mobile g2 screen (steps, tabs بيانات/أصناف/دفع/ملاحظات, item cards, payment terms,
  dock with total, share, purchase order and print) and the legacy desktop page
  (deal cycle, execution, data card, items table, payment terms, notes).
- Print preview bar restyled like the legacy app.
- Side-by-side screenshots at 390 and 1366 in compare/.
- Not done in this version (read-only): side menu on desktop, bell / new order / save buttons,
  credit-limit box, approval log, stock table under items.
- Note: legacy mobile pay tab shows "—" for the terms boxes; this version shows the saved values
  (0 / 1 / 15 for order 0101), the same values the legacy desktop page shows.

## 0.1.0 — 2026-12-22 — Phase 1 (read-only)
- Login with the legacy user number + password, profile and company check (`company_access_check`), same permissions.
- Sale orders list: search, status, customer, rep, date range (typed as day/month/year), sort, virtual scroll,
  same columns, approval and status chips, deal cycle, totals row. Cards on mobile.
- Order view (read-only): header, deal cycle, items, services, totals, notes.
- Print of the sale order and the purchase order with the legacy HTML/CSS in an iframe.
- Loading skeletons, empty and error states with the real message and a retry.
- PWA (installable, works offline for the app shell).
- Checked against the legacy app on 7 real orders: list cells, totals row, quantities, approvals,
  status, deal cycle and printed text are identical.
