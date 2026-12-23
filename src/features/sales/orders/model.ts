import { S, SaleOrder } from '../../../lib/legacy/store'
import { soKey, soPriceNum, r2, escapeHtml, fmt, dmy } from '../../../lib/format'
import { soPricingOn, soDiscCalc, soLineCalc, soChargesCalc } from '../../../lib/legacy/calc'
import { soPricingAllowed, custDocOk } from '../../../lib/legacy/perm'
import { soApprStatus } from '../../../lib/legacy/rules'
// قائمة أوامر البيع — نفس حسابات renderSaleOrderList / solOrderValue / gzPipeMini

export const acctStatus = (o: SaleOrder) => ((S.settings || {}).acctApprSkip ? 'approved' : o && o.acct && o.acct.status ? o.acct.status : 'pending')
export const solCanValue = () => !!soPricingAllowed()
export function solOrderValue(o: SaleOrder) {
  if (!o || !soPricingOn(o)) return 0
  let tot = 0
  try { const DC = soDiscCalc(o); (o.items || []).forEach((it, i) => { if (soPriceNum(it.unitPrice) > 0) tot += +soLineCalc(o, it, (DC.lines[i] || { disc: 0 }).disc).total || 0 }); tot += +soChargesCalc(o).total || 0 } catch { tot = 0 }
  return Math.round(tot * 100) / 100
}
export const lineQty = (o: SaleOrder) => (o.items || []).filter(it => it.diameter || it.qty).reduce((a, it) => a + (parseFloat(String(it.qty || '').replace(',', '.')) || 0), 0)
export const lineCount = (o: SaleOrder) => (o.items || []).filter(it => it.diameter || it.qty).length

export interface ListMaps { aw: Map<string, { posted: number; open: number }>; paid: Map<string, number>; pm: Map<string, { ship: string; inv: string }> }
export function buildMaps(): ListMaps {
  const aw = new Map<string, { posted: number; open: number }>(), pm = new Map<string, { ship: string; inv: string }>(), paid = new Map<string, number>()
  S.docs.forEach(s => {
    const id = String(s.saleOrderId || ''); if (!id) return
    const w = (s.items || []).reduce((a, it) => a + (Number(it.actualWeight) || 0), 0)
    const e = aw.get(id) || { posted: 0, open: 0 }; if (s.posted) e.posted += w; else e.open += w; aw.set(id, e)
    const p = pm.get(id) || { ship: '', inv: '' }; const no = String(s.policyNo || '')
    if (s.docKind === 'sales') { if (no && !p.inv) p.inv = no } else if (no && !p.ship) p.ship = no
    pm.set(id, p)
  })
  const byId = new Map<string, SaleOrder>(), byNo = new Map<string, SaleOrder>()
  S.orders.forEach(o => { byId.set(String(o.id), o); byNo.set(soKey(o.orderNo), o) })
  S.collections.forEach(e => {
    if (e.status === 'returned') return
    ;(e.allocations || []).forEach((al: any) => {
      if (!((+al.amount || 0) > 0)) return
      let o: SaleOrder | null | undefined = null
      if (al.orderId != null) o = byId.get(String(al.orderId)) || byNo.get(soKey(al.orderId))
      if (!o && al.orderNo != null) o = byNo.get(soKey(al.orderNo))
      if (!o) return
      paid.set(String(o.id), (paid.get(String(o.id)) || 0) + (+al.amount || 0))
    })
  })
  return { aw, paid, pm }
}
export interface PipeStep { k: string; t: string; ic: string; done: boolean; blocked?: boolean; sub?: string }
export function pipeSteps(o: SaleOrder, M: ListMaps, saved: boolean, editor = false): PipeStep[] {
  const p = M.pm.get(String(o.id)) || { ship: '', inv: '' }
  // gzPipeMini: نفس القديم بالظبط — الإجمالي من grandTotal/total المحفوظ، مش من solOrderValue
  const tot = +(o.grandTotal || o.total || 0), pd = M.paid.get(String(o.id)) || 0
  let appr = ''; try { appr = soApprStatus(o) || '' } catch { }
  // شاشة الأمر في القديم (gzDealPipeline): الحالة من appr.status بس، ولو مفيش يبقى مقفول = معتمد
  if (editor) appr = (o as any).appr && (o as any).appr.status || (o.closed ? 'approved' : '')
  const pct = tot > 0 ? Math.round(pd / tot * 100) : 0
  return [
    { k: 'q', t: 'عرض سعر', ic: 'quote', done: !!o.quoteNo, sub: o.quoteNo ? '#' + o.quoteNo : '' },
    { k: 'o', t: 'أمر بيع', ic: 'receipt', done: !!o.orderNo, sub: o.orderNo ? '#' + o.orderNo : '' },
    { k: 'a', t: 'اعتماد', ic: 'appr', done: appr === 'approved', blocked: appr === 'rejected', sub: editor ? (({ approved: 'معتمد', pending: 'بانتظار الاعتماد', rejected: 'مرفوض', draft: 'مسودة' } as Record<string, string>)[appr] || appr || '') : '' },
    { k: 's', t: 'بوليصة', ic: 'truck', done: !!p.ship, sub: p.ship ? '#' + p.ship : '' },
    { k: 'i', t: 'فاتورة', ic: 'invoice', done: !!(p.inv || o.invoiceNo), sub: p.inv ? '#' + p.inv : '' },
    { k: 'c', t: 'محصّل', ic: 'coin', done: pct >= 100, sub: pct + '%' },
  ]
}
export function pipeCur(st: PipeStep[]) { for (let i = 0; i < st.length; i++) if (st[i].blocked || !st[i].done) return i; return -1 }

// cust و rep زيادة على القديم (ملف المواصفات طالبهم)
export interface ListFilter { q: string; status: string; from: string; to: string; cust: string; rep: string; sk: string; sd: 'asc' | 'desc' }
export const emptyFilter: ListFilter = { q: '', status: '', from: '', to: '', cust: '', rep: '', sk: '', sd: 'desc' }
const TEXT: Record<string, number> = { no: 0, date: 0, cust: 1, sup: 1, rep: 1, st: 1 }
export const nextSort = (f: ListFilter, k: string): Pick<ListFilter, 'sk' | 'sd'> => (f.sk === k ? { sk: k, sd: f.sd === 'asc' ? 'desc' : 'asc' } : { sk: k, sd: TEXT[k] ? 'asc' : 'desc' })
const cmp = (a: any, b: any) => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a ?? '').localeCompare(String(b ?? ''), 'ar', { numeric: true, sensitivity: 'base' }))
export function filterRows(f: ListFilter, M: ListMaps) {
  const q = f.q.trim().toLowerCase()
  let rows = S.orders.filter(o => {
    if (!custDocOk(o.customer)) return false
    if (q && ![o.orderNo, o.customer, o.supplier, o.rep, o.address, o.date].some(v => String(v || '').toLowerCase().includes(q))) return false
    if (f.status === 'open' && o.closed) return false
    if (f.status === 'closed' && !o.closed) return false
    if (f.status === 'pending' && soApprStatus(o) !== 'pending') return false
    const d = String(o.date || '').slice(0, 10)
    if (f.from && (!d || d < f.from)) return false
    if (f.to && (!d || d > f.to)) return false
    if (f.cust && (o.customer || '') !== f.cust) return false
    if (f.rep && (o.rep || '') !== f.rep) return false
    return true
  }).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.orderNo).localeCompare(String(a.orderNo), undefined, { numeric: true }))
  if (f.sk) {
    const val = (o: SaleOrder) => (solCanValue() ? solOrderValue(o) : 0), paid = (o: SaleOrder) => M.paid.get(String(o.id)) || 0
    const g: Record<string, (o: SaleOrder) => any> = {
      no: o => { const n = parseFloat(String(o.orderNo || '').replace(/[^\d.]/g, '')); return isFinite(n) ? n : String(o.orderNo || '') },
      date: o => String(o.date || ''), cust: o => o.customer || '', sup: o => String(o.supplier || ''), rep: o => String(o.rep || ''),
      items: lineCount, qty: lineQty, st: o => (o.closed ? 'مقفول' : 'مفتوح'),
      aw: o => (M.aw.get(String(o.id)) || { posted: 0 }).posted, val, paid, rem: o => Math.max(0, val(o) - paid(o)),
    }
    const fn = g[f.sk] || (() => 0), dir = f.sd === 'asc' ? 1 : -1
    rows = rows.slice().sort((a, b) => cmp(fn(a), fn(b)) * dir || String(b.orderNo).localeCompare(String(a.orderNo), undefined, { numeric: true }))
  }
  return rows
}
/** جدول التصدير والطباعة (نفس أعمدة tableHtml في البرنامج القديم) */
export function listTableHtml(rows: SaleOrder[], M: ListMaps) {
  const cv = solCanValue(), e = escapeHtml; let tq = 0, tw = 0, tv = 0, tp = 0
  const head = '<tr><th>رقم الأمر</th><th>التاريخ</th><th>العميل</th><th>المورد</th><th>المندوب</th><th>الأصناف</th><th>الكمية</th><th>الوزن الفعلي</th>' + (cv ? '<th>قيمة الأمر</th><th>المحصّل</th><th>الباقي</th>' : '') + '<th>الحالة</th></tr>'
  const body = rows.map(o => {
    const q = lineQty(o), w = (M.aw.get(String(o.id)) || { posted: 0 }).posted, v = cv ? solOrderValue(o) : 0, p = cv ? M.paid.get(String(o.id)) || 0 : 0
    tq += q; tw += w; tv += v; tp += p
    return '<tr><td>' + e(o.orderNo) + '</td><td>' + e(dmy(o.date)) + '</td><td>' + e(o.customer || '') + '</td><td>' + e(o.supplier || '') + '</td><td>' + e(o.rep || '') + '</td><td>' + lineCount(o) + '</td><td>' + fmt(q) + '</td><td>' + (w ? fmt(w, 3) : '') + '</td>' + (cv ? '<td>' + fmt(v) + '</td><td>' + fmt(p) + '</td><td>' + fmt(Math.max(0, v - p)) + '</td>' : '') + '<td>' + (o.closed ? 'مقفول' : 'مفتوح') + '</td></tr>'
  }).join('')
  const foot = '<tr><th colspan="6">الإجمالي (' + rows.length + ' أمر)</th><th>' + fmt(tq) + '</th><th>' + fmt(r2(tw), 3) + '</th>' + (cv ? '<th>' + fmt(tv) + '</th><th>' + fmt(tp) + '</th><th>' + fmt(Math.max(0, tv - tp)) + '</th>' : '') + '<th></th></tr>'
  return '<table border="1" cellspacing="0" cellpadding="4"><thead>' + head + '</thead><tbody>' + body + '</tbody><tfoot>' + foot + '</tfoot></table>'
}
export function listPrintDoc(rows: SaleOrder[], M: ListMaps, filters: string) {
  const fonts = new URL('fonts/fonts.css', document.baseURI).href
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><link rel="stylesheet" href="${fonts}"><style>
  @page{size:A4 landscape;margin:10mm}body{font-family:Cairo,sans-serif;margin:0;padding:18px;color:#1a1f2b}
  .h{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #d4a62a;padding-bottom:8px;margin-bottom:10px}
  .h b{font-size:20px;color:#0f2545}.h small{color:#5b6472;font-weight:700}
  table{width:100%;border-collapse:collapse;font-size:11px}th{background:#0f2545;color:#fff;padding:6px 4px}td{padding:5px 4px;text-align:center;border:1px solid #e3e6ea}
  tbody tr:nth-child(even) td{background:#f7f8fa}tfoot th{background:#fbf3dc;color:#1a1406}</style></head><body>
  <div class="h"><div><b>قايمة أوامر البيع</b><br><small>SALE ORDERS — ${rows.length} أمر</small></div><small>${escapeHtml(S.company ? S.company.name : '')}<br>${escapeHtml(filters)}</small></div>
  ${listTableHtml(rows, M)}</body></html>`
}
export function downloadXls(rows: SaleOrder[], M: ListMaps) {
  const html = '<html dir="rtl"><head><meta charset="utf-8"></head><body>' + listTableHtml(rows, M) + '</body></html>'
  const blob = new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel' })
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'أوامر_البيع_' + new Date().toISOString().slice(0, 10) + '.xls'
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 500)
}

/** soListApprCells — اعتماد المبيعات واعتماد الحسابات (نفس الكلمات والألوان) */
export const APPR_L: Record<string, string> = { approved: 'معتمد', pending: 'بانتظار', rejected: 'مرفوض' }
export const apprTone = (v: string) => (v === 'approved' ? 'ok' : v === 'rejected' ? 'bad' : 'warn') as 'ok' | 'bad' | 'warn'
export function apprCells(o: SaleOrder): { sales: string; acct: string } | null {
  let sa = 'none', ac = 'none'
  try { sa = soApprStatus(o); ac = sa === 'none' ? 'none' : acctStatus(o) } catch { }
  return sa === 'none' ? null : { sales: sa, acct: ac }
}
/** soListStatus */
export const listStatus = (o: SaleOrder) => (o.closed ? 'مقفول' : 'مفتوح')
/** partyWithCode('customers', name) */
export function partyWithCode(name: string) { const x = S.customers.find(p => p && p.name === name); return x && x.code ? `${x.code} — ${name}` : name || '' }
/** solDmy */
export function solDmy(s: unknown) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? m[3] + '/' + m[2] + '/' + m[1] : String(s || '') }
