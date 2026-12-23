// @ts-nocheck
// تحميل بيانات اللوحة — قراءة بس (select) من نفس الجداول وبنفس طريقة التحويل بتاعة البرنامج القديم
// (loadMaster + loadDocs + txLoadTreasuryFromDb + loadQuotes + loadOpening + loadOrderTerms + supLoadPaymentPlans + igPurchaseFetchAll + OB.load + custodyLoad)
// الفرق الوحيد: مفيش أي كتابة (لا مزامنة ولا seeding لخطط السداد ولا heal) — اللوحة بتقرا وبس.
import { sb } from '../../../lib/supabase'
import { fetchAllRows, unpackObj, unpackSO, SO_ITEM_SPEC } from '../../../lib/legacy/data'
import * as E from './engine'

const SHIP_SPEC: any = [['policyNo', 'policy_no', 't'], ['date', 'date', 'd'], ['supplier', 'supplier', 't'], ['customer', 'customer', 't'], ['company', 'company', 't'], ['site', 'site', 't'], ['saleOrderId', 'sale_order_id', 't'], ['saleOrderNo', 'sale_order_no', 't'], ['terms.cashPct', 'terms_cash_pct', 'n'], ['terms.installments', 'terms_installments', 'n'], ['terms.periodDays', 'terms_period_days', 'n'], ['applyDiscount', 'apply_discount', 'b'], ['applyVat', 'apply_vat', 'b'], ['vatPct', 'vat_pct', 'n'], ['applyProfitTax', 'apply_profit_tax', 'b'], ['profitTaxPct', 'profit_tax_pct', 'n'], ['totals.subtotal', 'subtotal', 'n'], ['totals.tax', 'tax', 'n'], ['totals.discount', 'discount', 'n'], ['totals.grandTotal', 'grand_total', 'n'], ['notes', 'notes', 't']]
const SHIP_ITEM_SPEC: any = [['factory', 'factory', 't'], ['diameter', 'diameter', 't'], ['type', 'type', 't'], ['agingStatus', 'aging_status', 't'], ['supplyQty', 'supply_qty', 'n'], ['actualWeight', 'actual_weight', 'n'], ['weightTon', 'weight_ton', 'n'], ['buyPrice', 'buy_price', 'n'], ['sellPrice', 'sell_price', 'n'], ['tax', 'tax', 'n'], ['discount', 'discount', 'n'], ['total', 'total', 'n'], ['notes', 'notes', 't'], ['unitNo', 'unit_no', 't'], ['unitName', 'unit_name', 't'], ['unitFactor', 'unit_factor', 'n'], ['supplyUnitQty', 'supply_unit_qty', 'n'], ['actualWeightUnitQty', 'actual_weight_unit_qty', 'n']]
const SETTINGS_DEFAULT = { tax: 14, profitTax: 1, discount1pct: true, currency: 'ج.م', warehouses: [] }

const groupBy = (rows, fk) => { const m = new Map(); rows.forEach((r) => { if (!m.has(r[fk])) m.set(r[fk], []); m.get(r[fk]).push(r) }); return m }
const soft = (p, d) => Promise.resolve(p).catch((e) => { try { console.warn('[dash load]', e) } catch (_) { } return d })
const okRows = (r) => (r && !r.error ? r.data || [] : [])
async function tbl(name) { let r = await sb().from(name).select('*').order('sort'); if (r.error) r = await sb().from(name).select('*'); return okRows(r) }
async function pageAll(table, build) { const out = []; let off = 0; for (; ;) { const r = await build(sb().from(table).select('*')).range(off, off + 999); if (r.error) throw r.error; const a = r.data || []; out.push(...a); if (a.length < 1000) break; off += 1000 } return out }
const planNum = (v) => (v === null || v === undefined || v === '' ? null : Number(v))

async function loadMasters(st) {
  const [cu, su, di, ig, wh, ba, sa, fa, reps, se] = await Promise.all([
    tbl('customers'), tbl('suppliers'), tbl('diameters'), soft(tbl('item_groups'), []), soft(tbl('warehouses'), []), soft(tbl('banks'), []), soft(tbl('safes'), []), soft(tbl('factories'), []), soft(tbl('sales_reps'), []),
    sb().from('settings').select('data').eq('id', 1).maybeSingle(),
  ])
  st.customers = cu.map((x) => ({ name: x.name, code: x.code, applyDiscount1Pct: !!x.apply_discount_1pct, creditLimit: x.credit_limit == null || x.credit_limit === '' ? '' : +x.credit_limit, accountId: x.account_id, accountCode: x.account_code, accountName: x.account_name }))
  st.suppliers = su.map((x) => ({ name: x.name, code: x.code, accountId: x.account_id, accountCode: x.account_code, accountName: x.account_name }))
  st.diameters = di.map((x) => x.name)
  st.diameterGroups = {}; di.forEach((x) => { if (x && x.group_id) st.diameterGroups[x.name] = x.group_id })
  st.itemGroups = ig.map((x) => ({ id: x.id, name: x.name }))
  st.warehouses = wh.map((x) => ({ id: x.id, parentId: x.parent_id, code: x.code, name: x.name }))
  const tr = (x) => ({ code: x.code, name: x.name, accountId: x.account_id, accountCode: x.account_code, accountName: x.account_name })
  st.banks = ba.map(tr); st.safes = sa.map(tr)
  st.factories = fa.map((x) => x.name)
  st.salesReps = reps.map((x) => ({ code: x.code, name: x.name, deptCode: x.dept_code }))
  st.settings = Object.assign({}, SETTINGS_DEFAULT, (se && se.data && se.data.data) || {})
}
async function loadUsers(st) {
  const r = await sb().from('profiles').select('id,user_no,name,role,active,must_change,perms,is_consolidated').order('user_no')
  st.users = okRows(r).map((x) => ({ id: x.id, no: x.user_no, name: x.name, role: x.role, active: x.active }))
}
async function loadDocs(st) {
  const [hs0, his] = await Promise.all([fetchAllRows('shipments', ['id']), fetchAllRows('shipment_items', ['shipment_id', 'line_no'])])
  const hs = hs0.filter((h) => !h.deleted_at), li = groupBy(his, 'shipment_id')
  st.shipments = []; st.policies = []
  hs.forEach((h) => {
    const rec = unpackObj(h, SHIP_SPEC, { id: h.id })
    rec.company_id = h.company_id; rec.glEntryId = h.gl_entry_id || null
    rec.items = (li.get(h.id) || []).map((x) => unpackObj(x, SHIP_ITEM_SPEC))
    ;(h.is_posted ? st.shipments : st.policies).push(rec)
  })
  const [ss0, sis] = await Promise.all([fetchAllRows('sale_orders', ['id']), fetchAllRows('sale_order_items', ['sale_order_id', 'line_no'])])
  const so = groupBy(sis, 'sale_order_id')
  st.saleOrders = ss0.filter((h) => !h.deleted_at).map((h) => { const rec = unpackSO(h); rec.items = (so.get(h.id) || []).map((x) => unpackObj(x, SO_ITEM_SPEC)); return rec })
}
async function loadTreasury(st) {
  const rows = await fetchAllRows('treasury_entries', ['id'])
  const out = []
  rows.forEach((r) => {
    if (r && r.deleted_at) return
    const d = r && r.data
    if (d && d.id) { const e = JSON.parse(JSON.stringify(d)); if (!Array.isArray(e.allocations)) e.allocations = []; if (e.chqImpact === 'endorseOut') { e.method = 'bank'; e.status = 'endorsed_out' } else if (e.method === 'cash') e.status = 'cash'; else if (e.method === 'transfer') e.status = 'transfer'; out.push(e) }
  })
  st.treasuryTransfers = out.filter((e) => e.entryKind === 'transfer')
  st.treasuryEntries = out.filter((e) => e.entryKind !== 'transfer')
}
async function loadQuotes(st) { const rows = await fetchAllRows('sale_quotes', ['id']); st.quotes = rows.map((r) => r.data).filter((q) => q && q.id) }
async function loadOpening(st) {
  const rows = await fetchAllRows('party_opening_balances', ['kind', 'party_name'])
  const next = { customers: {}, suppliers: {} }
  rows.forEach((r) => { if ((r.kind === 'customers' || r.kind === 'suppliers') && r.party_name) next[r.kind][r.party_name] = Number(r.amount) || 0 })
  st.partyOpening = next
}
async function loadTerms(st) { const rows = await fetchAllRows('sale_order_terms', ['order_no']); const next = {}; rows.forEach((r) => { if (r && r.order_no && r.data) next[String(r.order_no)] = r.data }); st.orderTerms = next }
/** خطط السداد من قاعدة البيانات بس (القديم كان بيكتب نسخة Excel المدمجة لو ناقصة — هنا قراءة بس) */
async function loadPlans() {
  const [hr, dr] = await Promise.all([sb().from('sale_order_payment_plans').select('*').order('order_no'), sb().from('sale_order_payment_schedule').select('*').order('order_no').order('installment_no')])
  const heads = okRows(hr), details = okRows(dr), sch = new Map()
  details.forEach((r) => { const k = E.supOrderNumberKey(r.order_no); if (!sch.has(k)) sch.set(k, []); sch.get(k).push({ amount: planNum(r.amount) || 0, dueDate: String(r.due_date || '').slice(0, 10), installmentNo: Number(r.installment_no) || 1 }) })
  const map = new Map()
  heads.forEach((r) => {
    const p = { orderNo: String(r.order_no || '').trim(), customer: r.customer || '', policyNo: r.policy_no || '', invoiceTotal: planNum(r.invoice_total), cashPct: planNum(r.cash_pct), installments: Number(r.installment_count) || 0, periodDays: planNum(r.period_days), cashValue: planNum(r.cash_value), creditValue: planNum(r.credit_value), method: r.method || '', sourceRow: planNum(r.source_row), source: r.source || 'Supabase', schedule: (sch.get(E.supOrderNumberKey(r.order_no)) || []).sort((a, b) => a.installmentNo - b.installmentNo).map((d) => ({ amount: d.amount, dueDate: d.dueDate })) }
    const k = E.supOrderNumberKey(p.orderNo); if (k) map.set(k, p)
  })
  return map
}
async function loadPurchaseInvoices() {
  const heads = await pageAll('purchase_invoices', (q) => q.is('deleted_at', null).order('created_at', { ascending: false }).order('id'))
  const ids = heads.map((x) => x.id), items = []
  for (let i = 0; i < ids.length; i += 200) items.push(...(await pageAll('purchase_invoice_items', (q) => q.in('purchase_invoice_id', ids.slice(i, i + 200)).order('line_no').order('id'))))
  const by = {}; items.forEach((x) => { (by[x.purchase_invoice_id] || (by[x.purchase_invoice_id] = [])).push(x.item_data || {}) })
  return heads.map((h) => { const dt = h.data || {}; return { ...h, ...dt, id: h.id, docNo: h.invoice_no, date: dt.date || h.doc_date || '', supplier: dt.supplier || h.supplier_name || '', items: by[h.id] || [], status: h.status || 'draft' } })
}
async function loadOB() {
  const ms = await pageAll('opening_balance_masters', (q) => q.is('deleted_at', null).order('entry_date').order('doc_no'))
  const ls = await pageAll('opening_balance_lines', (q) => q.order('line_no'))
  const ids = new Set(ms.map((x) => x.id))
  return { masters: ms, lines: ls.filter((l) => ids.has(l.master_id)), loaded: true }
}
async function loadCustody() {
  const [a, e] = await Promise.all([sb().from('custody_accounts').select('*').order('code'), sb().from('custody_entries').select('*').is('deleted_at', null).order('entry_date').order('created_at')])
  if (a.error) throw a.error
  if (e.error) throw e.error
  return { accounts: a.data || [], entries: e.data || [], loaded: true }
}
function injectCustody(cc) {
  try {
    cc.entries = (cc.entries || []).filter((x) => !x._ob)
    const accs = cc.accounts || []
    E.obLines('custody').forEach((l) => {
      const a = accs.find((x) => String(x.code) === String(l.account_code)); if (!a) return
      cc.entries.push({ id: 'ob:' + l.id, _ob: true, account_id: a.id, entry_type: 'in', entry_date: l.entry_date, amount: Number(l.amount_egp) || 0, created_at: l.created_at || l.entry_date })
    })
    cc.entries.sort((a, b) => String(a.entry_date).slice(0, 10).localeCompare(String(b.entry_date).slice(0, 10)) || String(a.created_at || '').localeCompare(String(b.created_at || '')))
  } catch (e) { console.warn(e) }
}

// ———— أرصدة البنوك والخزن (treasuryStmtLoadGL من غير heal) ————
async function stmtLoadGL(accountId, accountCode) {
  const none = { opening: 0, available: false, periodLines: [] }
  let accR
  if (accountId) accR = await sb().from('gl_accounts').select('*').eq('id', accountId).maybeSingle()
  else if (accountCode) accR = await sb().from('gl_accounts').select('*').eq('account_code', accountCode).maybeSingle()
  else return none
  if (accR.error) throw accR.error
  const acc = accR.data
  if (!acc) return none
  const base = Number(acc.opening_debit || 0) - Number(acc.opening_credit || 0) + Number(acc.opening_balance || 0)
  const all = []; let off = 0
  for (; ;) { const r = await sb().from('gl_entry_lines').select('entry_id,debit,credit,description').eq('account_id', acc.id).range(off, off + 999); if (r.error) throw r.error; const a = r.data || []; all.push(...a); if (a.length < 1000) break; off += 1000 }
  const ids = [...new Set(all.map((x) => x.entry_id).filter(Boolean))], entries = []
  for (let i = 0; i < ids.length; i += 400) { const r = await sb().from('gl_entries').select('*').in('id', ids.slice(i, i + 400)); if (r.error) throw r.error; entries.push(...(r.data || [])) }
  const em = new Map(entries.map((e) => [e.id, e])), periodLines = []
  all.forEach((l) => { const e = em.get(l.entry_id); if (!e || e.status !== 'posted') return; periodLines.push({ entry_id: l.entry_id, no: e.entry_no || '', net: Number(l.debit || 0) - Number(l.credit || 0) }) })
  return { opening: base, available: true, periodLines }
}
/** نفس dxTreasuryTotal (للوحة الرئيسية) و adTrCompute (للوحة الخزينة/البنوك) بعد ما الحالة اتحمّلت */
async function computeTreasury() {
  const refs = E.treasuryStmtPostedRefs(), linked = (l) => refs.ids.has(String(l.entry_id)) || refs.nos.has(String(l.no || ''))
  const out: any = { dash: {}, ad: {} }
  for (const kind of ['safe', 'bank']) {
    const items = E.treasuryStmtList(kind).filter((x) => !E.chqIsSysBank(x)).filter((x) => kind !== 'bank' || E.bankDashOn(x.code))
    let failed = false, unlinked = 0
    const rows = await Promise.all(items.map(async (it) => {
      let bal = E.treasuryStmtNet(it.code, kind), ok = true, lk = true
      try {
        const gl = await stmtLoadGL(it.accountId, it.accountCode)
        if (gl.available) {
          const by = new Map()
          gl.periodLines.forEach((l) => { if (linked(l)) return; by.set(l.entry_id, (by.get(l.entry_id) || 0) + l.net) })
          by.forEach((v) => { if (Math.abs(v) >= 5e-3) bal += v })
          bal += gl.opening
        } else { lk = false; unlinked++ }
      } catch (e) { ok = false; failed = true }
      return { code: it.code, name: it.name, bal, ok, lk }
    }))
    out.ad[kind] = rows
    out.dash[kind] = failed ? { err: true } : { total: rows.reduce((a, r) => a + r.bal, 0), count: items.length, unlinked }
  }
  return out
}

// ———— مؤشرات الحسابات العامة للفترة (fetchGLTotals بدون الـ rpc) ————
function descendants(accounts, rootId) {
  if (!rootId) return null
  const ids = new Set([String(rootId)]); let changed = true
  while (changed) { changed = false; accounts.forEach((a) => { if (a.parent_id != null && ids.has(String(a.parent_id)) && !ids.has(String(a.id))) { ids.add(String(a.id)); changed = true } }) }
  return ids
}
const glCache = new Map()
export async function fetchGLTotals(co, from, to) {
  const key = co + '|' + from + '|' + to
  if (glCache.has(key)) return glCache.get(key)
  const [ar, ir] = await Promise.all([sb().from('gl_accounts').select('id,parent_id,account_name,account_type,is_active'), sb().from('gl_indicators').select('ind_key,account_id').in('ind_key', ['revenue_root', 'expense_root', 'cogs_root'])])
  if (ar.error) throw ar.error
  if (ir.error) throw ir.error
  const accounts = ar.data || [], ind = {}
  ;(ir.data || []).forEach((x) => { ind[x.ind_key] = x.account_id })
  let revIds = new Set(), expIds = new Set()
  accounts.forEach((a) => { const id = String(a.id); if (a.account_type === 'revenue') revIds.add(id); else if (a.account_type === 'expense') expIds.add(id) })
  if (!revIds.size) revIds = null
  if (!expIds.size) expIds = null
  const cogsIds = descendants(accounts, ind.cogs_root)
  const rel = []
  ;[revIds, expIds, cogsIds].forEach((s) => { if (s) s.forEach((x) => { if (rel.indexOf(x) < 0) rel.push(x) }) })
  let tr = 0, te = 0, tc = 0
  const sumLine = (l) => { const aid = String(l.account_id), dr = Number(l.debit) || 0, cr = Number(l.credit) || 0; if (revIds && revIds.has(aid)) tr += cr - dr; if (cogsIds && cogsIds.has(aid)) tc += dr - cr; else if (expIds && expIds.has(aid)) te += dr - cr }
  const groups = []
  for (let g = 0; g < rel.length; g += 60) groups.push(rel.slice(g, g + 60))
  await Promise.all(groups.map(async (grp) => {
    let o = 0
    for (; ;) {
      const r = await sb().from('gl_entry_lines').select('account_id,debit,credit,gl_entries!inner(entry_date,status)').eq('gl_entries.status', 'posted').gte('gl_entries.entry_date', from).lte('gl_entries.entry_date', to).in('account_id', grp).order('entry_id').order('line_no').range(o, o + 999)
      if (r.error) throw r.error
      const b = r.data || []; b.forEach(sumLine)
      if (b.length < 1000) break
      o += 1000
    }
  }))
  const d = { revenue: tr, expenses: te, cogs: tc, hasCogs: !!cogsIds, hasRevenue: !!revIds, hasExpenses: !!expIds, from, to }
  glCache.set(key, d)
  return d
}
export function clearGLCache() { glCache.clear() }

/** تحميل كل حاجة اللوحة محتاجاها — بيرجع نفس شكل state في القديم + الكاشات الجانبية */
export async function loadDash() {
  const st: any = { customers: [], suppliers: [], diameters: [], diameterGroups: {}, itemGroups: [], warehouses: [], banks: [], safes: [], factories: [], users: [], settings: { ...SETTINGS_DEFAULT }, shipments: [], policies: [], saleOrders: [], orderTerms: {}, quotes: [], treasuryEntries: [], treasuryTransfers: [], partyOpening: { customers: {}, suppliers: {} } }
  await loadMasters(st)
  const [plans, inv, OBC, cust] = await Promise.all([
    soft(loadPlans(), new Map()),
    soft(loadPurchaseInvoices(), []),
    soft(loadOB(), { masters: [], lines: [], loaded: false }),
    soft(loadCustody(), { accounts: [], entries: [], loaded: false }),
    soft(loadUsers(st), null),
    loadDocs(st),
    soft(loadTreasury(st), null),
    soft(loadQuotes(st), null),
    soft(loadOpening(st), null),
    soft(loadTerms(st), null),
  ])
  const D: any = { state: st, plans, igPurchaseDocs: { invoices: inv }, OBC, custodyCache: cust, trBal: null }
  E.setEngine(D); E.resetCaches()
  if (cust.loaded) injectCustody(cust)
  D.trBal = await soft(computeTreasury(), null)
  E.setEngine(D)
  return D
}
