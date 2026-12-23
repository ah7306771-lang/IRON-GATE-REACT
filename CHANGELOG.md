# Changelog

## 0.5.0 — 2026-12-23 — Foundation rebuilt like the legacy app
- Login screen rebuilt from the legacy #login markup and CSS: date bar, banner, logo frame, fields with icons,
  Caps Lock hint, company picker, remember-me (same as legacy saveLogin, device only), forgot-password
  WhatsApp dialog, «BY Ahmed Hamdy». Button colors and mobile font follow what legacy shows at each width.
  The consolidated «كل الشركات» view stays in the legacy app.
- App shell copied from legacy: top bar, header menus, footer, sidebar with the same groups and order,
  favorites and «الأخيرة» (kept on the device only, one entry per screen), apps page, dashboard KPIs.
- Legacy runtime mobile passes ported (igmx engine, fix55, top-bar name fit) so phone layouts match.
- Back button in the top bar now shows after hash navigation.
- Desktop sale order screen sits inside the shell again without being hidden by shell rules.
- Screens not ported yet show a page that opens them in the legacy app.

## 0.4.0 — 2026-12-23 — Save and close on the real database
- Saving a sale order and closing orders now write to the production project (Ahmed's decision).
- Writes copy legacy file 26 exactly so the old app reads the orders:
  head via igSoWriteHeads (update by id, upsert on id if no row came back), items upserted on
  (sale_order_id, line_no) then lines above the item count deleted, terms in sale_order_terms by order_no
  with updated_at, soNextNum in app_counters.
- After a save, like legacy soSave: draft purchase order generated or updated (igAutoPoFromSale, uses the
  existing ig_purchase_next_number RPC), approval alert in alert_events when the order goes to approval,
  and tracking auto-start when approvals are off.
- Not ported yet: mobile push notifications and the rep copy onto linked policies (igRepCascade).

## 0.3.2 — 2026-12-23 — Own repo
- Moved to its own repo IRON-GATE-REACT, served by GitHub Pages from the gh-pages branch.
- Removed the copy under app/ in the legacy IRON-GATE repo.

## 0.3.1 — 2026-12-23 — Orders list: cycle, open and print / close columns
- Desktop orders list gets the three legacy columns: «الدورة» (legacy deal-cycle circles and icons),
  «🔗 فتح في أمر البيع» (gold underlined link), and «طباعة / إقفال» (navy print button on every row,
  close button on open orders only). Sizes and colors taken from the legacy page.
- Print opens the sale order print for that row (same as legacy so19Print / soSaleView).
- Close follows legacy soCloseFromList: confirm (with the remaining-quantity warning), optional reason,
  then updates closed / closed_at / close_reason / updated_at. Off on production like every other save:
  it shows the "save off" message. Works in demo and on a TEST project.
- "مقفول" status chip is amber, like legacy.

## 0.3.0 — 2026-12-23 — Full sale order screen (save off on production)
- Company picker on the login page, like the legacy app.
- "+ أمر بيع جديد" in the list and in the order menu; new order opens with the next number.
  Asks before clearing only when the screen has data (legacy soNew).
- Full order screen on mobile (g2: steps, tabs, item sheet, payment terms, notes, dock) and desktop
  (legacy page: deal cycle, data card, items table with column setup, pricing, charges, notes).
- Same font (Readex Pro), colors, sizes and dialogs as the legacy app; desktop CSS generated from
  the legacy page itself.
- Deal cycle on the order screen follows the legacy rule: a new / unapproved order shows
  "اعتماد" as the current step.
- Save: off on production; opens on a TEST project (`VITE_SAVE=TEST`); in-memory in the demo build.
- Not ported yet: credit box, stock panel, customer finance, OCR, column drag-resize,
  deal-cycle popup, auto purchase order, delete / close / convert / cancel approval.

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
