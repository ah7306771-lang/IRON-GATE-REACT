import { S, SaleOrder, LinkedDoc, Profile } from './store'
import { sb, CUR_CO, setCo } from '../supabase'
import { soKey } from '../format'
// قراءة البيانات — نفس الجداول والأعمدة وطريقة التحويل (packSO/unpackSO) بتاعة البرنامج القديم
type Spec = [string, string, string][]
export const SO_ITEM_SPEC: Spec = [['id', 'item_id', 't'], ['diameter', 'diameter', 't'], ['qty', 'qty', 'n'], ['spec', 'spec', 't'], ['type', 'type', 't'], ['notes', 'notes', 't']]
function pget(o: any, p: string) { return p.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o) }
function pset(o: any, p: string, v: any) { const ks = p.split('.'); let a = o; ks.slice(0, -1).forEach(k => { if (a[k] == null || typeof a[k] !== 'object') a[k] = {}; a = a[k] }); a[ks[ks.length - 1]] = v }
function cvOut(v: any, t: string): [any, boolean] {
  if (v === undefined || v === null || v === '') return [null, true]
  if (t === 'n') { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? [null, false] : [n, true] }
  if (t === 'b') return [!!v, true]
  if (t === 'd') { const x = String(v).slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(x) ? [x, true] : [null, false] }
  if (t === 'z') { const d = new Date(v); return isNaN(d.getTime()) ? [null, false] : [d.toISOString(), true] }
  return [String(v), true]
}
export function packObj(obj: any, spec: Spec, skip?: string[]) {
  const row: any = {}, extra: any = {}, used = new Set(skip || [])
  spec.forEach(([p, c, t]) => { used.add(p.split('.')[0]); const raw = pget(obj, p), [v, ok] = cvOut(raw, t); row[c] = v; if (!ok) extra[p] = raw })
  Object.keys(obj).forEach(k => { if (!used.has(k)) extra[k] = obj[k] })
  row.extra = Object.keys(extra).length ? extra : null
  return row
}
export function unpackObj(row: any, spec: Spec, base?: any) {
  const o = Object.assign({}, base || {})
  spec.forEach(([p, c, t]) => { let v = row[c]; if (v === null || v === undefined) v = t === 't' ? '' : null; else if (t === 'z') v = new Date(v).toISOString(); else if (t === 'd') v = String(v).slice(0, 10); else if (t === 'n') v = Number(v); pset(o, p, v) })
  if (row.extra && typeof row.extra === 'object') Object.keys(row.extra).forEach(k => pset(o, k, row.extra[k]))
  return o
}
export function packSO(rec: SaleOrder) {
  const skip = ['id', 'items', 'orderNo', 'date', 'customer', 'supplier', 'closed', 'closedAt', 'closeReason', 'quoteId', 'address']
  const row: any = {
    id: String(rec.id), order_no: String(rec.orderNo || ''), so_date: rec.date || null, customer: rec.customer || null, supplier: rec.supplier || null,
    closed: !!rec.closed, closed_at: rec.closedAt || null, close_reason: rec.closeReason || null, quote_id: rec.quoteId || null, address: rec.address || null,
    data: Object.fromEntries(Object.entries(rec).filter(([k]) => !skip.includes(k))), updated_at: new Date().toISOString(),
  }
  const items = (rec.items || []).map((it, i) => { const r = packObj(it, SO_ITEM_SPEC); r.sale_order_id = row.id; r.line_no = i + 1; return r })
  return { row, items }
}
export function unpackSO(row: any): SaleOrder {
  const data = row.data && typeof row.data === 'object' ? row.data : {}
  return Object.assign({}, data, {
    id: String(row.id), orderNo: row.order_no || data.orderNo || '', date: row.so_date || data.date || '',
    customer: row.customer ?? data.customer ?? '', supplier: row.supplier ?? data.supplier ?? '', closed: !!row.closed,
    closedAt: row.closed_at || data.closedAt || null, closeReason: row.close_reason ?? data.closeReason ?? '',
    quoteId: row.quote_id || data.quoteId || '', address: row.address ?? data.address ?? '', items: [],
  })
}
/** fetchAllRows: 1000 صف في المرة بنفس الترتيب */
export async function fetchAllRows(table: string, orderCols: string[], cols = '*', mod?: (q: any) => any) {
  const page = async (from: number) => { let q = sb().from(table).select(cols); if (mod) q = mod(q); orderCols.forEach(c => { q = q.order(c) }); const r = await q.range(from, from + 999); if (r.error) throw r.error; return r.data || [] }
  const out: any[] = []; for (let from = 0; ; from += 1000) { const b = await page(from); out.push(...b); if (b.length < 1000) break }
  return out
}
function groupBy(rows: any[], fk: string) { const m = new Map<any, any[]>(); rows.forEach(r => { if (!m.has(r[fk])) m.set(r[fk], []); m.get(r[fk])!.push(r) }); return m }

// ———————— الدخول ————————
export class LoginError extends Error { }
export async function login(noStr: string, pass: string): Promise<Profile> {
  const no = parseInt(String(noStr).trim(), 10)
  if (!String(noStr).trim() || isNaN(no) || no <= 0) throw new LoginError('أدخل رقم مستخدم صحيح')
  if (!pass) throw new LoginError('أدخل كلمة المرور')
  let r: any
  try { r = await Promise.race([sb().auth.signInWithPassword({ email: `u${no}@irongate.app`, password: pass }), new Promise((_, rej) => setTimeout(() => rej(new Error('انتهت مهلة الاتصال')), 20000))]) }
  catch (e: any) { throw new LoginError('تعذر الاتصال بالسيرفر: ' + (e.message || e)) }
  if (r.error) throw new LoginError('رقم المستخدم أو كلمة المرور غير صحيحة')
  const uid = r.data.user.id
  const p = await sb().from('profiles').select('id,user_no,name,role,active,must_change,perms,is_consolidated,default_company').eq('id', uid).maybeSingle()
  if (p.error || !p.data) { await sb().auth.signOut(); throw new LoginError('تعذر إكمال الدخول — راجع المدير') }
  if (p.data.active === false) { await sb().auth.signOut(); throw new LoginError('هذا الحساب موقوف — راجع المدير') }
  const d = p.data
  return { id: d.id, no: d.user_no, name: d.name, role: d.role, active: d.active, perms: d.perms || {}, isConsolidated: d.is_consolidated, defaultCompany: d.default_company || '' }
}
/** قائمة الشركات قبل الدخول — نفس شاشة الدخول القديمة (قراءة فقط، ولو مش مسموحة بنكمّل بخطوة اختيار الشركة بعد الدخول) */
export async function preCompanies(): Promise<{ code: string; name: string }[]> {
  // نفس القديم: دالة القراءة list_companies_public قبل الدخول، وبعدها الجدول، وبعدها الأسماء المحفوظة على الجهاز
  try { const r = await sb().rpc('list_companies_public'); if (!r.error && Array.isArray(r.data) && r.data.length) return r.data.map((c: any) => ({ code: String(c.code), name: c.name || '' })) } catch { /* next */ }
  try { const r = await sb().from('companies').select('code,name,is_active').order('code'); if (!r.error && r.data && r.data.length) return r.data.filter((c: any) => c.is_active !== false).map((c: any) => ({ code: String(c.code), name: c.name || '' })) } catch { /* next */ }
  try { const m = JSON.parse(localStorage.getItem('ig_company_names') || '{}'); return Object.keys(m).map(k => ({ code: k, name: String(m[k] || '') })) } catch { return [] }
}
export async function loadCompanies(u: Profile) {
  const cs = await sb().from('companies').select('code,name,is_active').order('code')
  if (cs.error) throw cs.error
  let list = (cs.data || []).filter((c: any) => c.is_active !== false)
  if (u.role !== 'admin') {
    const uc = await sb().from('user_companies').select('company_code').eq('user_no', u.no)
    if (!uc.error && uc.data && uc.data.length) { const ok = new Set(uc.data.map((x: any) => String(x.company_code))); list = list.filter((c: any) => ok.has(String(c.code))) }
  }
  return list.map((c: any) => ({ code: String(c.code), name: c.name || '' }))
}
export async function enterCompany(code: string) {
  setCo(code)
  const r = await sb().rpc('company_access_check', { p_company: code })
  if (r.error) throw new LoginError('تعذر التحقق من صلاحية الشركة. حاول مرة أخرى أو راجع المدير')
  if (r.data === false) throw new LoginError('غير مصرح لك بالدخول على هذه الشركة. اختر شركة أخرى')
  S.co = code
}

// ———————— البيانات الأساسية ————————
export async function loadMasters() {
  const t = (n: string) => sb().from(n).select('*').order('sort')
  const [cu, su, di, ig, ty, wh, sd, sr, sv, st, co] = await Promise.all([
    t('customers'), t('suppliers'), t('diameters'), t('item_groups'), t('steel_types'), t('warehouses'), t('sales_departments'), t('sales_reps'), t('sales_services'),
    sb().from('settings').select('data').eq('id', 1).maybeSingle(),
    sb().from('companies').select('code,name,address,phone,logo_data,stamp_data').eq('code', CUR_CO).maybeSingle(),
  ])
  const ok = (r: any) => { if (r.error && !/relation|does not exist|schema cache|42P01|PGRST205|permission denied|42501/i.test(String(r.error.message || '') + String(r.error.code || ''))) throw r.error; return r.data || [] }
  S.customers = ok(cu).map((x: any) => ({ name: x.name, code: x.code || '', address: x.address || '', phone: x.phone || '', contactPerson: x.contact_person || '', applyDiscount1Pct: !!x.apply_discount_1pct, creditLimit: x.credit_limit }))
  S.suppliers = ok(su).map((x: any) => ({ name: x.name, code: x.code || '' }))
  S.diameters = ok(di).map((x: any) => ({ name: x.name, group: x.group_id || '', code: x.code || '', sort: x.sort }))
  S.itemGroups = ok(ig).map((x: any) => ({ id: x.id, name: x.name || '', sort: x.sort }))
  S.types = ok(ty).map((x: any) => x.name)
  S.warehouses = ok(wh).map((x: any) => ({ id: String(x.id), parentId: x.parent_id ? String(x.parent_id) : '', code: x.code || '', name: x.name || '' }))
  S.depts = ok(sd).map((x: any) => ({ code: x.code, name: x.name || '' }))
  S.reps = ok(sr).map((x: any) => ({ code: x.code, name: x.name || '', deptCode: x.dept_code || '', phone: x.phone, commissionPct: x.commission_pct }))
  S.services = ok(sv).map((x: any) => ({ code: x.code, name: x.name || '' }))
  if (st.error) throw st.error
  S.settings = (st.data && st.data.data) || {}
  const c = co.data || { code: CUR_CO, name: '' }
  S.company = { code: c.code, name: c.name || '', address: c.address || '', phone: c.phone || '', logo: c.logo_data || '', stamp: c.stamp_data || '' }
}

// ———————— أوامر البيع والشروط والترحيل والتحصيلات ————————
export async function loadOrders() {
  const [heads, items] = await Promise.all([
    fetchAllRows('sale_orders', ['id'], '*', q => q.is('deleted_at', null)),
    fetchAllRows('sale_order_items', ['sale_order_id', 'line_no']),
  ])
  const li = groupBy(items, 'sale_order_id')
  S.orders = heads.map(h => { const rec = unpackSO(h); rec.items = (li.get(h.id) || []).map(x => unpackObj(x, SO_ITEM_SPEC) as any); return rec })
  const c = await sb().from('app_counters').select('value').eq('name', 'soNextNum').maybeSingle()
  const serverN = c.data ? Number(c.data.value) || 1 : 1
  const maxNo = Math.max(0, ...S.orders.map(o => parseInt(o.orderNo, 10) || 0))
  S.soNextNum = Math.max(serverN, maxNo + 1)
}
export async function loadSideData() {
  const [ot, pp, pm, tx] = await Promise.all([
    fetchAllRows('sale_order_terms', ['order_no']).catch(() => []),
    fetchAllRows('sale_order_payment_plans', ['order_no'], 'order_no,cash_pct,installment_count,period_days').catch(() => []),
    fetchAllRows('sale_order_postings', ['order_no'], 'order_no,kind').catch(() => []),
    fetchAllRows('treasury_entries', ['id'], 'id,direction,status:data->>status,allocations:data->allocations', q => q.eq('direction', 'in').is('deleted_at', null)).catch(() => []),
  ])
  S.orderTerms = {}; ot.forEach((r: any) => { if (r && r.data) S.orderTerms[String(r.order_no)] = r.data })
  S.importedPlans = {}; pp.forEach((r: any) => { const k = soKey(r.order_no); if (k) S.importedPlans[k] = { cashPct: r.cash_pct, installments: r.installment_count, periodDays: r.period_days } })
  S.postMap = {}; pm.forEach((r: any) => { S.postMap[String(r.order_no).trim() + '|' + r.kind] = true })
  S.collections = tx.map((r: any) => ({ status: r.status, allocations: Array.isArray(r.allocations) ? r.allocations : [] }))
}
/** البوالص وحركات المخزن (خفيفة: للكمية المتبقية والإقفال وأحدث تاريخ) */
export async function loadDocs() {
  const [hs, its] = await Promise.all([
    fetchAllRows('shipments', ['id'], 'id,is_posted,date,policy_no,sale_order_id,sale_order_no,doc_kind,return_of,extra', q => q.is('deleted_at', null)),
    fetchAllRows('shipment_items', ['shipment_id', 'line_no'], 'shipment_id,diameter,type,actual_weight'),
  ])
  const li = groupBy(its, 'shipment_id')
  S.docs = hs.map((h: any): LinkedDoc => {
    const ex = h.extra || {}
    return {
      id: String(h.id), posted: !!h.is_posted, date: h.date ? String(h.date).slice(0, 10) : '', policyNo: h.policy_no || '',
      saleOrderId: h.sale_order_id || '', saleOrderNo: h.sale_order_no || '',
      isReturn: !!ex.isReturn || h.doc_kind === 'sales_return', returnOf: String(ex.returnOf || h.return_of || ''),
      extra: ex, docKind: h.doc_kind || '',
      items: (li.get(h.id) || []).map((x: any) => ({ diameter: x.diameter || '', type: x.type || '', actualWeight: Number(x.actual_weight) || 0 })),
    }
  })
  S.docsLoaded = true
}

// ———————— استعلامات مساعدة ————————
export function orderDocs(no: string, excludeId?: string) {
  const key = soKey(no); if (!key) return []
  const so = S.orders.find(x => soKey(x.orderNo) === key) || null
  return S.docs.filter(x => x.id !== excludeId && (soKey(x.saleOrderNo) === key || (so && x.saleOrderId === so.id)))
}
export function orderLastDate(no: string) { const ds = orderDocs(no).map(x => x.date || '').filter(Boolean).sort(); return ds.length ? ds[ds.length - 1] : '' }
export const orderTermsFor = (no: string) => { const k = soKey(no); return (k && S.orderTerms[k]) || null }
export function termsBlank(t: any) { const cp = t.cashPct, n = t.installments, days = t.periodDays; return [cp, n, days].every(v => v === '' || v == null) || ((+cp || 0) === 0 && (+n || 0) === 0 && (+days || 0) === 0) }
export function sameTerms(a: any, b: any) { if (!a || !b) return false; const n = (v: any) => (v === '' || v == null ? null : +v); return n(a.cashPct) === n(b.cashPct) && (parseInt(a.installments, 10) || 0) === (parseInt(b.installments, 10) || 0) && (+a.periodDays || 0) === (+b.periodDays || 0) }
export function termsFromOrder(no: string) {
  const ot = orderTermsFor(no); if (ot) return { cashPct: ot.cashPct, installments: ot.installments, periodDays: ot.periodDays }
  const imp = no ? S.importedPlans[soKey(no)] : null
  if (imp) return { cashPct: imp.cashPct == null ? '' : imp.cashPct, installments: imp.installments || '', periodDays: imp.periodDays == null ? '' : imp.periodDays }
  return { cashPct: '', installments: '', periodDays: '' }
}
export function orderHasCollections(no: string) {
  const k = soKey(no); if (!k) return false
  const so = S.orders.find(x => soKey(x.orderNo) === k) || null
  const m = (a: any) => (so && a.orderId != null && String(a.orderId) === String(so.id)) || (a.orderId != null && soKey(a.orderId) === k) || (a.orderNo != null && soKey(a.orderNo) === k)
  return S.collections.some(e => e.status !== 'returned' && (e.allocations || []).some(a => (+a.amount || 0) > 0 && m(a)))
}
export function supOrderLocked(orderNo: string) { const no = String(orderNo || '').trim(); if (!no) return false; return !!(S.postMap[no + '|purchase'] || S.postMap[no + '|sales']) }
