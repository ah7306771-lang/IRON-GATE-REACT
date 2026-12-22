import { S } from './store'
// الصلاحيات — منقولة من can / showSell / scopeKeys في البرنامج القديم
export function can(scr: string, act?: string): boolean {
  const u = S.user; if (!u || u.active === false) return false
  if (u.role === 'admin') return true
  const s = u.perms && u.perms.screens && u.perms.screens[scr]
  if (!s || !s.view) return false
  if (act === 'export' && s.export === undefined) return s.print === true
  if (act === 'unpost' && s.unpost === undefined) return s.post === true
  return !act || act === 'view' ? true : s[act] === true
}
export function showSell(scr: string): boolean {
  const u = S.user; if (!u) return false; if (u.role === 'admin') return true
  return !(u.perms && u.perms.hide && u.perms.hide[scr] && u.perms.hide[scr].sell)
}
export const soPricingAllowed = () => !!showSell('shipments')

function supScope(): Set<string> | null {
  const u = S.user; if (!u || u.role === 'admin') return null
  const sc = u.perms && u.perms.supScope; if (!sc || sc.mode !== 'selected') return null
  const st = S.settings || {}; const set = new Set<string>((sc.names || []).map(String))
  const ex = st.supExtra && st.supExtra[u.no]; if (Array.isArray(ex)) ex.forEach((n: any) => set.add(String(n)))
  const rn = st.supRenamed; if (rn) [...set].forEach(n => { let c = n, g = 0; while (rn[c] && g++ < 10) { c = String(rn[c]); set.add(c) } })
  return set
}
export function scopeKeys(kind: string): Set<string> | null {
  if (kind === 'suppliers') return supScope()
  const u = S.user; if (!u || u.role === 'admin') return null
  const sc = u.perms && u.perms.scopes && u.perms.scopes[kind]; if (!sc || sc.mode !== 'selected') return null
  const st = S.settings || {}
  const ex = st.scopeExtra && st.scopeExtra[kind] && st.scopeExtra[kind][u.no], rn = st.scopeRenamed && st.scopeRenamed[kind]
  const set = new Set<string>((sc.keys || []).map(String))
  if (Array.isArray(ex)) ex.forEach((n: any) => set.add(String(n)))
  if (rn) [...set].forEach(n => { let c = n, g = 0; while (rn[c] && g++ < 10) { c = String(rn[c]); set.add(c) } })
  return set
}
export const scopeOk = (kind: string, key: unknown) => { const sc = scopeKeys(kind); return !sc || sc.has(String(key ?? '')) }
export const custOk = (n: string) => scopeOk('customers', n)
export const custDocOk = (n: string) => { const sc = scopeKeys('customers'); return !sc || !n || sc.has(String(n)) }
export const supOk = (n: string) => { const sc = supScope(); return !sc || sc.has(String(n || '')) }
export const repOk = (c: string) => scopeOk('salesReps', c)
export const deptOk = (c: string) => scopeOk('salesDepts', c)
export const itemOk = (n: string) => scopeOk('items', n)
export function whOk(id: unknown): boolean {
  const sc = scopeKeys('warehouses'); if (!sc) return true
  let x = String(id ?? ''), g = 0
  while (x && g++ < 20) { if (sc.has(x)) return true; const w = S.warehouses.find(y => String(y.id) === x); x = w && w.parentId ? String(w.parentId) : '' }
  return false
}
export function srFind(code: string) { return S.reps.find(r => String(r.code) === String(code)) || null }
export function sdName(code: string) { const d = S.depts.find(x => String(x.code) === String(code)); return d ? d.name : '' }
export function srScoped() {
  const sd = scopeKeys('salesDepts'), sr = scopeKeys('salesReps')
  return sd || sr ? S.reps.filter(r => (!sr || repOk(r.code)) && (!sd || !r.deptCode || deptOk(r.deptCode))) : S.reps
}
export function sdScoped() { return scopeKeys('salesDepts') ? S.depts.filter(d => deptOk(d.code)) : S.depts }
/** scopeSaveViolation: نفس رسائل البرنامج القديم */
export function scopeSaveViolation(o: any): string {
  const u = S.user; if (!u || u.role === 'admin' || !o) return ''
  if (o.customer && !custOk(o.customer)) return 'العميل «' + o.customer + '» خارج نطاق صلاحياتك'
  if (o.supplier && !supOk(o.supplier)) return 'المورد «' + o.supplier + '» خارج نطاق صلاحياتك'
  if (o.repCode && !repOk(o.repCode)) return 'المندوب «' + (o.repName || o.repCode) + '» خارج نطاق صلاحياتك'
  { let dc = o.deptCode; if (!dc && o.repCode) { const rp = srFind(o.repCode); dc = rp && rp.deptCode } if (dc && !deptOk(dc)) return 'قسم المبيعات «' + (sdName(dc) || dc) + '» خارج نطاق صلاحياتك' }
  if (o.warehouseId && !whOk(o.warehouseId)) { const w = S.warehouses.find(y => String(y.id) === String(o.warehouseId)); return 'المخزن «' + (w ? w.name || w.code : o.warehouseId) + '» خارج نطاق صلاحياتك' }
  if (Array.isArray(o.itemNames)) { const known = S.diameters.map(d => d.name); for (const n of o.itemNames) { if (n && known.includes(n) && !itemOk(n)) return 'الصنف «' + n + '» خارج نطاق صلاحياتك' } }
  return ''
}
export function whLeafList() {
  return S.warehouses.filter(w => !S.warehouses.some(k => String(k.parentId || '') === String(w.id)) && whOk(w.id))
}
export function whDefaultId() {
  const c = String(S.settings && S.settings.defaultWarehouse || '').trim(); if (!c) return ''
  const w = S.warehouses.find(x => String(x.code) === c); return w ? String(w.id) : ''
}
