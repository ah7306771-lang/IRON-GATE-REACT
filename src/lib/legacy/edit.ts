import { S, SaleOrder, SoItem } from './store'
import { srFind } from './perm'
import { uomSetQty, uomApplyDefault, uomChangeUnit, uomFactorToDefaultUnit } from './uom'
import { soValidate, soApprCfg, soApprStatus } from './rules'
import { orderLastDate, orderTermsFor, termsBlank, sameTerms, termsFromOrder, orderHasCollections, packSO } from './data'
import { clone, soKey, todayIso, uomRound } from '../format'
// تعديل أمر البيع — منقول من البرنامج القديم (soDefault / soAddItem / soPickItem / soSetUnit / soSave …).
// كل الدوال هنا بتغيّر نسخة الأمر اللي على الشاشة بس. الكتابة على قاعدة البيانات في ملف تاني (save.ts).

const rid6 = () => Math.random().toString(36).slice(2, 8)
export const blankItem = (): SoItem => ({ id: 'it-' + rid6(), group: '', diameter: '', qty: '', unitPrice: '', spec: 'B500DWR', type: '', notes: '' })

/** soDefault */
export function soDefault(): SaleOrder {
  return {
    id: 'SO-' + Date.now() + '-' + Math.floor(Math.random() * 1000), orderNo: String(S.soNextNum || 1).padStart(4, '0'), date: todayIso(),
    customer: '', supplier: '', attention: '', address: '', warehouseId: '', contactName: '', contactPhone: '', rep: '', notes: '',
    items: [blankItem()], allowOverDelivery: true, closed: false, closedAt: null, closeReason: '',
  }
}
/** نفس شرط القديم: أمر جديد فيه بيانات متحفظتش */
export const draftDirty = (d: SaleOrder | null) => !!(d && (d.customer || d.supplier || (d.items || []).some(it => it.diameter || it.qty)))

/** الأصناف بتاعة تصنيف (igItemsOf) */
export const itemsOfGroup = (gid: string) => S.diameters.filter(x => (S.itemGroups.some(g => g.id === x.group) ? x.group : '') === (gid || ''))

type D = SaleOrder
export const ed = {
  addItem(d: D) { d.items.push(blankItem()) },
  delItem(d: D, i: number) { if (d.items.length <= 1) d.items = [blankItem()]; else d.items.splice(i, 1) },
  pickGroup(d: D, i: number, v: string) { const it = d.items[i]; if (!it) return; it.group = v; it.diameter = ''; it.unitNo = ''; it.unitName = ''; it.unitFactor = null; it.qty = '' },
  pickItem(d: D, i: number, v: string) { const it = d.items[i]; if (!it) return; it.diameter = v; uomApplyDefault(it, v) },
  setQty(d: D, i: number, v: string) { const it = d.items[i]; if (!it) return; uomSetQty(it, it.diameter, v) },
  setPrice(d: D, i: number, v: string) { const it = d.items[i]; if (it) it.unitPrice = v },
  setUnit(d: D, i: number, no: string) {
    const it = d.items[i]; if (!it) return
    const fOld = uomFactorToDefaultUnit(it.diameter, it); uomChangeUnit(it, it.diameter, no)
    const fNew = uomFactorToDefaultUnit(it.diameter, it), p = parseFloat(String(it.unitPrice == null ? '' : it.unitPrice).replace(',', '.'))
    if (Number.isFinite(p) && p > 0 && fOld > 0 && fNew > 0) it.unitPrice = String(uomRound(p * fNew / fOld, 6))
  },
  setItem(d: D, i: number, k: 'type' | 'spec' | 'notes', v: string) { const it = d.items[i]; if (it) it[k] = v },
  setItemDisc(d: D, i: number, v: string) { const it = d.items[i]; if (it) it.discVal = v },
  setItemDiscType(d: D, i: number, v: string) { const it = d.items[i]; if (it) it.discType = v === 'amt' ? 'amt' : 'pct' },
  setInvDisc(d: D, v: string) { d.invDiscVal = v },
  setInvDiscType(d: D, v: string) { d.invDiscType = v === 'amt' ? 'amt' : 'pct' },
  pricing(d: D, on: boolean) { d.showPricing = !!on },
  pickCustomer(d: D, name: string) {
    d.customer = name
    const p = S.customers.find(x => x.name === name)
    if (p) { if (!d.address && p.address) d.address = p.address; if (!d.contactName && p.contactPerson) d.contactName = p.contactPerson; if (!d.contactPhone && p.phone) d.contactPhone = p.phone }
  },
  repPick(d: D, code: string) { const r = srFind(code); d.repCode = r ? String(r.code) : ''; d.repName = r ? r.name : ''; d.deptCode = r ? r.deptCode || '' : '' },
  delivPick(d: D, code: string) { const r = srFind(code); d.deliveryRepCode = r ? String(r.code) : ''; d.rep = r ? r.name : '' },
  addCharge(d: D) { d.charges = d.charges || []; d.charges.push({ serviceCode: '', name: '', amount: '', vat: true }) },
  delCharge(d: D, i: number) { (d.charges || []).splice(i, 1) },
  setCharge(d: D, i: number, k: string, v: any) {
    const c = (d.charges || [])[i]; if (!c) return
    if (k === 'service') { const s = S.services.find(x => String(x.code) === String(v)); c.serviceCode = s ? s.code : ''; c.name = s ? s.name || '' : ''; return }
    ;(c as any)[k] = v
  },
  setTerm(d: D, k: 'cashPct' | 'installments' | 'periodDays', v: string) { d.terms = d.terms || { cashPct: '', installments: '', periodDays: '' }; d.terms[k] = v; d._termsEdited = true },
}

/** الشروط اللي بتظهر في خانات الدفع: لو اتعدّلت نعرض التعديل، غير كده من شروط الأمر */
export const termsShown = (d: D) => (d._termsEdited && d.terms ? d.terms : termsFromOrder(d.orderNo))

/** soTermsCheck */
export function soTermsCheck(d: D) {
  if (!d._termsEdited || !d.terms || termsBlank(d.terms)) return ''
  const t = d.terms, cp = t.cashPct === '' || t.cashPct == null ? NaN : +t.cashPct, n = parseInt(t.installments, 10) || 0, days = +t.periodDays || 0
  if (!Number.isFinite(cp) || cp < 0 || cp > 100) return 'نسبة النقدي لازم بين 0 و 100'
  if (cp < 100 && !(n >= 1)) return 'حدد عدد الأقساط (1 على الأقل)'
  if (days < 0) return 'فترة القسط غير صحيحة'
  if (orderHasCollections(d.orderNo) && !sameTerms(t, termsFromOrder(d.orderNo))) return 'لا يمكن تعديل شروط السداد — على الأمر تحصيلات مسجّلة'
  return ''
}

/** soApprLocked بتاع القديم: الأمر المحفوظ معتمد */
export function apprLocked(loadedId: string | null) { const o = loadedId ? S.orders.find(x => x.id === loadedId) : null; return !!(o && soApprStatus(o) === 'approved') }

export interface SavePlan {
  rec: SaleOrder
  heads: any[]; items: any[]
  terms: { key: string; value: any } | null
  counter: number | null
  notify?: boolean
  isNew: boolean
}
/** soSave لحد ما يجهّز الكتابة: نفس التحقق والترتيب، ويرجع بالظبط اللي هيتكتب */
export function buildSave(d0: D, loadedId: string | null): { err: string } | { err: ''; plan: SavePlan } {
  if (apprLocked(loadedId)) return { err: 'الأمر معتمد ومقفول للتعديل — ألغِ الاعتماد أولًا لو محتاج تعدّل.' }
  const d = clone(d0)
  const err = soValidate(d, loadedId) || soTermsCheck(d); if (err) return { err }
  const rec: SaleOrder = clone(d)
  rec.items = (rec.items || []).filter(it => it.group || it.diameter || it.qty || it.type)
  const edited = !!rec._termsEdited, t0 = rec.terms
  delete rec._termsEdited; delete rec.terms
  { const ld = orderLastDate(rec.orderNo); if (ld) rec.date = ld }
  let terms: SavePlan['terms'] = null
  if (edited && t0 && !termsBlank(t0)) {
    const k = soKey(rec.orderNo)
    if (k) {
      const cp = +t0.cashPct, n = cp < 100 ? parseInt(t0.installments, 10) || 0 : 0, days = +t0.periodDays || 0
      const nt = { cashPct: cp, installments: n, periodDays: days }, old = orderTermsFor(rec.orderNo); rec.terms = nt
      if (!(old && sameTerms(old, nt))) {
        const u = S.user, at = new Date().toISOString(), hist = ((old && old.history) || []).slice(-19)
        if (old) hist.push({ at: old.updatedAt || '', by: old.updatedBy || '', cashPct: old.cashPct, installments: old.installments, periodDays: old.periodDays })
        terms = { key: k, value: { ...nt, updatedAt: at, updatedBy: u ? u.name : '', history: hist } }
      }
    }
  }
  if (!rec.terms) { const tf = termsFromOrder(rec.orderNo); if (!termsBlank(tf) && tf.cashPct !== '') rec.terms = { cashPct: +tf.cashPct, installments: parseInt(tf.installments, 10) || 0, periodDays: +tf.periodDays || 0 } }
  rec.savedAt = new Date().toISOString()
  // soApprOnSave
  let notify = false
  if (soApprCfg().enabled) {
    const u = S.user, old = loadedId ? S.orders.find(x => x.id === loadedId) : null, base = old && old.appr
    const ent = (act: string, note: string) => ({ act, by: u ? u.no : '', name: u ? u.name : '', at: new Date().toISOString(), note })
    if (!base) { notify = true; delete rec.acct; rec.appr = { status: 'pending', level: 0, log: [ent('submit', old ? 'تعديل أمر قديم — أُرسل للاعتماد' : 'إنشاء — أُرسل للاعتماد')] } }
    else {
      rec.appr = clone(base)
      if (base.status !== 'pending' || base.level > 0) { notify = true; delete rec.acct; rec.appr.status = 'pending'; rec.appr.level = 0; rec.appr.log.push(ent('reset', base.status === 'approved' ? 'تعديل بعد الاعتماد — أُعيد للاعتماد' : 'أُعيد للاعتماد بعد التعديل')) }
    }
    if (rec.appr && rec.appr.status !== 'approved') delete rec.acct
  }
  if (!rec.createdBy && S.user) rec.createdBy = String(S.user.no)
  // soSave في القديم: لو الاعتماد مش مفعّل (أو الأمر معتمد) يبدأ التتبع تلقائيًا (igTrackAutoAdvanceOnApproval)
  if (!soApprCfg().enabled || (rec.appr && rec.appr.status === 'approved')) trackAutoAdvance(rec)
  const isNew = !loadedId
  if (!isNew) rec.id = loadedId as string
  const { row, items } = packSO(rec)
  const n = parseInt(rec.orderNo, 10)
  const counter = isNew && Number.isFinite(n) && n >= (S.soNextNum || 1) ? n + 1 : null
  return { err: '', plan: { rec, heads: [row], items, terms, counter, isNew, notify } }
}

/** igTrackAutoAdvanceOnApproval في القديم */
function trackAutoAdvance(order: any) {
  const t = order.tracking && typeof order.tracking === 'object' ? order.tracking : (order.tracking = { stage: -1, history: [], attachments: [], vehicle: {}, shipmentInfo: {}, token: '' })
  if (!Array.isArray(t.history)) t.history = []
  if (!Array.isArray(t.attachments)) t.attachments = Array.isArray(t.documents) ? t.documents : []
  if (!t.vehicle || typeof t.vehicle !== 'object') t.vehicle = {}
  if (!t.shipmentInfo || typeof t.shipmentInfo !== 'object') t.shipmentInfo = {}
  if (!t.vehicle.phone) t.vehicle.phone = t.vehicle.driverPhone || t.vehicle.mobile || t.driverPhone || ''
  if (!Number.isInteger(t.stage)) t.stage = -1
  const cur = Number.isFinite(+t.stage) ? +t.stage : -1
  if (cur >= 1) return
  const now = new Date().toISOString(), u = S.user, by = (u && u.no) || null, nm = (u && u.name) || ''
  if (cur < 0) t.history.push({ stage: 0, at: now, by, name: nm, note: 'بدء التتبع تلقائيًا بعد اعتماد أمر البيع', auto: true })
  t.history.push({ stage: 1, at: now, by, name: nm, note: 'جاري تجهيز الطلب تلقائيًا بعد الاعتماد', auto: true })
  t.stage = 1
}
