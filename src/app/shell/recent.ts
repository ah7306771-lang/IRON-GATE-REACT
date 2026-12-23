// "المفضلة" و"الأخيرة" في القائمة الجانبية — نفس igRecentPush / igFavToggle في القديم
// (القديم بيزامنهم كمان مع جدولين في قاعدة البيانات؛ هنا محفوظين على الجهاز بس لحد ما نتفق على الكتابة)
import { GROUPS, findItem, pageOf } from './nav'
import { CUR_CO } from '../../lib/supabase'
export interface RecentItem { path: string; label: string }
// زي القديم: لكل شركة قائمة لوحدها (الشركة 01 من غير لاحقة)
const sfx = () => (CUR_CO && CUR_CO !== '01' ? '_' + CUR_CO : '')
const read = (k: string, n: number): RecentItem[] => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v.slice(0, n) : [] } catch { return [] } }
const write = (k: string, l: RecentItem[]) => { try { localStorage.setItem(k, JSON.stringify(l)) } catch { /* ignore */ } window.dispatchEvent(new Event('igr-favrec')) }
/** igPageLabel: اسم الشاشة من القائمة (مش عنوان الصفحة) */
export function pageLabel(path: string, title = '') {
  const pg = pageOf(path)
  if (pg.id === 'apps') return 'التطبيقات'
  // التحصيلات/المدفوعات ليها أكتر من بند بنفس الـ id: نختار بند نفس النطاق (الافتراضي all زي القديم)
  if (pg.id === 'receipts' || pg.id === 'payments') {
    const sc = pg.scope || 'all'
    for (const g of GROUPS) for (const it of g.items) if (it.id === pg.id && (it.scope || 'all') === sc) return it.label || pg.id
  }
  // نفس navCurId: شاشة أمر البيع (جديد/تعديل) تتسجل باسم «أمر البيع»
  const it = findItem(pg.id === 'saleOrder' ? 'saleOrderList' : pg.id, pg.tab)
  return (it && it.label) || title || pg.id
}
export const recentList = () => read('igr_recent' + sfx(), 8)
export function pushRecent(path: string, title = '') {
  if (!path || path === '/') return
  if (path.startsWith('/orders/')) path = '/orders'
  if (path.startsWith('/apps')) path = '/apps'
  const label = pageLabel(path, title)
  // زي القديم: الشاشة تظهر مرة واحدة بس في «الأخيرة»
  const l = [{ path, label }, ...recentList().filter(x => x.path !== path && x.label !== label)].slice(0, 8)
  write('igr_recent' + sfx(), l)
}
export const favList = () => read('igr_fav' + sfx(), 30)
export const isFav = (path: string) => favList().some(f => f.path === path)
/** يرجّع true لو اتضافت، false لو اتشالت */
export function toggleFav(path: string, title = ''): boolean {
  const l = favList(), ix = l.findIndex(f => f.path === path)
  if (ix >= 0) { l.splice(ix, 1); write('igr_fav' + sfx(), l); return false }
  write('igr_fav' + sfx(), [{ path, label: pageLabel(path, title) }, ...l].slice(0, 30)); return true
}
