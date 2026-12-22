import { S, SaleOrder } from './store'
import { r2, soPriceNum, soKey } from '../format'
import { uomLineShown, iuDefaultQtyToBase, iuBaseUnitName, soDispUnit } from './uom'
import { soPricingAllowed } from './perm'
// الحسابات — منقولة حرفيًا (soLineCalc / soDiscCalc / soChargesCalc / soComputeRemaining)
export function settingsVatPct() { const v = (S.settings || {}).tax; if (v == null || v === '') return 14; const n = +v; return isFinite(n) && n >= 0 ? n : 14 }
export const soDiscType = (t: unknown) => (t === 'amt' ? 'amt' : 'pct')
export function customerHasDiscount1Pct(name: string) { const p = S.customers.find(x => x.name === name); return !!(p && p.applyDiscount1Pct) }
export function soPricingOn(d: SaleOrder | null | undefined) {
  if (!d || !soPricingAllowed()) return false
  if (d.showPricing !== undefined && d.showPricing !== null) return !!d.showPricing
  return (d.items || []).some(it => (parseFloat(String(it.unitPrice == null ? '' : it.unitPrice).replace(',', '.')) || 0) > 0)
}
export interface LineCalc { subtotal: number; tax: number; discount: number; total: number; buyTotal: number; tradeDiscount: number; grossBefore: number }
export function soLineCalc(d: SaleOrder, it: any, td?: number): LineCalc {
  const vat = Math.max(0, settingsVatPct()), q = soPriceNum(uomLineShown(it.diameter, it)), p = soPriceNum(it.unitPrice)
  const G = r2(q * p), B = r2(G / (1 + vat / 100))
  const tradeDiscount = Math.min(Math.max(+(td as number) || 0, 0), B)
  const subtotal = r2(B - tradeDiscount)
  const tax = tradeDiscount > 0 ? r2(subtotal * vat / 100) : r2(G - B)
  const discount = customerHasDiscount1Pct(d && d.customer) ? r2(subtotal / 100) : 0
  return { subtotal, tax, discount, total: r2(subtotal + tax - discount), buyTotal: 0, tradeDiscount, grossBefore: B }
}
export function soDiscCalc(d: SaleOrder) {
  const items = (d && d.items) || [], on = !!(d && soPricingOn(d))
  const vk = 1 + Math.max(0, settingsVatPct()) / 100
  const lines = items.map(it => { const q = soPriceNum(uomLineShown(it.diameter, it)), p = soPriceNum(it.unitPrice); return { gross: r2(q * p / vk), disc: 0 } })
  const G = r2(lines.reduce((t, l) => t + l.gross, 0)); let err = ''
  if (on) {
    items.forEach((it, i) => {
      const l = lines[i]; if (!(l.gross > 0)) return
      const t = soDiscType(it.discType), v = soPriceNum(it.discVal)
      if (v < 0) { err = err || 'الخصم لا يمكن أن يكون أقل من صفر (صنف ' + (i + 1) + ')'; return }
      if (t === 'pct' && v > 100) { err = err || 'نسبة الخصم لا يمكن أن تزيد عن 100% (صنف ' + (i + 1) + ')'; return }
      const x = t === 'pct' ? r2(l.gross * v / 100) : r2(v)
      if (x > l.gross + .005) err = err || 'الخصم أكبر من قيمة الصنف رقم ' + (i + 1)
      l.disc = Math.min(Math.max(x, 0), l.gross)
    })
    const base = lines.map(l => l.gross - l.disc), R = r2(base.reduce((t, x) => t + x, 0))
    const t = soDiscType(d.invDiscType), v = soPriceNum(d.invDiscVal)
    if (v < 0) err = err || 'الخصم لا يمكن أن يكون أقل من صفر'
    else if (v > 0 && R > 0) {
      if (t === 'pct' && v > 100) err = err || 'نسبة الخصم لا يمكن أن تزيد عن 100%'
      else {
        let tot = t === 'pct' ? r2(R * v / 100) : r2(v)
        if (tot > R + .005) err = err || 'خصم الفاتورة أكبر من القيمة بعد خصم الأصناف'
        tot = Math.min(Math.max(tot, 0), R)
        let given = 0, last = -1
        lines.forEach((l, i) => { if (base[i] > 0) { const x = r2(tot * base[i] / R); l.disc += x; given += x; last = i } })
        if (last >= 0) lines[last].disc = Math.min(lines[last].gross, Math.max(0, r2(lines[last].disc + (tot - given))))
      }
    }
  }
  return { mode: on ? 'both' : 'none', lines, gross: G, disc: r2(lines.reduce((t, l) => t + l.disc, 0)), err }
}
export function soChargesCalc(d: SaleOrder) {
  const z = { sub: 0, tax: 0, total: 0 }; if (!d || !soPricingOn(d)) return z
  const v = Math.max(0, settingsVatPct()); let sub = 0, tax = 0
  ;(d.charges || []).forEach(c => { const a = Math.max(0, soPriceNum(c.amount)); if (!(a > 0)) return; sub += a; tax += c.vat === false ? 0 : r2(a * v / 100) })
  sub = r2(sub); tax = r2(tax); return { sub, tax, total: r2(sub + tax) }
}
/** إجماليات الشاشة (نفس soUpdateTotal: مجموع السطور + الخدمات) */
export function soTotals(d: SaleOrder) {
  const DC = soDiscCalc(d), on = soPricingOn(d); let qty: Record<string, number> = {}
  let sub = 0, tax = 0, dis = 0, tot = 0, td = 0
  ;(d.items || []).forEach((it, i) => {
    const q = soPriceNum(uomLineShown(it.diameter, it)); const u = (it.diameter && unitNameOf(it)) || ''
    if (q) qty[u] = (qty[u] || 0) + q
    if (on) { const c = soLineCalc(d, it, DC.lines[i] ? DC.lines[i].disc : 0); sub += c.subtotal; tax += c.tax; dis += c.discount; tot += c.total; td += c.tradeDiscount }
  })
  const ch = soChargesCalc(d)
  return { qty, on, sub: r2(sub + ch.sub), tax: r2(tax + ch.tax), dis: r2(dis), td: r2(td), total: r2(tot + ch.total), err: DC.err }
}
import { soPrintUnit } from './uom'
function unitNameOf(it: any) { return soPrintUnit(it) }

export function soComputeRemaining(so: SaleOrder, excludeId?: string) {
  const planned: Record<string, number> = {}, used: Record<string, number> = {}, units: Record<string, string> = {}
  ;(so.items || []).forEach(it => {
    const key = `${it.diameter}|${it.type}`; const raw = parseFloat(String(it.qty).replace(',', '.')); if (!Number.isFinite(raw)) return
    planned[key] = (planned[key] || 0) + iuDefaultQtyToBase(it.diameter, raw); units[key] = iuBaseUnitName(it.diameter) || ''
  })
  const linked = S.docs.filter(s => String(s.saleOrderId) === String(so.id) && String(s.id) !== String(excludeId || ''))
  linked.forEach(s => (s.items || []).forEach(it => {
    const key = `${it.diameter}|${it.type}`; const raw = parseFloat(String(it.actualWeight ?? 0).replace(',', '.')); if (!Number.isFinite(raw)) return
    used[key] = (used[key] || 0) + iuDefaultQtyToBase(it.diameter, raw); units[key] = iuBaseUnitName(it.diameter) || units[key] || ''
  }))
  S.docs.filter(s => s.posted && s.isReturn && String(s.id) !== String(excludeId || '')).forEach(s => {
    const orig = S.docs.find(x => x.posted && String(x.id) === String(s.returnOf)); if (!orig) return
    if (String(orig.saleOrderId || '') !== String(so.id) && soKey(orig.saleOrderNo || '') !== soKey(so.orderNo || '')) return
    ;(s.items || []).forEach(it => {
      const key = `${it.diameter}|${it.type}`; const raw = parseFloat(String(it.actualWeight ?? 0).replace(',', '.')); if (!Number.isFinite(raw)) return
      used[key] = (used[key] || 0) - iuDefaultQtyToBase(it.diameter, raw); units[key] = iuBaseUnitName(it.diameter) || units[key] || ''
    })
  })
  const remaining: Record<string, number> = {}, totalsByUnit: Record<string, { planned: number; used: number; remaining: number }> = {}
  new Set([...Object.keys(planned), ...Object.keys(used)]).forEach(k => {
    remaining[k] = Math.round(((planned[k] || 0) - (used[k] || 0)) * 1e6) / 1e6
    const du = soDispUnit(k.split('|')[0]), u = du.name || units[k] || '', m = du.mul > 0 ? du.mul : 1
    if (!totalsByUnit[u]) totalsByUnit[u] = { planned: 0, used: 0, remaining: 0 }
    totalsByUnit[u].planned += (planned[k] || 0) * m; totalsByUnit[u].used += (used[k] || 0) * m; totalsByUnit[u].remaining += (remaining[k] || 0) * m
  })
  Object.values(totalsByUnit).forEach(x => { x.planned = Math.round(x.planned * 1e6) / 1e6; x.used = Math.round(x.used * 1e6) / 1e6; x.remaining = Math.round(x.remaining * 1e6) / 1e6 })
  return { planned, used, remaining, totalsByUnit, units, linkedCount: linked.length }
}
export const soHasRemaining = (r: any) => !!(r && Object.values(r.remaining || {}).some(v => Number(v) > 5e-4))
export function soUnitSummary(r: any, field: 'planned' | 'used' | 'remaining') {
  const rows = Object.entries(r && r.totalsByUnit || {}).map(([unit, v]: any) => ({ unit, qty: Number(v[field] || 0) })).filter(x => Math.abs(x.qty) > 1e-6)
  return rows.length ? rows.map(x => `${x.qty.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 3 })} ${x.unit || '(وحدة غير معرفة)'}`).join(' + ') : '0'
}
import { uomResolve, iuFactorToBase, iuUnitName, uomLineName } from './uom'
/** soUpdateTotal: نص إجمالي الكمية على الشاشة ("46 طن") */
export function soQtyText(d: SaleOrder): { text: string; multi: boolean } {
  const totals = new Map<string, number>(), fam = new Map<string, { unit: string; base: number; f: number }>()
  ;(d.items || []).forEach(it => {
    const shown = parseFloat(String(uomLineShown(it.diameter, it) || 0).replace(',', '.')); if (!Number.isFinite(shown)) return
    let done = false
    try {
      const e: any = it.diameter ? uomResolve(it.diameter, it) : null, bn = e ? iuBaseUnitName(it.diameter) : ''
      if (e && bn) { const f = Number(iuFactorToBase(it.diameter, e.unitNo)); if (f > 0) { let g = fam.get(bn); if (!g) { g = { unit: iuUnitName(e.unitNo) || bn, base: 0, f }; fam.set(bn, g) } g.base += shown * f; done = true } }
    } catch { }
    if (!done) { const unit = uomLineName(it.diameter, it) || 'وحدة'; totals.set(unit, (totals.get(unit) || 0) + shown) }
  })
  fam.forEach(g => { totals.set(g.unit, (totals.get(g.unit) || 0) + g.base / g.f) })
  const parts = [...totals.entries()].filter(([, v]) => v > 0).map(([u, v]) => `${Math.round(v * 1e3) / 1e3} ${u}`)
  return { text: parts.length ? parts.join('، ') : '0', multi: parts.length > 1 }
}
