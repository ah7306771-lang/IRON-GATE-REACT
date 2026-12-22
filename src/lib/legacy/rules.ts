import { S, SaleOrder } from './store'
import { soKey, soPriceNum } from '../format'
import { scopeSaveViolation } from './perm'
import { soPricingOn, soDiscCalc } from './calc'
import { orderDocs, orderTermsFor, orderHasCollections } from './data'
// قواعد القراءة فقط (منقولة من البرنامج القديم): حالة الاعتماد والتحقق اللي بتستخدمه الطباعة قبل ما تفتح.
// مفيش أي كتابة على قاعدة البيانات في الملف ده.

export const soApprCfg = () => { const c = (S.settings || {}).soApproval || {}; return { enabled: !!c.enabled, levels: Array.isArray(c.levels) ? c.levels : [] } }
export function soApprStatus(o: SaleOrder | null | undefined) { if (!soApprCfg().enabled) return 'none'; return o && o.appr ? o.appr.status : 'approved' }
export const soApprLocked = (saved: SaleOrder | null) => !!(saved && soApprStatus(saved) === 'approved')
function soFillGroups(d: SaleOrder) { (d.items || []).forEach(it => { if (!it.group && it.diameter) { const dm = S.diameters.find(x => x.name === it.diameter); if (dm && dm.group && S.itemGroups.some(g => g.id === dm.group)) it.group = dm.group } }) }
/** patch 70: السطر الفاضي = مفيهوش تصنيف ولا صنف ولا كمية ولا نوع */
export const emptyLine = (it: any) => !it || !(String(it.group || '').trim() || String(it.diameter || '').trim() || String(it.qty == null ? '' : it.qty).trim() || String(it.type || '').trim())

/** soValidate — نفس الرسائل وبنفس الترتيب */
export function soValidate(d0: SaleOrder, loadedId: string | null): string {
  // patch 70: السطور الفاضية متتحسبش
  if (!Array.isArray(d0.items)) return soValidate_(d0, loadedId)
  const keep = d0.items.filter(it => !emptyLine(it)); if (!keep.length) return 'من فضلك أضف صنفًا واحدًا على الأقل (اختار الصنف واكتب الكمية)'
  if (keep.length === d0.items.length) return soValidate_(d0, loadedId)
  const all = d0.items; d0.items = keep; try { return soValidate_(d0, loadedId) } finally { d0.items = all }
}
function soValidate_(d: SaleOrder, loadedId: string | null): string {
  if (!d.orderNo || !String(d.orderNo).trim()) return 'من فضلك أدخل رقم الأمر'
  if (!d.customer) return 'من فضلك اختر العميل'
  if (!d.supplier) return 'من فضلك اختر المورد'
  if (!d.warehouseId) return 'اختر المخزن — المخزن إجباري في أمر البيع (للترحيل المحاسبي)'
  { const m = scopeSaveViolation({ customer: d.customer, supplier: d.supplier, repCode: d.repCode, repName: d.repName, deptCode: d.deptCode, warehouseId: d.warehouseId, itemNames: (d.items || []).map(x => x && x.diameter) }); if (m) return m }
  const valid = d.items.filter(it => it.diameter || it.qty || it.spec || it.type)
  if (valid.length === 0) return 'من فضلك أضف صنفًا واحدًا على الأقل'
  soFillGroups(d)
  for (const it of valid) {
    if (!it.group) return 'من فضلك اختر التصنيف في كل سطر'
    if (!it.diameter) return 'من فضلك اختر الصنف في كل سطر'
    if (!it.qty) return 'من فضلك أدخل الكمية لكل صنف'
    if (!it.type) return 'من فضلك اختر النوع لكل صنف'
  }
  if (soPricingOn(d) && valid.some(it => soPriceNum(it.unitPrice) < 0)) return 'سعر الوحدة لا يمكن أن يكون أقل من صفر'
  { const dc = soDiscCalc(d); if (dc.err) return dc.err }
  if ((d.charges || []).some(c => soPriceNum(c.amount) > 0 && !String(c.serviceCode || '').trim())) return 'اختر الخدمة من القائمة لكل مبلغ خدمة (من البيانات الأساسية ← الخدمات)'
  const k = soKey(d.orderNo)
  if (S.orders.some(x => x.id !== loadedId && soKey(x.orderNo) === k)) return 'رقم الأمر مستخدم في أمر بيع آخر'
  if (loadedId) { const old = S.orders.find(x => x.id === loadedId); if (old && soKey(old.orderNo) !== k && (orderDocs(old.orderNo).length || orderTermsFor(old.orderNo) || orderHasCollections(old.orderNo))) return 'لا يمكن تغيير رقم أمر عليه بوالص أو شروط أو تحصيلات' }
  return ''
}
