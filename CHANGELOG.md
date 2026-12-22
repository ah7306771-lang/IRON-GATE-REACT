# Changelog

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
