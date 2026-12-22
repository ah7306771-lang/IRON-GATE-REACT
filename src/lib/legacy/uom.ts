import { S } from './store'
import { uomRound } from '../format'
// وحدات القياس — منقولة حرفيًا من iu*/uom* في البرنامج القديم
type E = { unitNo: any; factor: any; base?: boolean; used?: boolean }
export const unitsList = (): { no: any; name: string }[] => (S.settings && Array.isArray(S.settings.units) ? S.settings.units : [])
export function iuOf(item: string): E[] { const st = S.settings && S.settings.itemUnits; const a = st && typeof st === 'object' ? st[item] : null; return Array.isArray(a) ? a : [] }
export function iuUnitName(no: any) { const u = unitsList().find(x => String(x.no) === String(no)); return u ? u.name : '' }
export function iuBase(item: string) { return iuOf(item).find(x => x.base) || null }
export function iuBaseUnitName(item: string) { const b = iuBase(item); return b ? iuUnitName(b.unitNo) : '' }
export function iuDefaultEntry(item: string) { const a = iuOf(item); return a.find(x => x.used) || a.find(x => x.base) || a[0] || null }
export function iuDefaultUnitName(item: string) { const e = iuDefaultEntry(item); return e ? iuUnitName(e.unitNo) : '' }
export function iuEntry(item: string, unitNo?: any) { const a = iuOf(item); return unitNo !== undefined && unitNo !== null && unitNo !== '' ? a.find(x => String(x.unitNo) === String(unitNo)) || null : iuDefaultEntry(item) }
export function iuFactorToBase(item: string, unitNo?: any) { const b = iuBase(item), e = iuEntry(item, unitNo); if (!b || !e) return 1; const bf = Number(b.factor), ef = Number(e.factor); return Number.isFinite(bf) && Number.isFinite(ef) && bf > 0 && ef > 0 ? ef / bf : 1 }
export function iuConvertQty(item: string, qty: any, from?: any, to?: any) { const v = Number(qty); if (!Number.isFinite(v)) return 0; const f = iuFactorToBase(item, from), t = iuFactorToBase(item, to); return t > 0 ? v * f / t : v }
export function iuToBaseQty(item: string, qty: any, unitNo?: any) { return iuConvertQty(item, qty, unitNo, iuBase(item)?.unitNo) }
export function iuDefaultQtyToBase(item: string, qty: any) { const d = iuDefaultEntry(item); return iuToBaseQty(item, qty, d ? d.unitNo : undefined) }
export function iuFactorToDefaultUnit(item: string, ent: any) { const d = iuDefaultEntry(item), f = Number(ent && ent.factor), df = Number(d && d.factor); return Number.isFinite(f) && Number.isFinite(df) && df > 0 ? f / df : 1 }
export function uomEntries(item: string) { return iuOf(item).filter(e => e.used !== false && iuUnitName(e.unitNo)) }
export function uomDefault(item: string) { const a = uomEntries(item); return a.find(e => e.used && !e.base) || a.find(e => e.used) || a.find(e => e.base) || a[0] || null }
export function uomResolve(item: string, it: any) { const no = it && it.unitNo; if (no !== undefined && no !== null && no !== '') { const e = iuOf(item).find(x => String(x.unitNo) === String(no)); if (e) return e } return uomDefault(item) }
export function uomFactorToDefaultUnit(item: string, it: any) { const e = uomResolve(item, it); return e ? iuFactorToDefaultUnit(item, e) || 1 : 1 }
export function uomLineName(item: string, it: any) { const e = item ? uomResolve(item, it) : null; return e ? iuUnitName(e.unitNo) : iuDefaultUnitName(item) || '' }
export function uomLineShown(item: string, it: any) {
  if (!item || !uomEntries(item).length) return it.qty
  if (it.unitNo !== undefined && it.unitNo !== '' && it.unitQty !== undefined && it.unitQty !== '') return it.unitQty
  const q = parseFloat(String(it.qty).replace(',', '.')); if (!(q >= 0) || it.qty === '') return it.qty
  return String(uomRound(q / uomFactorToDefaultUnit(item, it), 4))
}
export function uomSetQty(it: any, item: string, v: string) {
  if (!item || !uomEntries(item).length) { it.qty = v; delete it.unitQty; return }
  it.unitQty = v; const n = parseFloat(String(v).replace(',', '.'))
  it.qty = v === '' || isNaN(n) ? '' : String(uomRound(n * uomFactorToDefaultUnit(item, it), 6))
}
export function uomApplyDefault(it: any, item: string, noQty?: boolean) {
  const d = item ? uomDefault(item) : null; if (!d) { delete it.unitNo; delete it.unitQty; return }
  it.unitNo = d.unitNo; if (noQty) return
  const q = parseFloat(String(it.qty).replace(',', '.'))
  if (q >= 0 && it.qty !== '') it.unitQty = String(uomRound(q / uomFactorToDefaultUnit(item, it), 4)); else it.unitQty = ''
}
export function uomChangeUnit(it: any, item: string, no: any) {
  it.unitNo = no; const q = parseFloat(String(it.qty).replace(',', '.'))
  it.unitQty = q >= 0 && it.qty !== '' ? String(uomRound(q / uomFactorToDefaultUnit(item, it), 4)) : ''
}
export function policyUsedUnitNo(item: string) { try { if (!item) return ''; const e = uomEntries(item).find(x => x.used === true && !x.base); return e ? String(e.unitNo) : '' } catch { return '' } }
export function soDispUnit(dia: string) {
  try {
    const b = iuBase(dia), no = policyUsedUnitNo(dia), ent = no ? iuOf(dia).find(e => String(e.unitNo) === String(no)) : null
    if (ent && iuUnitName(ent.unitNo)) return { no: ent.unitNo, name: iuUnitName(ent.unitNo), mul: iuConvertQty(dia, 1, b ? b.unitNo : undefined, ent.unitNo) }
    return { no: b ? b.unitNo : '', name: iuBaseUnitName(dia) || '', mul: 1 }
  } catch { return { no: '', name: '', mul: 1 } }
}
export function soPrintQty(it: any) { try { const v = uomLineShown(it.diameter, it); return v === undefined || v === null || v === '' ? (it.qty == null ? '' : it.qty) : v } catch { return it.qty == null ? '' : it.qty } }
export function soPrintUnit(it: any) { try { return uomLineName(it.diameter, it) || it.unitName || '' } catch { return it.unitName || '' } }
