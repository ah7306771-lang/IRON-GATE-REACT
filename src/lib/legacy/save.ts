import { sb } from '../supabase'
import { S } from './store'
import { SavePlan } from './edit'
import { r2 } from '../format'
// الحفظ والإقفال على قاعدة البيانات الحقيقية — نفس طريقة الكتابة في البرنامج القديم (ملف 26) بالظبط
// عشان القديم يقرأ الأوامر صح. في وضع التجربة (VITE_DEMO=1) الحفظ بيتم في الذاكرة بس.

export const isDemo = import.meta.env.VITE_DEMO === '1'
export const saveOpen = true
export const SAVE_OFF_MSG = 'الحفظ مقفول في النسخة دي.'

/**
 * writeSo (باتش ig70) + syncDocs + orderTerms + العداد في القديم:
 * 1) الرأس بـ igSoWriteHeads: update بالـ id للأمر الموجود، ولو مرجعش صف يعمل upsert على id.
 * 2) البنود upsert على (sale_order_id,line_no) وبعدين يمسح أي سطر رقمه أكبر من عدد البنود (ولو مفيش بنود مايمسحش).
 * 3) شروط السداد في sale_order_terms بالـ order_no مع updated_at.
 * 4) عداد soNextNum في app_counters.
 */
export async function runSave(p: SavePlan): Promise<string> {
  if (isDemo) { applyLocal(p); return '' }
  const c = sb()
  const h = p.heads[0]
  const got = new Set<string>()
  if (!p.isNew) {
    const u: any = Object.assign({}, h); delete u.id
    const r = await c.from('sale_orders').update(u).eq('id', h.id).select('id,data'); if (r.error) return msg(r.error)
    ;(r.data || []).forEach((y: any) => got.add(String(y.id)))
  }
  if (!got.has(String(h.id))) {
    const r = await c.from('sale_orders').upsert([h], { onConflict: 'id' }).select('id,data'); if (r.error) return msg(r.error)
    ;(r.data || []).forEach((y: any) => got.add(String(y.id)))
  }
  if (!got.has(String(h.id))) return 'الأمر لم يُحفظ: قاعدة البيانات لم تؤكد حفظ رأس الأمر.'
  for (let j = 0; j < p.items.length; j += 500) {
    const q = await c.from('sale_order_items').upsert(p.items.slice(j, j + 500), { onConflict: 'sale_order_id,line_no' }); if (q.error) return msg(q.error)
  }
  if (p.items.length) {
    const q2 = await c.from('sale_order_items').delete().eq('sale_order_id', String(h.id)).gt('line_no', p.items.length); if (q2.error) return msg(q2.error)
  }
  if (p.terms) {
    const r = await c.from('sale_order_terms').upsert([{ order_no: String(p.terms.key), data: p.terms.value, updated_at: new Date().toISOString() }], { onConflict: 'order_no' }); if (r.error) return msg(r.error)
  }
  if (p.counter) {
    const r = await c.from('app_counters').upsert({ name: 'soNextNum', value: Number(p.counter) }, { onConflict: 'name' }); if (r.error) return msg(r.error)
  }
  applyLocal(p)
  return ''
}
function msg(e: any) { return 'الأمر لم يُحفظ: ' + String((e && e.message) || e || 'خطأ') }
function applyLocal(p: SavePlan) {
  const i = S.orders.findIndex(x => x.id === p.rec.id)
  if (i >= 0) S.orders[i] = p.rec; else S.orders.push(p.rec)
  if (p.counter) S.soNextNum = p.counter
  if (p.terms) S.orderTerms[p.terms.key] = p.terms.value
}

/** igSoApprNotify في القديم: لو الأمر بانتظار الاعتماد يسجّل تنبيه في alert_events (إشعارات الموبايل نفسها مش متنقولة لسه) */
export async function apprNotify(rec: any) {
  if (isDemo) return
  try {
    if (!rec || !rec.appr || rec.appr.status !== 'pending' || !S.co || S.co === '*') return
    let t = 0, ok = false
    ;(rec.items || []).forEach((it: any) => { const q = Number(it.qty) || 0, pr = Number(it.unitPrice ?? it.sellPrice ?? it.price ?? it.unit_price ?? 0) || 0; if (q && pr) { t += q * pr; ok = true } })
    const label = 'أمر بيع ' + (rec.orderNo || '') + ' — ' + (rec.customer || '')
    await sb().from('alert_events').insert({ company_code: S.co, rule_key: 'approvals_pending', source_table: 'sale_orders', source_id: String(rec.id), source_label: label, severity: 'warn', title_ar: 'أمر بيع جديد بانتظار الاعتماد: ' + (rec.orderNo || ''), amount: ok ? r2(t) : null })
  } catch { }
}

/** igAutoPoFromSale في القديم: بعد حفظ أمر البيع (لو فيه مورد وبنود) بيولّد أو يحدّث أمر شراء مسودة مرتبط بيه */
export async function autoPoFromSale(so: any): Promise<{ ok: boolean; created?: boolean; docNo?: string; reason?: string }> {
  if (isDemo) return { ok: false, reason: 'demo' }
  try {
    if (!so || !String(so.orderNo || '').trim()) return { ok: false, reason: 'no-so' }
    const c = sb(), soNo = String(so.orderNo).trim(), cust = String(so.customer || '').trim(), sup = String(so.supplier || '').trim()
    const q = await c.from('purchase_orders').select('*').eq('source_sale_order_no', soNo).is('deleted_at', null).order('created_at', { ascending: false }); if (q.error) throw q.error
    const existing: any = (q.data || [])[0] || null
    if (!sup) return { ok: false, reason: 'no-supplier' }
    const src = (so.items || []).filter((x: any) => String(x.diameter || '').trim() && Number(x.qty) > 0)
    if (!src.length) return { ok: false, reason: 'no-items' }
    if (existing && String(existing.status || 'draft') === 'posted') return { ok: false, reason: 'posted', docNo: existing.order_no }
    const tax = Number(S.settings?.tax ?? 14)
    const lines = src.map((x: any) => ({ itemCode: '', description: [x.diameter, x.type, x.spec].filter(Boolean).join(' — '), factory: '', diameter: String(x.diameter || ''), type: String(x.type || ''), spec: String(x.spec || ''), unit: String(x.unit || ''), unitNo: '', qty: Number(x.qty) || 0, receivedQty: Number(x.qty) || 0, unitPrice: 0, discountPct: 0, taxPct: tax, notes: '' }))
    const note = 'منسوخ من أمر بيع رقم ' + soNo + (cust ? ' — العميل: ' + cust : '')
    const whId = so.warehouseId || whDefaultId()
    const now = new Date().toISOString(), today = now.slice(0, 10)
    const d: any = { id: crypto.randomUUID(), docType: 'order', docNo: '', date: today, allowOverReceipt: false, supplier: '', supplierInvoiceNo: '', supplierInvoiceDate: today, deliveryDate: today, dueDate: '', warehouseId: '', purchaseOrderId: '', purchaseOrderNo: '', sourceSaleOrderId: '', sourceSaleOrderNo: '', projectId: '', currency: 'EGP', exchangeRate: 1, paymentTerms: 'آجل', paymentMethod: 'آجل', referenceNo: '', transportCompany: '', vehicleNo: '', driverName: '', deliveryAddress: '', freight: 0, otherCharges: 0, withholding: 0, paid: 0, purchasePayments: [], status: 'draft', notes: '' }
    d.id = (existing && existing.id) || d.id; d.docNo = (existing && existing.order_no) || 'جديد'
    d.date = (existing && ((existing.data && existing.data.date) || existing.doc_date)) || today
    d.supplier = sup; d.warehouseId = whId; d.notes = note; d.status = 'draft'; d.sourceSaleOrderId = String(so.id || ''); d.sourceSaleOrderNo = soNo; d.sourceCustomer = cust
    const calc = pCalc({ ...d, items: lines })
    const head: any = { id: d.id, order_no: (existing && existing.order_no) || null, doc_date: d.date, supplier_name: sup, status: 'draft', source_sale_order_id: d.sourceSaleOrderId || null, source_sale_order_no: soNo, warehouse_id: whId || null, data: { ...d, items: undefined, totals: calc }, updated_at: now }
    let saved: any, bk: any[] = []
    if (existing) {
      const b = await c.from('purchase_order_items').select('*').eq('purchase_order_id', existing.id); if (b.error) throw b.error; bk = b.data || []
      const r = await c.from('purchase_orders').update(head).eq('id', existing.id).select('*').single(); if (r.error) throw r.error; saved = r.data
      const dl = await c.from('purchase_order_items').delete().eq('purchase_order_id', existing.id); if (dl.error) throw dl.error
    } else {
      const seq = await c.rpc('ig_purchase_next_number', { p_kind: 'order' }); if (seq.error) throw seq.error
      const docNo = String(seq.data); d.docNo = docNo; head.order_no = docNo; head.data = { ...d, items: undefined, totals: calc }
      const ri = await c.from('purchase_orders').insert(head).select('*').single(); if (ri.error) throw ri.error; saved = ri.data
    }
    const ins = await c.from('purchase_order_items').insert(lines.map((x: any, i: number) => ({ purchase_order_id: saved.id, line_no: i + 1, item_data: x })))
    if (ins.error) {
      try { if (bk.length) await c.from('purchase_order_items').insert(bk.map((o: any) => { const cc = { ...o }; delete cc.id; return cc })) } catch { }
      throw ins.error
    }
    return { ok: true, created: !existing, docNo: saved.order_no }
  } catch (e: any) { try { console.error('igAutoPoFromSale', e) } catch { } return { ok: false, reason: 'error' } }
}
function whDefaultId() {
  const code = String((S.settings && S.settings.defaultWarehouse) || '').trim(); if (!code) return ''
  const w: any = (S.warehouses || []).find((x: any) => String(x.code) === code); return w ? String(w.id) : ''
}
/** igPcalc في القديم */
function pCalc(d: any) {
  let sub = 0, disc = 0, tax = 0, netEx = 0
  const lines = (d.items || []).map((x: any) => {
    const q = Math.max(0, Number(x.qty) || 0), p = Math.max(0, Number(x.unitPrice) || 0), g = r2(q * p), di = r2(g * Math.min(100, Math.max(0, Number(x.discountPct) || 0)) / 100), base = r2(g - di), rate = Math.max(0, Number(x.taxPct) || 0), nx = rate > 0 ? r2(base / (1 + rate / 100)) : base, tx = r2(base - nx)
    sub += g; disc += di; tax += tx; netEx += nx
    return { ...x, lineGross: g, lineDiscount: di, lineTax: tx, lineNetExVat: nx, lineNet: base }
  })
  const charges = (Number(d.freight) || 0) + (Number(d.otherCharges) || 0), withholding = Number(d.withholding) || 0
  const paid = Array.isArray(d.purchasePayments) ? d.purchasePayments.reduce((a: number, x: any) => a + Math.max(0, Number(x.amount) || 0), 0) : Number(d.paid) || 0
  sub = r2(sub); disc = r2(disc); tax = r2(tax); netEx = r2(netEx)
  const net = r2(sub - disc + r2(charges) - r2(withholding))
  return { lines, subtotal: sub, discount: disc, tax, netExVat: netEx, charges: r2(charges), withholding: r2(withholding), net, paid: r2(paid), remaining: r2(net - r2(paid)) }
}

/** persistSaleOrderClosure في القديم: يتأكد إن الأمر موجود، يحدّث closed/closed_at/close_reason/updated_at، ويعتمد على رد قاعدة البيانات بس */
export async function closeOrder(id: string, reason: string): Promise<string> {
  const so = S.orders.find(x => String(x.id) === String(id))
  if (!so) return 'الأمر غير موجود'
  const stamp = new Date().toISOString()
  if (isDemo) { so.closed = true; so.closedAt = stamp; so.closeReason = reason; return '' }
  const c = sb()
  const f = await c.from('sale_orders').select('id').eq('id', String(id)).maybeSingle(); if (f.error) return closeMsg(f.error)
  if (!f.data) return 'أمر البيع غير موجود في جدول sale_orders. لم يتم تسجيل الإقفال.'
  const r = await c.from('sale_orders').update({ closed: true, closed_at: stamp, close_reason: String(reason || ''), updated_at: stamp }).eq('id', String(id)).select('id,closed,closed_at,close_reason').maybeSingle()
  if (r.error) return closeMsg(r.error)
  if (!r.data) return 'قاعدة البيانات لم تؤكد تحديث حالة أمر البيع؛ لم يتم اعتبار العملية ناجحة.'
  so.closed = !!(r.data as any).closed; so.closedAt = (r.data as any).closed_at || null; so.closeReason = (r.data as any).close_reason || ''
  return ''
}
function closeMsg(e: any) { return String((e && e.message) || e || 'خطأ') }
