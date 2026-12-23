import { sb } from '../supabase'
import { S } from './store'
import { SavePlan } from './edit'
// الحفظ. مقفول على الإنتاج: مفيش أي كتابة إلا لو .env فيه VITE_SAVE=TEST والمشروع مش مشروع الإنتاج.
// في وضع التجربة (VITE_DEMO=1) الحفظ بيتم في الذاكرة بس عشان نجرّب الشاشة.

const PROD_REF = 'wadovjghevemdmqkhhml'
const url = String(import.meta.env.VITE_SUPABASE_URL || '')
export const isDemo = import.meta.env.VITE_DEMO === '1'
export const saveOpen = isDemo || (import.meta.env.VITE_SAVE === 'TEST' && !!url && !url.includes(PROD_REF))
export const SAVE_OFF_MSG = 'الحفظ مقفول في النسخة دي عشان متتكتبش بيانات تجربة على البيانات الحقيقية. الحفظ هيتفتح على النسخة التجريبية.'

/** نفس ترتيب syncDocs في القديم لأوامر البيع: الرأس (تعديل أو إضافة) ← مسح البنود ← إضافة البنود ← الشروط ← العدّاد */
export async function runSave(p: SavePlan): Promise<string> {
  if (!saveOpen) return SAVE_OFF_MSG
  if (isDemo) { applyLocal(p); return '' }
  const c = sb()
  const h = p.heads[0]
  if (p.isNew) {
    const r = await c.from('sale_orders').upsert(p.heads, { onConflict: 'id' }).select('id'); if (r.error) return msg(r.error)
  } else {
    const u = Object.assign({}, h); delete u.id
    const r = await c.from('sale_orders').update(u).eq('id', h.id).select('id'); if (r.error) return msg(r.error)
    if (!(r.data || []).length) { const r2 = await c.from('sale_orders').upsert(p.heads, { onConflict: 'id' }).select('id'); if (r2.error) return msg(r2.error) }
  }
  let r: any = await c.from('sale_order_items').delete().in('sale_order_id', [h.id]); if (r.error) return msg(r.error)
  if (p.items.length) { r = await c.from('sale_order_items').insert(p.items); if (r.error) return msg(r.error) }
  if (p.terms) { r = await c.from('sale_order_terms').upsert({ order_no: p.terms.key, data: p.terms.value }, { onConflict: 'order_no' }); if (r.error) return msg(r.error) }
  if (p.counter) { r = await c.from('app_counters').upsert({ name: 'soNextNum', value: p.counter }, { onConflict: 'name' }); if (r.error) return msg(r.error) }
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

/** persistSaleOrderClosure في القديم: يتأكد إن الأمر موجود، يحدّث closed/closed_at/close_reason/updated_at، ويعتمد على رد قاعدة البيانات بس */
export async function closeOrder(id: string, reason: string): Promise<string> {
  if (!saveOpen) return SAVE_OFF_MSG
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
