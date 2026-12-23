// تعريف القائمة الجانبية والتطبيقات — منقول من البرنامج القديم (navGroups و APPS) بنفس الترتيب والأيقونات
import raw from './navdata.json'

export interface NavItem { id?: string; label?: string; tab?: string; scope?: string; badge?: string; ico?: string; cat?: string; sep?: string }
export interface NavGroup { id: string; label: string; single: string; open: string; app: string; ico: string; apIco: string; items: NavItem[] }
export interface NavApp { id: string; label: string; groups: string[]; ico: string }

export const GROUPS = raw.groups as NavGroup[]
export const APPS = raw.apps as NavApp[]
export const SVG = raw.svgs as Record<'rail' | 'search' | 'apApps' | 'apSearch' | 'tbCust' | 'bell' | 'calc' | 'sa' | 'pass' | 'mfa' | 'ck', string>
export const AP_MI = (raw as any).apMi as Record<string, string>
export const TITLES = (raw as any).titles as Record<string, [string, string]>
export const QN = raw.qn as { label: string; oc: string; svg: string }[]
export const TABS = raw.tabs as { label: string; oc: string; svg: string }[]

/** الشاشات المنقولة للبرنامج الجديد ومسار كل واحدة */
const PORTED: Record<string, string> = { dashboard: '/', apps: '/apps', saleOrderList: '/orders', saleOrder: '/orders/new' }
export const isPorted = (id: string) => id in PORTED

export function pathFor(it: { id?: string; tab?: string; scope?: string }) {
  const id = it.id || 'dashboard'
  if (PORTED[id]) return PORTED[id]
  return '/p/' + encodeURIComponent(id) + (it.tab ? '/' + encodeURIComponent(it.tab) : it.scope && it.scope !== 'all' ? '/' + encodeURIComponent('@' + it.scope) : '')
}

/** رقم الشاشة الحالية بنفس أسماء البرنامج القديم */
export function pageOf(path: string): { id: string; tab: string; scope: string } {
  if (path === '/' || path === '') return { id: 'dashboard', tab: '', scope: '' }
  if (path.startsWith('/apps')) return { id: 'apps', tab: '', scope: '' }
  if (path === '/orders') return { id: 'saleOrderList', tab: '', scope: '' }
  if (path.startsWith('/orders/')) return { id: 'saleOrder', tab: '', scope: '' }
  const m = path.match(/^\/p\/([^/]+)(?:\/([^/]+))?/)
  if (m) { const t = m[2] ? decodeURIComponent(m[2]) : ''; return { id: decodeURIComponent(m[1]), tab: t.startsWith('@') ? '' : t, scope: t.startsWith('@') ? t.slice(1) : '' } }
  return { id: 'dashboard', tab: '', scope: '' }
}

/** نفس navCurId في القديم: أمر البيع يتحسب على قائمة أوامر البيع */
const curId = (id: string) => (id === 'saleOrder' ? 'saleOrderList' : id)
export function itemIsCurrent(it: NavItem, pg: { id: string; tab: string; scope: string }) {
  if (!it.id || it.id !== curId(pg.id)) return false
  if (it.scope && it.scope !== 'all' && (pg.scope || 'all') !== it.scope) return false
  if (!it.tab) return true
  return it.tab === pg.tab
}

export function findItem(id: string, tab = ''): NavItem | null {
  let best: NavItem | null = null
  for (const g of GROUPS) for (const it of g.items) { if (it.id === id) { if (!tab || it.tab === tab) return it; if (!best) best = it } }
  return best
}
export const groupOf = (gid: string) => GROUPS.find(g => g.id === gid) || null
export const appOf = (gid: string) => APPS.find(a => a.groups.includes(gid)) || null

/** نفس apCat في القديم: تصنيف عناصر النظام في قوائم الشريط */
// نقل حرفي لـ apCat من القديم
export function apCat(it: NavItem, secT: string) {
  const id = it.id, tab = it.tab || '', l = it.label || ''
  if (id === 'gl' && (tab === 'stm' || tab === 'nsb') || id === 'vatSummary') return 'التقارير'
  if (id === 'custodyDashboard') return 'الملفات الرئيسية'
  if (tab === 'sysInd' || id === 'treasuryBulkPost' || id === 'bankBulkPost' || id === 'obSafe' || id === 'obBank' || id === 'obCustody' || id === 'obWarehouse') return 'مؤشرات النظام'
  if (id === 'gl' && tab === 'indicators') return 'مؤشرات النظام'
  if (id === 'gl' && (tab === 'dashboard' || tab === 'import_entries' || tab === 'bulk_post')) return 'الملفات الرئيسية'
  if (id === 'gl' && /^rpt_/.test(tab)) return 'التقارير'
  if (id === 'master' || id === 'settings') return 'البيانات الأساسية'
  if (id === 'gl' && ['accounts', 'levels', 'cclevels', 'centers', 'years', 'journals'].includes(tab)) return 'البيانات الأساسية'
  if (id === 'fixedAssets' && ['settings', 'orgLevels', 'orgs', 'categories'].includes(tab)) return 'البيانات الأساسية'
  if (/تقرير|تقارير|كشف حساب|ميزان|أرصدة|تقييم|حركة الوارد|كارت الصنف|إجمالي المتأخرات|الأقساط|لوحة/.test(l)) return 'التقارير'
  if (/البيانات الأساسية/.test(secT)) return 'البيانات الأساسية'
  if (/تقارير|التقارير/.test(secT)) return 'التقارير'
  return 'الملفات الرئيسية'
}
export function apBarMenus(g: NavGroup) {
  const order = ['الملفات الرئيسية', 'البيانات الأساسية', 'التقارير', 'مؤشرات النظام'], m: Record<string, NavItem[]> = {}
  let secT = ''
  g.items.forEach(it => { if (it.sep) { secT = it.sep; return } const k = apCat(it, secT); (m[k] = m[k] || []).push(it) })
  return order.filter(k => m[k]).map(k => ({ t: k, items: m[k] }))
}
