// @ts-nocheck
// حسابات لوحة التحكم — منقولة دالة بدالة من البرنامج القديم (نفس الأسماء ونفس الترتيب في الحساب)
// كل الدوال بتشتغل على حالة واحدة بنفس شكل state في القديم (بتتملى من load.ts قراءة بس)
import { r2 as _r2 } from '../../../lib/format'
import { S } from '../../../lib/legacy/store'
import { can as _can, scopeKeys as _scopeKeys } from '../../../lib/legacy/perm'

export let state: any = {}
export let custodyCache: any = { accounts: [], entries: [], loaded: false }
export let OBC: any = { masters: [], lines: [], loaded: false }
export let igPurchaseDocs: any = { invoices: [] }
export let SUP_IMPORTED_PLAN_MAP: Map<string, any> = new Map()
/** أرصدة البنوك/الخزن المحسوبة مسبقًا (لأن الأستاذ العام بيتقرأ async) */
export let trBal: any = null

export function setEngine(x: any) {
  state = x.state; custodyCache = x.custodyCache; OBC = x.OBC; igPurchaseDocs = x.igPurchaseDocs
  SUP_IMPORTED_PLAN_MAP = x.plans; trBal = x.trBal || null; _sibCache = null
}

export const r2 = (n) => _r2(n)
export const igR2 = r2
export const SI_SMALL_BALANCE = 500
export function escapeHtml(s) { return String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]) }
export const escapeAttr = escapeHtml

// ———————— المستخدم والصلاحيات ————————
export function curU() {
  const u = S.user
  return u ? { id: u.id, no: u.no, name: u.name, role: u.role, active: u.active, perms: u.perms || {} } : null
}
export function isAdmin(u?) { u = u || curU(); return !!u && u.active !== false && u.role === 'admin' }
export const can = (scr, act?) => _can(scr, act)
export const scopeKeys = (k) => _scopeKeys(k)
export function canView(page) {
  if (String(page).indexOf('wip') === 0) return can('conProjects', 'view')
  if (page === 'purchaseCompare' || page === 'supplierPurchasePosition') page = 'purchaseReport'
  if (page === 'salesCompare') page = 'salesReport'
  if (page === 'apps') return true
  if (page === 'custodyDashboard') return can('custodyLedger', 'view')
  if (page === 'saleOrderList') return can('saleOrder', 'view')
  return can(page, 'view')
}
export function supScope() { return scopeKeys('suppliers') }
export function custOk(n) { const sc = scopeKeys('customers'); return !sc || sc.has(String(n ?? '')) }
export function supOk(n) { const sc = supScope(); return !sc || sc.has(String(n || '')) }
export function custDocOk(n) { const sc = scopeKeys('customers'); return !sc || !n || sc.has(String(n)) }
export function supDocOk(name) { const sc = supScope(); return !sc || !name || sc.has(String(name)) }
export function srFind(code) { return (state.salesReps || S.reps || []).find((r) => String(r.code) === String(code)) || null }
// وحدات القياس (iu*) — من إعدادات الشركة المحمّلة مع اللوحة
const _units = () => (state.settings && Array.isArray(state.settings.units) ? state.settings.units : [])
export function iuOf(item) { const st = state.settings && state.settings.itemUnits; const a = st && typeof st === 'object' ? st[item] : null; return Array.isArray(a) ? a : [] }
export function iuUnitName(no) { const u = _units().find((x) => String(x.no) === String(no)); return u ? u.name : '' }
function iuBase(item) { return iuOf(item).find((x) => x.base) || null }
export function iuDefaultEntry(item) { const a = iuOf(item); return a.find((x) => x.used) || a.find((x) => x.base) || a[0] || null }
export function iuDefaultUnitName(item) { const e = iuDefaultEntry(item); return e ? iuUnitName(e.unitNo) : '' }
export function iuBaseUnitName(item) { const b = iuBase(item); return b ? iuUnitName(b.unitNo) : '' }
function iuEntry(item, unitNo) { const a = iuOf(item); return unitNo !== undefined && unitNo !== null && unitNo !== '' ? a.find((x) => String(x.unitNo) === String(unitNo)) || null : iuDefaultEntry(item) }
function iuFactorToBase(item, unitNo) { const b = iuBase(item), e = iuEntry(item, unitNo); if (!b || !e) return 1; const bf = Number(b.factor), ef = Number(e.factor); return Number.isFinite(bf) && Number.isFinite(ef) && bf > 0 && ef > 0 ? ef / bf : 1 }
export function iuConvertQty(item, qty, from, to) { const v = Number(qty); if (!Number.isFinite(v)) return 0; const f = iuFactorToBase(item, from), t = iuFactorToBase(item, to); return t > 0 ? v * f / t : v }
export function igMap() { if (!state.diameterGroups || typeof state.diameterGroups !== 'object' || Array.isArray(state.diameterGroups)) state.diameterGroups = {}; return state.diameterGroups }
export function whOk(id) {
  const sc = scopeKeys('warehouses'); if (!sc) return true
  const ws = state.warehouses || []
  let w = ws.find((x) => String(x.id) === String(id)), g = 0
  while (w && g++ < 20) { if (sc.has(String(w.id))) return true; w = w.parentId ? ws.find((x) => String(x.id) === String(w.parentId)) : null }
  return false
}
export function _docItemNames(r) {
  const out = [], known = state.diameters || []
  if (r.diameter) out.push(r.diameter);
  [r.items, r.lines].forEach((a) => { if (Array.isArray(a)) a.forEach((x) => { if (x && typeof x === 'object') { const n = x.diameter || x.item; if (n && known.includes(n)) out.push(n) } }) })
  return out
}
export function xDocOk(r) {
  if (!r || typeof r !== 'object') return true
  const u = curU()
  if (!u || u.role === 'admin' || !u.perms || !u.perms.scopes) return true
  const sr = scopeKeys('salesReps'), sd = scopeKeys('salesDepts'), sw = scopeKeys('warehouses'), si = scopeKeys('items')
  if (!sr && !sd && !sw && !si) return true
  if (sr && r.repCode && !sr.has(String(r.repCode))) return false
  if (sd) { let dc = r.deptCode; if (!dc && r.repCode) { const rp = srFind(r.repCode); dc = rp && rp.deptCode } if (dc && !sd.has(String(dc))) return false }
  if (sw && r.warehouseId && !whOk(r.warehouseId)) return false
  if (si) { const ns = _docItemNames(r); if (ns.length && !ns.some((n) => si.has(String(n)))) return false }
  return true
}
export function scopeDocOk(r) { return custDocOk(r && r.customer) && supDocOk(r && r.supplier) && xDocOk(r) }
export function docCustOk(r) { return custDocOk(r && r.customer) && xDocOk(r) }
export function itemDocOk(n) { const sc = scopeKeys('items'); return !sc || !n || sc.has(String(n)) }
export function safeOk(code) {
  const sc = scopeKeys('safes'); if (!sc) return true
  const b = (state.safes || []).find((x) => String(x.code) === String(code))
  if (!b || txIsChqSafe(b)) return true
  return sc.has(String(code))
}
export function bankOk(code) {
  const sc = scopeKeys('banks'); if (!sc) return true
  const b = (state.banks || []).find((x) => String(x.code) === String(code))
  if (!b || chqIsSysBank(b)) return true
  return sc.has(String(code))
}
export function entryScopeOk(e) {
  if (!e) return true
  const c = e.treasury
  if (e.direction === 'out' && e.supplier && !supDocOk(e.supplier)) return false
  if (c != null && c !== '' && e.method !== 'adjustment') {
    if (e.method === 'cash') { if (!safeOk(c)) return false } else if (!bankOk(c)) return false
  }
  return !(e.direction === 'in' && e.customer && !custDocOk(e.customer))
}
export const DASH_GL_IDS = ['glcogs', 'glexp', 'glrev', 'glnet']
export function dashOn(p, id) {
  if (p && p.dash && typeof p.dash === 'object' && Object.prototype.hasOwnProperty.call(p.dash, id)) return p.dash[id] === true
  if (DASH_GL_IDS.indexOf(id) >= 0) return true
  if (id === 'overdue' || id === 'cheques') return dashOn(p, 'money')
  const h = p && p.hide && p.hide.supply
  return id === 'buy' ? !(h && h.buy) : !(h && h.sell)
}
export function dashAllowed(id) { const u = curU(); if (!u || u.active === false) return false; if (u.role === 'admin') return true; return dashOn(u.perms, id) }
export function dxScope() {
  const u = curU()
  if (!u) return { mode: 'all' }
  if (u.role === 'admin' || u.role === 'manager') return { mode: 'all' }
  if (u.role === 'sales') return { mode: 'mine', no: String(u.no), name: u.name }
  if (u.role === 'accountant') return { mode: 'finance' }
  if (u.role === 'warehouse') return { mode: 'ops' }
  return { mode: 'all' }
}
export function showSell(scr) { const u = curU(); if (!u) return false; if (u.role === 'admin') return true; return !(u.perms && u.perms.hide && u.perms.hide[scr] && u.perms.hide[scr].sell) }
export function showBuy(scr) { const u = curU(); if (!u) return false; if (u.role === 'admin') return true; return !(u.perms && u.perms.hide && u.perms.hide[scr] && u.perms.hide[scr].buy) }

// ———————— حساب سطر البوليصة ————————
export function findParty(list, name) { return (list || []).find((x) => (typeof x === 'string' ? x : x.name) === name) }
export function settingsVatPct() { const v = (state.settings || {}).tax; if (v == null || v === '') return 14; const n = +v; return isFinite(n) && n >= 0 ? n : 14 }
export function customerHasDiscount1Pct(customerName) { const p = findParty(state.customers, customerName); return !!(p && typeof p === 'object' && p.applyDiscount1Pct) }
export function calcItem(it, opts) {
  let applyVat, vatPct, applyProfitTax, profitTaxPct
  if (typeof opts === 'object' && opts !== null) {
    applyVat = opts.applyVat !== false
    vatPct = opts.vatPct === '' || opts.vatPct == null ? state.settings && state.settings.tax != null && state.settings.tax !== '' ? +state.settings.tax : 14 : +opts.vatPct
    applyProfitTax = !!opts.applyProfitTax
    profitTaxPct = opts.profitTaxPct === '' || opts.profitTaxPct == null ? +state.settings.profitTax || 1 : +opts.profitTaxPct
  } else { applyVat = true; vatPct = settingsVatPct(); applyProfitTax = !!opts; profitTaxPct = 1 }
  const w = +it.actualWeight || 0, sp = +it.sellPrice || 0, bp = +it.buyPrice || 0
  const grossBefore = r2(w * sp)
  const legacyTradeDiscount = Math.min(Math.max(+it.tradeDisc || 0, 0), grossBefore)
  const base = applyVat ? r2((grossBefore - legacyTradeDiscount) / (1 + vatPct / 100)) : r2(grossBefore - legacyTradeDiscount)
  const tradeDiscount = Math.min(Math.max(Number(opts && opts.lineDiscount) || 0, 0), base)
  const subtotal = r2(base - tradeDiscount)
  const tax = applyVat ? tradeDiscount > 0 ? r2(subtotal * vatPct / 100) : r2(grossBefore - legacyTradeDiscount - base) : 0
  const discount = applyProfitTax ? r2(subtotal * profitTaxPct / 100) : 0
  return { subtotal, tax, discount, total: r2(subtotal + tax - discount), buyTotal: r2(w * bp), tradeDiscount: r2(legacyTradeDiscount + tradeDiscount), grossBefore }
}
export function policyDiscountCalc(d) {
  const items = d && d.items || [], applyVat = d.applyVat !== false
  const vat = Math.max(0, Number(d.vatPct == null ? settingsVatPct() : d.vatPct) || 0), vk = applyVat ? 1 + vat / 100 : 1
  const lines = items.map((it2) => ({ gross: r2(Math.max(0, +it2.actualWeight || 0) * Math.max(0, +it2.sellPrice || 0) / vk), disc: 0 }))
  items.forEach((it2, i) => {
    const l = lines[i], v = parseFloat(String(it2.discVal == null ? '' : it2.discVal).replace(',', '.')) || 0, t = it2.discType === 'amt' ? 'amt' : 'pct'
    const x = t === 'pct' ? r2(l.gross * v / 100) : r2(v)
    l.disc = Math.min(Math.max(x, 0), l.gross)
  })
  const base = lines.map((l) => Math.max(0, l.gross - l.disc)), R = r2(base.reduce((a, b) => a + b, 0))
  const iv = parseFloat(String(d.invDiscVal == null ? '' : d.invDiscVal).replace(',', '.')) || 0, it = d.invDiscType === 'amt' ? 'amt' : 'pct'
  if (iv > 0 && R > 0) {
    let total = it === 'pct' ? r2(R * iv / 100) : r2(iv)
    total = Math.min(Math.max(total, 0), R)
    let given = 0, last = -1
    base.forEach((b, i) => { if (b > 0) { const x = r2(total * b / R); lines[i].disc += x; given += x; last = i } })
    if (last >= 0) lines[last].disc = Math.min(lines[last].gross, Math.max(0, r2(lines[last].disc + total - given)))
  }
  return { lines }
}
function supplyCalc(s, it) {
  const ix = (s.items || []).indexOf(it), dc = policyDiscountCalc(s)
  const c = calcItem(it, { applyVat: s.applyVat !== false, vatPct: s.vatPct == null || s.vatPct === '' ? settingsVatPct() : +s.vatPct, applyProfitTax: customerHasDiscount1Pct(s.customer), profitTaxPct: 1, lineDiscount: dc.lines[ix]?.disc || 0 })
  return { ...c, customerDiscount: c.discount, discount: r2(c.discount), tradeDiscount: dc.lines[ix]?.disc || 0 }
}
export function supplyAmounts(s, it) {
  const a = supplyCalc(s, it)
  if (s && s.isReturn && a && typeof a === 'object') {
    ['subtotal', 'tax', 'discount', 'total', 'buyTotal', 'customerDiscount', 'tradeDiscount', 'sub', 'tot'].forEach((k) => { if (typeof a[k] === 'number') a[k] = -a[k] })
  }
  return a
}
export function shipBuyVatRate(sh) {
  if (!sh || sh.applyVat === false) return 0
  let v = sh.vatPct
  if (v == null || v === '') v = (state.settings || {}).tax
  v = v == null || v === '' ? 14 : +v
  return isFinite(v) && v > 0 ? v : 0
}
export function igBuyItemNet(sh, gross) { const vr = shipBuyVatRate(sh); return vr ? Math.round((gross / (1 + vr / 100) + Number.EPSILON) * 100) / 100 : gross }
export function igBuyWithholding(sh, netSum) {
  const sup = findParty(state.suppliers || [], sh.supplier)
  if (!sup || !sup.applyProfitTax) return 0
  const pct = Math.max(0, sup.profitTaxPct == null || sup.profitTaxPct === '' ? +state.settings.profitTax || 1 : +sup.profitTaxPct || 0)
  return Math.round(netSum * pct) / 100
}
const R = (v) => igR2(v)
export function igBuyShip(sh, items) {
  let gross = 0, net = 0
  ;(items || sh.items || []).forEach((it) => { const g = R((+it.actualWeight || 0) * (+it.buyPrice || 0)); gross += g; net += igBuyItemNet(sh, g) })
  gross = R(gross); net = R(net)
  const wh = R(igBuyWithholding(sh, net))
  return { gross, net, tax: R(gross - net), wh, total: R(gross - wh) }
}
function _ipcalc(d) {
  let sub = 0, disc = 0, tax = 0, netEx = 0
  ;(d.items || []).forEach((x) => {
    const q = Math.max(0, Number(x.qty) || 0), p = Math.max(0, Number(x.unitPrice) || 0), g = R(q * p), di = R(g * Math.min(100, Math.max(0, Number(x.discountPct) || 0)) / 100), base = R(g - di), rate = Math.max(0, Number(x.taxPct) || 0), nx = rate > 0 ? R(base / (1 + rate / 100)) : base, tx = R(base - nx)
    sub += g; disc += di; tax += tx; netEx += nx
  })
  const charges = (Number(d.freight) || 0) + (Number(d.otherCharges) || 0)
  const withholding = Number(d.withholding) || 0
  const paid = Array.isArray(d.purchasePayments) ? d.purchasePayments.reduce((a, x) => a + Math.max(0, Number(x.amount) || 0), 0) : Number(d.paid) || 0
  sub = R(sub); disc = R(disc); tax = R(tax); netEx = R(netEx)
  const net = R(sub - disc + R(charges) - R(withholding))
  return { subtotal: sub, discount: disc, tax, netExVat: netEx, charges: R(charges), withholding: R(withholding), net, paid: R(paid), remaining: R(net - R(paid)) }
}
export function igPcalc(d) {
  const c = _ipcalc(d)
  if (d && d._pm) {
    const by = new Map()
    ;(d.items || []).forEach((it) => { const k = String(it.policyNo || ''); if (!by.has(k)) by.set(k, []); by.get(k).push(it) })
    let net = 0, tax = 0, wh = 0
    by.forEach((its) => { const b = igBuyShip(d, its); net += b.net; tax += b.tax; wh += b.wh })
    c.subtotal = R(net); c.discount = 0; c.tax = R(tax); c.charges = 0; c.withholding = R(wh); c.net = R(net + tax - wh); c.remaining = R(c.net - c.paid)
  }
  return c
}

// ———————— الخزينة والشيكات ————————
export function txSerial(e) { const c = +(e && e.createdAt); if (c > 0) return c; const m = /^tx_(\d{10,})/.exec(String(e && e.id || '')); return m ? +m[1] : 0 }
export function txEntryCmp(a, b) { const x = txSerial(a), y = txSerial(b); if (x && y && x !== y) return x - y; return (+a.no || 0) - (+b.no || 0) }
export function supOrderNumberKey(value) { return String(value == null ? '' : value).replace(/[\u200e\u200f\u202a-\u202e]/g, '').trim().replace(/\s+/g, ' ').toLocaleLowerCase() }
export const soKey = (v) => String(v ?? '').replace(/[\u200e\u200f\u202a-\u202e]/g, '').trim().replace(/\s+/g, ' ').toLowerCase()
export function txOrderKey(v) { return supOrderNumberKey(v) }
export function txAllocMatches(a, so, orderNo) {
  const k = txOrderKey(orderNo)
  if (so && a.orderId != null && String(a.orderId) === String(so.id)) return true
  if (a.orderId != null && txOrderKey(a.orderId) === k) return true
  return a.orderNo != null && txOrderKey(a.orderNo) === k
}
export function dxIsCollectionEntry(e) {
  if (!e || e.direction !== 'in' || e.status === 'returned' || e.status === 'guarantee' || e.entryKind === 'gl') return false
  if (e.method === 'bank' && e.status !== 'collected') return false
  return true
}
export function chequeRegisterAll() {
  return (state.treasuryEntries || []).filter((e) => e.direction === 'in' && e.method === 'bank' && ['receivable', 'pending', 'deposited'].includes(e.status) && entryScopeOk(e)).slice().sort((a, b) => String(a.dueDate || '9999-12-31').localeCompare(String(b.dueDate || '9999-12-31')) || String(b.date || '').localeCompare(String(a.date || '')) || txEntryCmp(b, a))
}
export function chequeDays(e) {
  if (!e.dueDate) return null
  const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const d = new Date(String(e.dueDate) + 'T00:00:00')
  if (Number.isNaN(d.getTime())) return null
  return Math.round((d.getTime() - today.getTime()) / 864e5)
}
export function chequeStatusLabel(e) { return e.status === 'receivable' ? 'أوراق قبض' : 'شيكات تحت التحصيل' }
export const CHQ_SYS_BANKS = { nr: { code: 'NR-BANK', name: 'بنك أوراق قبض' }, np: { code: 'NP-BANK', name: 'بنك أوراق دفع' } }
export function chqIsSysBank(b) { return !!b && (b.code === CHQ_SYS_BANKS.nr.code || b.code === CHQ_SYS_BANKS.np.code) }
export function txIsChqSafe(t) { return !!t && /^chk\b|chk|شيك/i.test(String(t.code || '') + ' ' + String(t.name || '')) }
export function chqCfg() {
  const s = state.settings || {}, f = (k, d) => s[k] === void 0 ? d : !!s[k]
  return { nrAcc: s.chqNrAccId || '', npAcc: s.chqNpAccId || '', cycleIn: f('chqCycleIn', true), cycleOut: f('chqCycleOut', true), stmtNR: f('chqStmtNR', false), stmtUC: f('chqStmtUC', false), stmtNP: f('chqStmtNP', false) }
}
export function chqStmtCounts(e, customer) {
  if (e.method !== 'bank') return true
  const st = e.status, c = chqCfg()
  if (st === 'returned') return customer ? !!e.wasCollected : true
  if (st === 'collected' || st === 'endorsed' || st === 'endorsed_out') return true
  if (customer) return st === 'receivable' && c.stmtNR || st === 'pending' && c.stmtUC
  if (!e.chq2) return true
  return st === 'receivable' || st === 'pending' ? c.stmtNP : true
}

// ———————— شروط وخطط السداد ————————
export function orderTermsFor(no) { const k = soKey(no); return k && state.orderTerms && state.orderTerms[k] || null }
export function supImportedPaymentPlan(orderNo) { return SUP_IMPORTED_PLAN_MAP.get(supOrderNumberKey(orderNo)) || null }
export function supPaymentDateAdd(dateText, days) {
  if (!dateText) return ''
  const m = String(dateText).match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m) return ''
  const d = new Date(+m[1], +m[2] - 1, +m[3])
  if (Number.isNaN(d.getTime())) return ''
  d.setDate(d.getDate() + (+days || 0))
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export function payDaysBetween(base, due) {
  const a = String(base || '').match(/^(\d{4})-(\d{2})-(\d{2})/), b = String(due || '').match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!a || !b) return ''
  return Math.round((Date.UTC(+b[1], +b[2] - 1, +b[3]) - Date.UTC(+a[1], +a[2] - 1, +a[3])) / 864e5)
}
export function orderDocs(no, excludeId?) {
  const key = soKey(no)
  if (!key) return []
  const imp = SUP_IMPORTED_PLAN_MAP.get(key) || null
  const so = (state.saleOrders || []).find((x) => soKey(x.orderNo) === key) || null
  return [...state.shipments || [], ...state.policies || []].filter((x) => x.id !== excludeId && (soKey(x.saleOrderNo) === key || so && x.saleOrderId === so.id || imp && imp.policyNo && String(x.policyNo || '').trim() === String(imp.policyNo).trim()))
}
export function orderLastDate(no, extraDates?) { const ds = orderDocs(no).map((x) => x.date || '').concat(extraDates || []).filter(Boolean).sort(); return ds.length ? ds[ds.length - 1] : '' }
export function supOrderTermsBaseTotal(orderNo, docs, imported) {
  const valid = (v) => v !== null && v !== void 0 && v !== '' && Number.isFinite(Number(v)) && Number(v) > 0
  if (imported && valid(imported.invoiceTotal)) return r2(Number(imported.invoiceTotal))
  const so = (state.saleOrders || []).find((o) => soKey(o.orderNo) === soKey(orderNo))
  const soTotal = so && (so.grandTotal ?? so.total ?? so.invoiceTotal ?? (so.data && (so.data.grandTotal ?? so.data.total ?? so.data.invoiceTotal)))
  if (valid(soTotal)) return r2(Number(soTotal))
  return r2((docs || []).reduce((a, x) => a + (+(x.totals && x.totals.grandTotal || x.total || 0) || (x.items || []).reduce((z, it) => z + (+it.total || 0), 0)), 0))
}
export function orderScheduleRows(terms, docs, totalOverride) {
  const rows = []
  const cp = terms.cashPct === '' || terms.cashPct == null ? NaN : +terms.cashPct
  if (!Number.isFinite(cp) || cp < 0 || cp > 100) return rows
  const n = Math.max(0, parseInt(terms.installments, 10) || 0), days = Math.max(0, +terms.periodDays || 0)
  const docsTotal = r2(docs.reduce((a, x) => a + (+x.total || 0), 0))
  const total = Number.isFinite(+totalOverride) && +totalOverride > 0 ? r2(+totalOverride) : docsTotal
  const base = docs.map((x) => x.date || '').filter(Boolean).sort().pop() || ''
  const cash = r2(total * cp / 100), rest = r2(total - cash), lbl = 'كل بوالص الأمر'
  if (cash > 0 || n <= 0 || cp >= 100) rows.push({ label: 'نقدي', policy: lbl, amount: cash > 0 ? cash : total, due: base, no: 0 })
  if (n > 0 && cp < 100) {
    let left = rest
    for (let i = 1; i <= n; i++) { const amt = i === n ? r2(left) : r2(rest / n); left = r2(left - amt); rows.push({ label: 'قسط ' + i, policy: lbl, amount: amt, due: supPaymentDateAdd(base, days * i), no: i }) }
  }
  return rows
}
export function supManualPlanForOrder(orderNo) {
  const ot = orderTermsFor(orderNo)
  if (!ot) return null
  const docs = orderDocs(orderNo).map((x) => ({ policyNo: x.policyNo, date: x.date, customer: x.customer, total: x.totals && +x.totals.grandTotal || (x.items || []).reduce((a, it) => a + (+it.total || 0), 0) }))
  if (!docs.length) return null
  const imp = supImportedPaymentPlan(orderNo)
  if (!Array.isArray(ot.paymentSchedule) && imp && (ot.cashPct == null || ot.paymentScheduleOverrideOnly)) return null
  const total = supOrderTermsBaseTotal(orderNo, docs, imp)
  let cashValue = 0, cashDueDate = '', schedule = []
  if (Array.isArray(ot.paymentSchedule)) {
    const rows = ot.paymentSchedule
    const cashRows = rows.filter((x) => (+x.no || 0) === 0 || x.id === 'cash')
    cashValue = r2(cashRows.reduce((a, x) => a + (+x.amount || 0), 0))
    cashDueDate = String(cashRows.find((x) => x.due || x.date)?.due || cashRows.find((x) => x.due || x.date)?.date || '')
    schedule = rows.filter((x) => (+x.no || 0) > 0).map((x) => ({ amount: +x.amount || 0, date: String(x.due || x.date || ''), no: +x.no || 0, label: x.label || '' }))
  } else {
    const rows = orderScheduleRows(ot, docs, total), cashRows = rows.filter((r) => r.no === 0)
    cashValue = r2(cashRows.reduce((a, r) => a + r.amount, 0))
    cashDueDate = String(cashRows[0]?.due || '')
    const dues = new Map()
    rows.filter((r) => r.no > 0).forEach((r) => { const k = r.due || '~'; if (!dues.has(k)) dues.set(k, { amount: 0, date: r.due }); dues.get(k).amount = r2(dues.get(k).amount + r.amount) })
    schedule = [...dues.values()].sort((a, b) => !a.date ? 1 : !b.date ? -1 : a.date.localeCompare(b.date))
  }
  const cp = total > 0 ? r2(cashValue / total * 100) : ot.cashPct == null ? null : +ot.cashPct || 0
  const creditValue = r2(schedule.reduce((a, x) => a + (+x.amount || 0), 0))
  return { total, cashPct: cp, cashValue, cashDueDate, creditValue, schedule, source: 'order', customer: imp && imp.customer || docs[0].customer || '' }
}
export function supPaymentPlanForOrder(orderNo) {
  const man = supManualPlanForOrder(orderNo)
  if (man) return man
  const p = supImportedPaymentPlan(orderNo)
  if (!p) return null
  const schedule = (p.schedule || []).map((d) => ({ amount: Number(d.amount) || 0, date: String(d.dueDate || d.date || '') }))
  return { total: p.invoiceTotal == null ? null : Number(p.invoiceTotal), cashPct: p.cashPct == null ? null : Number(p.cashPct), cashValue: p.cashValue == null ? null : Number(p.cashValue), cashDueDate: p.cashDueDate || '', creditValue: p.creditValue == null ? null : Number(p.creditValue), schedule, source: p.source || 'excel', customer: p.customer || '', policyNo: p.policyNo || '' }
}
export function supGroupedPaymentInfo(items, orderNo) {
  const imported = supPaymentPlanForOrder(orderNo)
  if (imported) return imported
  const policies = new Map()
  ;(items || []).forEach(({ s, it }) => {
    if (!s) return
    const id = String(s.id || s.policyNo || 'row-' + policies.size)
    if (!policies.has(id)) policies.set(id, { s, total: 0 })
    policies.get(id).total += +supplyAmounts(s, it).total || 0
  })
  let total = 0, cashValue = 0, creditValue = 0, known = 0, termsKnown = true
  const otT = (() => { try { const o = orderNo ? orderTermsFor(orderNo) : null; return o && o.cashPct !== '' && o.cashPct != null && Number.isFinite(+o.cashPct) ? o : null } catch (e) { return null } })()
  const dueByDate = new Map()
  for (const { s, total: policyTotalRaw } of policies.values()) {
    const policyTotal = r2(policyTotalRaw)
    total += policyTotal
    const t = otT || s.terms || {}
    const cpRaw = t.cashPct, cp = cpRaw === '' || cpRaw == null ? NaN : +cpRaw
    if (!Number.isFinite(cp) || cp < 0 || cp > 100) { termsKnown = false; continue }
    known++
    const n = Math.max(0, parseInt(t.installments, 10) || 0)
    const days = Math.max(0, parseInt(t.periodDays, 10) || 0)
    const cash = r2(policyTotal * cp / 100), rest = r2(policyTotal - cash)
    cashValue += cash; creditValue += rest
    if (rest > 0 && n > 0) {
      const normal = r2(rest / n)
      for (let i = 0; i < n; i++) {
        const amount = i === n - 1 ? r2(rest - normal * (n - 1)) : normal
        const due = supPaymentDateAdd(s.date, days * (i + 1))
        const key = due || '~'
        if (!dueByDate.has(key)) dueByDate.set(key, { date: due, amount: 0 })
        dueByDate.get(key).amount = r2(dueByDate.get(key).amount + amount)
      }
    }
  }
  total = r2(total); cashValue = r2(cashValue); creditValue = r2(creditValue)
  const schedule = [...dueByDate.values()].sort((a, b) => { if (!a.date && !b.date) return 0; if (!a.date) return 1; if (!b.date) return -1; return a.date.localeCompare(b.date) })
  const cashPct = termsKnown && known && total > 0 ? r2(cashValue / total * 100) : null
  return { total, cashPct, cashValue: termsKnown && known ? cashValue : null, creditValue: termsKnown && known ? creditValue : null, schedule }
}
export function txInvoiceRowsForCustomer(customer, excludeEntryId?) {
  if (!customer) return []
  const cust = String(customer).trim()
  const orders = new Map()
  ;(state.saleOrders || []).filter((so) => String(so.customer || '').trim() === cust).forEach((so) => { orders.set(txOrderKey(so.orderNo), { so, orderNo: so.orderNo }) })
  SUP_IMPORTED_PLAN_MAP.forEach((p, k) => {
    if (String(p.customer || '').trim() !== cust || orders.has(k)) return
    const so = (state.saleOrders || []).find((x) => txOrderKey(x.orderNo) === k) || null
    orders.set(k, { so, orderNo: p.orderNo })
  })
  const allDocs = [...state.shipments || [], ...state.policies || []]
  const paidFor = (so, orderNo, inst) => (state.treasuryEntries || []).filter((e) => e.id !== excludeEntryId && e.direction === 'in' && String(e.customer || '').trim() === cust && (e.method !== 'bank' || e.status === 'collected' || e.status === 'endorsed') && e.status !== 'returned').reduce((s, e) => s + (e.allocations || []).filter((a) => +a.installment === inst && txAllocMatches(a, so, orderNo)).reduce((x, a) => x + (+a.amount || 0), 0), 0)
  const out = []
  orders.forEach(({ so, orderNo }, k) => {
    const plan = supPaymentPlanForOrder(orderNo)
    const linked = so ? allDocs.filter((x) => x.saleOrderId === so.id) : []
    const docDate = so?.date || (allDocs.find((x) => txOrderKey(x.saleOrderNo) === k) || {}).date || ''
    const orderId = so ? so.id : String(orderNo)
    let parts = [], total = 0
    if (plan) {
      const cash = +plan.cashValue || 0, sched = plan.schedule || []
      total = plan.total != null ? +plan.total : cash + sched.reduce((s, d) => s + d.amount, 0)
      if (cash > 0 || !sched.length) parts.push({ no: 0, amount: cash || total, due: plan.cashDueDate || docDate })
      sched.forEach((d, i) => parts.push({ no: i + 1, amount: d.amount, due: d.date || docDate }))
      try {
        const supTot = (state.shipments || []).filter((x) => so && String(x.saleOrderId) === String(so.id) || txOrderKey(x.saleOrderNo) === k).reduce((sum, x) => sum + (x.items || []).reduce((a, it) => a + (+supplyAmounts(x, it).total || 0), 0), 0)
        if (parts.length && supTot > 4e-3 && total > supTot + 1) {
          const kk = supTot / total
          let acc = 0
          parts.forEach((pt, i) => { pt.amount = i === parts.length - 1 ? r2(supTot - acc) : r2(pt.amount * kk); acc += pt.amount })
          total = supTot
        }
      } catch (e) { }
    } else if (so) {
      total = linked.reduce((sum, x) => sum + (x.items || []).reduce((a, it) => a + (+it.total || 0), 0), 0)
      const n = Math.max(1, parseInt(so.terms?.installments) || 1), days = +so.terms?.periodDays || 30
      parts = Array.from({ length: n }, (_, i) => {
        const due = new Date((so.date || new Date().toISOString().slice(0, 10)) + 'T00:00:00')
        due.setDate(due.getDate() + days * (i + 1))
        return { no: i + 1, amount: total / n, due: due.getFullYear() + '-' + String(due.getMonth() + 1).padStart(2, '0') + '-' + String(due.getDate()).padStart(2, '0') }
      })
    }
    parts.forEach((pt) => {
      const paid = paidFor(so, orderNo, pt.no), rem = pt.amount - paid
      out.push({ orderId, orderNo, date: docDate, total, installment: pt.no, label: pt.no === 0 ? 'قسط نقدي' : 'قسط ' + pt.no, due: pt.due || '', amount: pt.amount, paid, remaining: rem < 0.01 ? 0 : rem })
    })
  })
  ;(state.treasuryEntries || []).forEach((e) => {
    if (e.id === excludeEntryId) return
    if (e.direction !== 'in' || e.method !== 'adjustment' || e.adjustmentKind !== 'debit') return
    if (String(e.customer || '').trim() !== cust) return
    const amount = +e.amount || 0
    if (amount <= 9e-3) return
    const orderNo = 'ADJ-' + (e.no || e.id)
    const paid = (state.treasuryEntries || []).filter((x) => x.id !== excludeEntryId && x.direction === 'in' && String(x.customer || '').trim() === cust && (x.method !== 'bank' || x.status === 'collected' || x.status === 'endorsed') && x.status !== 'returned').reduce((s, x) => s + (x.allocations || []).filter((a) => +a.installment === 1 && String(a.orderNo || '') === orderNo).reduce((v, a) => v + (+a.amount || 0), 0), 0)
    const rem = amount - paid
    out.push({ orderId: orderNo, orderNo, date: e.date || '', total: amount, installment: 1, label: '⚖ تسوية مدينة', due: e.dueDate || e.date || '', amount, paid, remaining: rem < 9e-3 ? 0 : rem, adjustmentId: e.id })
  })
  return out.sort((a, b) => (a.due ? 0 : 1) - (b.due ? 0 : 1) || String(a.due).localeCompare(String(b.due)) || String(a.orderNo).localeCompare(String(b.orderNo), void 0, { numeric: true }) || a.installment - b.installment)
}

// ———————— أقساط العملاء (نفس salesInstallmentBaseRows) ————————
function _instStatus(remaining, due, days) {
  return remaining <= 4e-3 ? 'مسدد' : !due ? 'بدون تاريخ' : days >= 0 ? 'متأخر' : 'قادم'
}
let _sibCache: any = null
export function resetCaches() { _sibCache = null }
export function salesInstallmentBaseRows() {
  if (_sibCache) return _sibCache.map((r) => ({ ...r, pays: (r.pays || []).slice() }))
  const docs = (Array.isArray(state.shipments) ? state.shipments : []).filter((s) => { try { return scopeDocOk(s) } catch (e) { return true } }), orders = Array.isArray(state.saleOrders) ? state.saleOrders : []
  const groups = new Map()
  docs.forEach((s) => {
    const so = orders.find((o) => String(o.id) === String(s.saleOrderId)) || orders.find((o) => txOrderKey(o.orderNo) === txOrderKey(s.saleOrderNo)) || null
    const no = String(s.saleOrderNo || so?.orderNo || '').trim()
    if (!no) return
    const key = so ? 'so:' + so.id : 'no:' + txOrderKey(no)
    if (!groups.has(key)) groups.set(key, { so, orderNo: no, customer: String(s.customer || so?.customer || '').trim(), docs: [], items: [], date: '' })
    const g = groups.get(key)
    g.docs.push(s)
    if (!g.customer) g.customer = String(s.customer || so?.customer || '').trim()
    if (s.date && (!g.date || s.date > g.date)) g.date = s.date
    ;(s.items || []).forEach((it) => g.items.push({ s, it }))
  })
  const out = []
  groups.forEach((g) => {
    if (!g.customer) return
    const plan = supGroupedPaymentInfo(g.items, g.orderNo) || {}
    const invoiceDate = String(g.so?.date || g.date || '').slice(0, 10)
    const supplyTotal = g.items.reduce((sum, x) => sum + (+supplyAmounts(x.s, x.it).total || 0), 0)
    let total = plan.total != null && Number.isFinite(+plan.total) ? +plan.total : supplyTotal
    const planTotal = total
    const parts = []
    let cash = plan.cashValue
    if (cash == null && plan.cashPct != null && Number.isFinite(+plan.cashPct)) cash = total * +plan.cashPct / 100
    if (cash != null && +cash > 4e-3) parts.push({ no: 0, label: 'نقدي', amount: +cash, due: plan.cashDueDate || invoiceDate })
    ;(plan.schedule || []).forEach((d, i) => { const amount = +d.amount || 0; if (amount > 4e-3) parts.push({ no: i + 1, label: 'قسط ' + (i + 1), amount, due: String(d.date || d.dueDate || '').slice(0, 10) }) })
    if (parts.length && supplyTotal > 4e-3 && planTotal > supplyTotal + 1) {
      const k = supplyTotal / planTotal
      let acc = 0
      parts.forEach((pt, i) => { pt.amount = i === parts.length - 1 ? r2(supplyTotal - acc) : r2(pt.amount * k); acc += pt.amount })
      total = supplyTotal
    }
    if (!parts.length) {
      try {
        const fallback = txInvoiceRowsForCustomer(g.customer).filter((r) => txOrderKey(r.orderNo) === txOrderKey(g.orderNo))
        fallback.forEach((r) => parts.push({ no: +r.installment || 0, label: r.label || (+r.installment === 0 ? 'نقدي' : 'قسط ' + r.installment), amount: +r.amount || 0, due: String(r.due || '').slice(0, 10) }))
      } catch (e) { }
    }
    const paysFor = (inst) => (state.treasuryEntries || []).filter((e) => e.direction === 'in' && String(e.customer || '').trim() === g.customer && (e.method !== 'bank' || e.status === 'collected' || e.status === 'endorsed') && e.status !== 'returned').slice().sort((a, b) => String(a.date || '').localeCompare(String(b.date || ''))).flatMap((e) => (e.allocations || []).filter((a) => +a.installment === inst && txAllocMatches(a, g.so, g.orderNo)).map((a) => +a.amount || 0)).filter((v) => v > 0)
    parts.forEach((pt) => {
      const pays = paysFor(pt.no), paid = pays.reduce((x, y) => x + y, 0), due = pt.due || ''
      let remaining = Math.max(0, (+pt.amount || 0) - paid), waived = 0
      const today = new Date(); today.setHours(0, 0, 0, 0)
      const dd = due ? new Date(due + 'T00:00:00') : null
      const days = dd && !Number.isNaN(dd.getTime()) ? Math.floor((today - dd) / 864e5) : 0
      if (remaining > 4e-3 && remaining < SI_SMALL_BALANCE && due && days > 0) { waived = remaining; remaining = 0 }
      const status = _instStatus(remaining, due, days)
      out.push({ orderId: g.so?.id || g.orderNo, orderNo: g.orderNo, customer: g.customer, date: invoiceDate, due, label: pt.label, installment: pt.no, amount: +pt.amount || 0, paid, remaining, waived, lateRemaining: status === 'متأخر' ? remaining : 0, days: status === 'متأخر' ? days : 0, status, total, pays, near: remaining > 4e-3 && !!due && days < 0 && days >= -7 })
    })
  })
  ;(state.treasuryEntries || []).forEach((e) => {
    if (e.direction !== 'in' || e.method !== 'adjustment' || e.adjustmentKind !== 'debit') return
    const customer = String(e.customer || '').trim()
    if (!customer) return
    const amount = +e.amount || 0
    if (amount <= 9e-3) return
    const orderNo = 'ADJ-' + (e.no || e.id)
    const invoiceDate = String(e.date || '').slice(0, 10)
    const due = String(e.dueDate || e.date || '').slice(0, 10)
    const paid = (state.treasuryEntries || []).filter((x) => x.direction === 'in' && String(x.customer || '').trim() === customer && (x.method !== 'bank' || x.status === 'collected' || x.status === 'endorsed') && x.status !== 'returned').reduce((s, x) => s + (x.allocations || []).filter((a) => +a.installment === 1 && String(a.orderNo || '') === orderNo).reduce((v, a) => v + (+a.amount || 0), 0), 0)
    let remaining = Math.max(0, amount - paid), waived = 0
    const today = new Date(); today.setHours(0, 0, 0, 0)
    const dd = due ? new Date(due + 'T00:00:00') : null
    const days = dd && !Number.isNaN(dd.getTime()) ? Math.floor((today - dd) / 864e5) : 0
    if (remaining > 4e-3 && remaining < SI_SMALL_BALANCE && due && days > 0) { waived = remaining; remaining = 0 }
    const status = _instStatus(remaining, due, days)
    out.push({ orderId: orderNo, orderNo, customer, date: invoiceDate, due, label: '⚖ تسوية مدينة', installment: 1, amount, paid, remaining, waived, lateRemaining: status === 'متأخر' ? remaining : 0, days: status === 'متأخر' ? days : 0, status, total: amount, pays: [paid].filter((v) => v > 0), near: remaining > 4e-3 && !!due && days < 0 && days >= -7, isAdjustment: true, adjustmentId: e.id })
  })
  try {
    const byC = new Map()
    out.forEach((r) => { if (!byC.has(r.customer)) byC.set(r.customer, []); byC.get(r.customer).push(r) })
    const t0 = new Date(); t0.setHours(0, 0, 0, 0)
    byC.forEach((rows) => {
      let carry = 0
      rows.forEach((r) => {
        const ex = r.paid - r.amount
        if (!(ex > 4e-3)) return
        carry += ex; r.paid = r.amount
        let cut = ex
        r.pays = (r.pays || []).slice()
        for (let i = r.pays.length - 1; i >= 0 && cut > 4e-3; i--) { const d = Math.min(r.pays[i], cut); r.pays[i] -= d; cut -= d }
        r.pays = r.pays.filter((v) => v > 4e-3)
      })
      if (carry <= 4e-3) return
      rows.filter((r) => r.remaining > 4e-3).sort((a, b) => (a.due || '9999-12-31').localeCompare(b.due || '9999-12-31') || a.installment - b.installment).forEach((r) => {
        if (carry <= 4e-3) return
        const take = Math.min(r.remaining, carry)
        carry -= take; r.paid += take; r.pays = (r.pays || []).concat([take])
        let remaining = Math.max(0, r.amount - r.paid), waived = 0
        const dd = r.due ? new Date(r.due + 'T00:00:00') : null
        const days = dd && !Number.isNaN(dd.getTime()) ? Math.floor((t0 - dd) / 864e5) : 0
        if (remaining > 4e-3 && remaining < SI_SMALL_BALANCE && r.due && days > 0) { waived = remaining; remaining = 0 }
        const status = _instStatus(remaining, r.due, days)
        r.remaining = remaining; r.waived = waived; r.status = status
        r.lateRemaining = status === 'متأخر' ? remaining : 0
        r.days = status === 'متأخر' ? days : 0
        r.near = remaining > 4e-3 && !!r.due && days < 0 && days >= -7
      })
    })
  } catch (e) { }
  const res = out.filter((r) => docCustOk(r)).sort((a, b) => {
    const ad = a.due || '9999-12-31', bd = b.due || '9999-12-31'
    return ad.localeCompare(bd) || String(b.date).localeCompare(String(a.date)) || String(a.orderNo).localeCompare(String(b.orderNo), void 0, { numeric: true }) || a.installment - b.installment
  })
  _sibCache = res.map((r) => ({ ...r, pays: (r.pays || []).slice() }))
  return res
}

// ———————— ميزان العملاء والموردين ————————
export function partyNames(list) {
  const sc = list === state.suppliers ? supScope() : list === state.customers ? scopeKeys('customers') : null
  return (list || []).map((x) => typeof x === 'string' ? x : x.name || '').filter((n) => n && (!sc || sc.has(String(n))))
}
export function tbOpeningMap(kind) {
  if (!state.partyOpening) state.partyOpening = { customers: {}, suppliers: {} }
  const k = kind === 'clientTB' ? 'customers' : 'suppliers'
  if (!state.partyOpening[k]) state.partyOpening[k] = {}
  return state.partyOpening[k]
}
export function tbAllNames(kind) { const customer = kind === 'clientTB'; return partyNames(customer ? state.customers : state.suppliers).sort((a, b) => a.localeCompare(b, 'ar')) }
export function tbSplit(kind, nat) {
  const customer = kind === 'clientTB', v = r2(nat)
  if (Math.abs(v) < 5e-3) return { d: 0, c: 0 }
  if (customer) return v > 0 ? { d: v, c: 0 } : { d: 0, c: -v }
  return v > 0 ? { d: 0, c: v } : { d: -v, c: 0 }
}
export function tbMovements(kind) {
  const customer = kind === 'clientTB', out = [], seen = new Set()
  ;(state.shipments || []).forEach((s) => {
    const name = customer ? s.customer : s.supplier
    if (!name || !s.date) return
    const order = String(s.saleOrderNo || state.saleOrders.find((o) => o.id === s.saleOrderId)?.orderNo || 'بدون أمر بيع')
    ;(s.items || []).forEach((it, idx) => {
      const unique = `supply:${s.id || s.policyNo || s.date + '|' + order + '|' + name}:${idx}`
      if (seen.has(unique)) return
      seen.add(unique)
      const a = supplyAmounts(s, it), amt = customer ? +a.total || 0 : +a.buyTotal || 0
      if (!amt) return
      out.push({ party: name, date: s.date, debit: customer ? amt : 0, credit: customer ? 0 : amt })
    })
  })
  if (!customer) (igPurchaseDocs.invoices || []).forEach((inv) => {
    if (inv.status !== 'posted') return
    const unique = 'purchase-invoice:' + inv.id
    if (seen.has(unique)) return
    seen.add(unique)
    const amount = Number((inv.totals || igPcalc(inv)).net) || 0
    if (inv.supplier && inv.date && amount) out.push({ party: inv.supplier, date: inv.date, debit: 0, credit: amount })
  })
  ;(state.treasuryEntries || []).forEach((e) => {
    if (e.direction !== (customer ? 'in' : 'out')) return
    const unique = 'treasury:' + e.id
    if (seen.has(unique)) return
    seen.add(unique)
    const name = customer ? e.customer : e.supplier
    if (!name || !e.date) return
    if (e.status === 'guarantee') return
    const amount = +e.amount || 0
    if (!amount) return
    if (e.method === 'adjustment') {
      const kind2 = e.adjustmentKind || 'debit'
      out.push({ party: name, date: e.date, debit: kind2 === 'debit' ? amount : 0, credit: kind2 === 'credit' ? amount : 0 })
      return
    }
    if (!chqStmtCounts(e, customer)) return
    const reversed = e.status === 'returned'
    if (customer && reversed && e.wasCollected) {
      out.push({ party: name, date: e.date, debit: 0, credit: amount })
      out.push({ party: name, date: e.date, debit: amount, credit: 0 })
      return
    }
    out.push({ party: name, date: e.date, debit: customer ? reversed ? amount : 0 : !reversed ? amount : 0, credit: customer ? !reversed ? amount : 0 : reversed ? amount : 0 })
  })
  return out.filter((m) => customer ? custOk(m.party) : supOk(m.party))
}
export function tbCompute(kind) {
  const customer = kind === 'clientTB', master = tbAllNames(kind), opMap = tbOpeningMap(kind)
  const mv = tbMovements(kind)
  let names = master.slice()
  const extra = [...new Set(mv.map((m) => m.party))].filter((n) => !names.includes(n) && (customer ? custOk(n) : supOk(n))).sort((a, b) => a.localeCompare(b, 'ar'))
  names = names.concat(extra)
  const by = new Map(names.map((n) => [n, { name: n, pre: 0, dr: 0, cr: 0 }]))
  mv.forEach((m) => { const g = by.get(m.party); if (!g) return; g.dr += m.debit; g.cr += m.credit })
  const rows = names.map((n) => {
    const g = by.get(n), stored = +opMap[n] || 0
    const openNat = r2(stored + g.pre), moveNat = customer ? g.dr - g.cr : g.cr - g.dr, closeNat = r2(openNat + moveNat)
    return { name: n, closeNat }
  })
  return { rows }
}
export function dxPartyNets() {
  const sumOf = (kind) => r2(tbCompute(kind).rows.filter((r) => kind === 'clientTB' ? custOk(r.name) : supOk(r.name)).reduce((a, r) => a + (Number(r.closeNat) || 0), 0))
  const out = { c: null, v: null }
  try { if (canView('clientTB')) out.c = sumOf('clientTB') } catch (e) { }
  try { if (canView('supplierTB')) out.v = sumOf('supplierTB') } catch (e) { }
  return out
}
// لوحة أرصدة العملاء والموردين (compute في partiesDashboardModule)
const KIND = { clients: 'clientTB', suppliers: 'supplierTB' }
function bucketOf(d) { return d <= 30 ? 0 : d <= 60 ? 1 : d <= 90 ? 2 : d <= 120 ? 3 : 4 }
function daysSince(d) {
  if (!d) return null
  const t = new Date(String(d).slice(0, 10) + 'T00:00:00'); if (isNaN(t.getTime())) return null
  const n = new Date(); n.setHours(0, 0, 0, 0)
  return Math.max(0, Math.round((n.getTime() - t.getTime()) / 864e5))
}
export function pdCompute(tab) {
  const kind = KIND[tab], customer = tab === 'clients'
  const op = tbOpeningMap(kind), names = tbAllNames(kind), mv = tbMovements(kind)
  const by = new Map()
  names.forEach((n) => { by.set(n, { name: n, m: [] }) })
  mv.forEach((m) => { let g = by.get(m.party); if (!g) { g = { name: m.party, m: [] }; by.set(m.party, g) } g.m.push(m) })
  Object.keys(op).forEach((n) => { if (!by.has(n) && Math.abs(+op[n] || 0) >= 0.005 && (customer ? custOk(n) : supOk(n))) by.set(n, { name: n, m: [] }) })
  const rows = []
  by.forEach((g) => {
    let b = [0, 0, 0, 0, 0], adv = 0
    const opening = +op[g.name] || 0, q = []
    if (opening > 0.005) q.push({ d: null, a: opening }); else if (opening < -0.005) adv = -opening
    g.m.slice().sort((x, y) => String(x.date).localeCompare(String(y.date))).forEach((m) => {
      const nat = customer ? m.debit - m.credit : m.credit - m.debit
      if (Math.abs(nat) < 0.005) return
      if (nat > 0) { let a = nat; const u = Math.min(adv, a); adv -= u; a -= u; if (a > 0.005) q.push({ d: m.date, a }) }
      else { let s = -nat; while (s > 0.005 && q.length) { const f = q[0], u2 = Math.min(f.a, s); f.a -= u2; s -= u2; if (f.a <= 0.005) q.shift() } if (s > 0.005) adv += s }
    })
    let oldest = null, hasOpen = false
    q.forEach((c) => {
      if (c.a <= 0.005) return
      if (c.d === null) { b[4] += c.a; hasOpen = true; return }
      let dd = daysSince(c.d); if (dd === null) dd = 0
      b[bucketOf(dd)] += c.a; if (oldest === null || dd > oldest) oldest = dd
    })
    b = b.map(r2); adv = r2(adv)
    const debt = r2(b.reduce((a, x) => a + x, 0))
    if (debt < 0.005 && adv < 0.005) return
    rows.push({ name: g.name, b, debt, adv, oldest, hasOpen })
  })
  return { rows }
}

// ———————— البوالص غير المرحّلة ————————
const rowUsed = (it) => it.diameter || it.type || it.supplyQty || it.actualWeight || +it.sellPrice > 0 || +it.buyPrice > 0
/** missingList(toDraft(r)).length — الحاجة الوحيدة اللي بتفرق: صنف مستخدم من غير وزن فعلي */
export function policyMissing(r) { return (r.items || []).filter((it) => rowUsed({ ...it, actualWeight: it.actualWeight ?? '' }) && !(+(it.actualWeight ?? '') > 0)).length }

// ———————— تتبع الشحنات والاعتمادات ————————
export const IG_TRACK_DEFAULT_STAGES = ['تم تأكيد أمر البيع', 'جاري تجهيز الطلب', 'تم حجز الكمية وتجهيزها بالمصنع', 'جاري التحميل', 'صدر إذن التحميل', 'تم تحميل الشحنة', 'الشحنة خرجت من المصنع', 'الشحنة في الطريق', 'وصلت إلى موقع العميل', 'تم التسليم']
function igTrackVisibleStageIndices() {
  const cfg = (state.settings || {}).igTrackingSettings || {}
  const n = IG_TRACK_DEFAULT_STAGES.length
  const vis = Array.isArray(cfg.stageVisible) && cfg.stageVisible.length === n ? cfg.stageVisible : IG_TRACK_DEFAULT_STAGES.map(() => true)
  const out = IG_TRACK_DEFAULT_STAGES.map((_, i) => i).filter((i) => vis[i] !== false)
  return out.length ? out : IG_TRACK_DEFAULT_STAGES.map((_, i) => i)
}
function igTrackLastVisibleStage() { const a = igTrackVisibleStageIndices(); return a[a.length - 1] ?? IG_TRACK_DEFAULT_STAGES.length - 1 }
function igTrackData(order) {
  const t0 = order.tracking && typeof order.tracking === 'object' ? order.tracking : { stage: -1, history: [], vehicle: {} }
  const history = Array.isArray(t0.history) ? t0.history : []
  const vehicle = t0.vehicle && typeof t0.vehicle === 'object' ? t0.vehicle : {}
  const stage = Number.isInteger(t0.stage) ? t0.stage : -1
  return { stage, history, vehicle }
}
function igTrackIsInvoice(doc) { return !!doc && doc.docKind === 'sales' }
function igTrackHasInvoice(order) {
  const all = [...state.policies || [], ...state.shipments || []]
  const no = String(order.orderNo || '').trim()
  return all.some((d) => igTrackIsInvoice(d) && (d.saleOrderId && String(d.saleOrderId) === String(order.id) || no && String(d.saleOrderNo || '').trim() === no || d.sourceSaleOrderId && String(d.sourceSaleOrderId) === String(order.id) || no && String(d.sourceSaleOrderNo || '').trim() === no))
}
export function soApprCfg() { const c = (state.settings || {}).soApproval || {}; return { enabled: !!c.enabled, levels: Array.isArray(c.levels) ? c.levels : [] } }
export function soApprStatus(o) { if (!soApprCfg().enabled) return 'none'; return o && o.appr ? o.appr.status : 'approved' }
export function soApprIsApprover(o) {
  const c = soApprCfg(), u = curU()
  if (!c.enabled || !u || u.active === false || !o || !o.appr || o.appr.status !== 'pending') return false
  const lv = c.levels[o.appr.level]
  if (!lv) return isAdmin()
  const us = (lv.users || []).map(String)
  return us.includes(String(u.no)) || !us.length && isAdmin()
}
export function soApprAllows(o) { if (!soApprCfg().enabled) return true; if (!o) return false; return soApprStatus(o) === 'approved' }
export function acctCan() { return can('accountsApproval', 'view') }
export function acctSkip() { return !!(state.settings || {}).acctApprSkip }
export function acctStatus(o) { if (acctSkip()) return 'approved'; return o && o.acct && o.acct.status ? o.acct.status : 'pending' }
export function igTrackEligibleOrders() {
  return (state.saleOrders || []).filter((o) => { const approval = soApprStatus(o); const approved = approval === 'approved' || approval === 'none'; return approved && !o.closed && !igTrackHasInvoice(o) })
}
export function igTrackFlags(o) {
  const t = igTrackData(o), last = t.history[t.history.length - 1], fin = t.stage >= igTrackLastVisibleStage()
  let stuck = false, late = false
  if (!fin && t.stage >= 0 && last && last.at) stuck = (Date.now() - new Date(last.at).getTime()) / 36e5 >= 48
  const eta = t.vehicle && t.vehicle.eta ? new Date(t.vehicle.eta).getTime() : NaN
  if (!fin && !isNaN(eta) && eta < Date.now()) late = true
  return { stuck, late }
}

// ———————— البنوك والخزن (نفس كشف حساب البنك/الخزينة) ————————
export function treasuryAll() { return [...(state.banks || []).map((b) => ({ ...b, kind: 'bank' })), ...(state.safes || []).map((x) => ({ ...x, kind: 'safe' }))] }
export function treasuryStmtList(kind) { return treasuryAll().filter((x) => x.kind === kind && (kind === 'bank' ? bankOk(x.code) : safeOk(x.code))).sort((a, b) => String(a.code).localeCompare(String(b.code), 'ar', { numeric: true })) }
function treasuryIsPortfolio(x) { return !!x && (/حافظ/.test(String(x.name || '') + ' ' + String(x.code || '')) || txIsChqSafe(x)) }
export function bankDashOn(code) {
  const m = (state.settings && state.settings.bankDash && typeof state.settings.bankDash === 'object') ? state.settings.bankDash : {}
  if (Object.prototype.hasOwnProperty.call(m, code)) return !!m[code]
  const b = (state.banks || []).find((x) => String(x.code) === String(code))
  if (!b) return true
  return !(chqIsSysBank(b) || treasuryIsPortfolio(b))
}
export function obLines(m) {
  const mm = new Map(OBC.masters.filter((x) => x.module === m).map((x) => [x.id, x]))
  return OBC.lines.filter((l) => mm.has(l.master_id)).map((l) => { const h = mm.get(l.master_id); return { ...l, module: m, entry_date: String(h.entry_date).slice(0, 10), doc_no: h.doc_no, gl_entry_no: h.gl_entry_no || '', created_by: h.created_by || '', created_at: h.created_at || '' } })
}
export function treasuryStmtPostedRefs() {
  const ids = new Set(), nos = new Set()
  ;(state.treasuryEntries || []).concat(state.treasuryTransfers || []).forEach((e) => {
    if (e.postedEntryId) ids.add(String(e.postedEntryId))
    ;(e.chequeEntries || []).forEach((d) => { if (d && d.id) ids.add(String(d.id)); if (d && d.no) nos.add(String(d.no)) })
    String(e.postedEntryNo || '').split(/\s*[·,،]\s*/).forEach((n) => { n = n.trim(); if (n) nos.add(n) })
  })
  try { ['safe', 'bank'].forEach((m) => obLines(m).forEach((l) => { if (l.gl_entry_no) nos.add(String(l.gl_entry_no)) })) } catch (e) { }
  return { ids, nos }
}
function treasuryStmtIsRealMovement(e) {
  if (!e || !(e.treasury || e.actualBank) || !['in', 'out'].includes(e.direction)) return false
  if (!['cash', 'bank', 'transfer'].includes(e.method)) return false
  if (e.method === 'transfer_supplier' || e.status === 'guarantee') return false
  if (e.method === 'bank' && e.status !== 'collected' && e.status !== 'endorsed' && e.status !== 'endorsed_out' && !(e.status === 'returned' && e.wasCollected)) return false
  if (e.status === 'returned' && !e.wasCollected) return false
  return Number(e.amount) > 0
}
/** صافي حركة حساب خزينة/بنك (treasuryStmtOperationalRows بدون فلاتر) — بنحتاج المبلغ والاتجاه بس */
export function treasuryStmtNet(code, kind) {
  if (!(kind === 'bank' ? bankOk(code) : safeOk(code))) return 0
  let net = 0
  const seen = new Set()
  ;(state.treasuryEntries || []).forEach((e) => {
    if (!treasuryStmtIsRealMovement(e)) return
    if (e.direction === 'in' && e.customer && !docCustOk(e) || e.direction === 'out' && e.supplier && !supDocOk(e.supplier)) return
    const isColl = e.method === 'bank' && (e.status === 'collected' || e.status === 'returned' && !!e.wasCollected)
    const acct = String(isColl && e.actualBank || e.treasury || '')
    if (acct !== String(code)) return
    if (kind === 'safe' && e.method !== 'cash') return
    if (kind === 'bank' && !['bank', 'transfer'].includes(e.method)) return
    const id = String(e.id || [e.no, e.date, e.direction, e.amount].join('|'))
    if (seen.has(id)) return
    seen.add(id)
    const amt = Number(e.amount) || 0, incoming = e.direction === 'in'
    net += incoming ? amt : -amt
    const revOk = !!(e.reversalId && (state.treasuryEntries || []).some((x) => String(x.id) === String(e.reversalId)))
    if (e.status === 'returned' && e.wasCollected && !revOk) net += incoming ? -amt : amt
  })
  ;(state.treasuryTransfers || []).forEach((t) => {
    if (t.fromKind === kind && String(t.from) === String(code)) net -= Number(t.amount) || 0
    if (t.toKind === kind && String(t.to) === String(code)) net += Number(t.amount) || 0
  })
  const m = kind === 'bank' ? 'bank' : 'safe'
  obLines(m).forEach((l) => { if (String(l.account_code) === String(code)) net += Number(l.amount_egp) || 0 })
  return net
}

// ———————— العهد ————————
export function custodyRows(id) { return custodyCache.entries.filter((x) => String(x.account_id) === String(id)) }
export function custodyAccountBalance(id) { return custodyRows(id).reduce((n, r) => n + (r.entry_type === 'in' ? 1 : -1) * (Number(r.amount) || 0), 0) }

// ———————— تنبيهات البنوك (b2BankAlerts) ————————
function treasuryStmtMoney(v) { return Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }
export function b2BankAlerts() {
  const out = []
  const fmt = (v2) => { try { return treasuryStmtMoney(v2) } catch (e) { return String(v2) } }
  const low = []
  ;(state.banks || []).forEach((b) => {
    if (!b || b.isClosed) return
    const mn = Number(b.minBalance) || 0
    if (mn <= 0) return
    const bal = Math.round(((Number(b.openingBalance) || 0) + treasuryStmtNet(b.code, 'bank')) * 100) / 100
    if (bal < mn) low.push({ b, bal, def: Math.round((mn - bal) * 100) / 100 })
  })
  if (low.length) {
    const w = low.slice().sort((a, b) => b.def - a.def)[0]
    out.push({ sev: 'red', ico: '🏦', n: low.length, title: 'بنك تحت الحد الأدنى', sub: 'عجز ' + fmt(w.def) + ' في ' + (w.b && w.b.name || w.b.code) + (low.length > 1 ? ' و' + (low.length - 1) + ' غيره' : ''), go: "go('bankBalances')" })
  }
  const bn = (state.treasuryEntries || []).filter((e) => e && e.method === 'bank' && String(e.status || '') === 'returned')
  if (bn.length) {
    let v = 0, r = 0
    bn.forEach((e) => { v += Number(e.amount) || 0; if (e.reversalId) r++ })
    out.push({ sev: 'amber', ico: '↩', n: bn.length, title: 'شيك مرتد محتاج إجراء', sub: 'إجمالي ' + fmt(v) + (r ? ' · ' + r + ' عليه قيد عكسي' : ' · بدون قيد عكسي'), go: "go('bankCheques')" })
  }
  return out
}

// ———————— عدادات القائمة الجانبية (navBadges) ————————
export function navBadges() {
  const v = { late: 0, chq: 0, acct: 0, sappr: 0 }
  try { if (canView('salesInstallments')) v.late = salesInstallmentBaseRows().filter((r) => r.status === 'متأخر' && r.remaining > 4e-3).length } catch (e) { }
  try { if (canView('chequeRegister')) v.chq = chequeRegisterAll().filter((e) => { const d = chequeDays(e); return d !== null && d <= 7 }).length } catch (e) { }
  try { if (acctCan() && !acctSkip()) v.acct = (state.saleOrders || []).filter((o) => docCustOk(o) && soApprAllows(o) && acctStatus(o) === 'pending').length } catch (e) { }
  try { if (soApprCfg().enabled && can('salesApproval', 'view')) v.sappr = (state.saleOrders || []).filter((o) => docCustOk(o) && soApprIsApprover(o)).length } catch (e) { }
  return v
}
