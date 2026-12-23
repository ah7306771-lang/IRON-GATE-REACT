// بيانات اللوحة — بتتحمّل مرة واحدة لكل شركة (قراءة بس) وبتتخزن هنا، بنفس شكل state في البرنامج القديم
import { useEffect, useSyncExternalStore } from 'react'
import { CUR_CO } from '../../lib/supabase'
import { setBadges } from '../../app/shell/badges'
import { loadDash, clearGLCache } from './legacy/load'
import { setEngine, navBadges } from './legacy/engine'

export type DashData = {
  /** نفس state في القديم: customers, suppliers, saleOrders, shipments, policies, treasuryEntries, quotes, orderTerms, partyOpening, banks, safes, settings… */
  state: Record<string, any>
  plans: Map<string, any>
  igPurchaseDocs: { invoices: any[] }
  OBC: { masters: any[]; lines: any[]; loaded: boolean }
  custodyCache: { accounts: any[]; entries: any[]; loaded: boolean }
  /** أرصدة البنوك/الخزن (نفس dxTreasuryTotal / adTrCompute) */
  trBal: any
  co: string
  loadedAt: number
}

let cache: DashData | null = null
let pending: Promise<DashData> | null = null
let pendingCo = ''
let failed: unknown = null
const subs = new Set<() => void>()
const emit = () => subs.forEach(f => f())

function start(co: string): Promise<DashData> {
  if (pending && pendingCo === co) return pending
  pendingCo = co; failed = null
  const p: Promise<DashData> = loadDash().then((d: any) => {
    const D: DashData = { ...d, co, loadedAt: Date.now() }
    if (pending !== p) return D
    cache = D; pending = null
    try { setEngine(D); setBadges(navBadges()) } catch (e) { console.warn('[dash badges]', e) }
    emit()
    return D
  }, (e: unknown) => { if (pending === p) { pending = null; failed = e; console.error('[dash load]', e); emit() } throw e })
  pending = p
  return p
}

/** مسح البيانات وإعادة التحميل (زرار ↻) */
export function refreshDash() { cache = null; pending = null; failed = null; clearGLCache(); emit(); start(CUR_CO).catch(() => { }) }
export function dashFailed() { return failed }

export function useDashData(): DashData | null {
  const D = useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f) } }, () => (cache && cache.co === CUR_CO ? cache : null))
  useEffect(() => { if (!D && !failed) start(CUR_CO).catch(() => { }) }, [D])
  if (D) setEngine(D)
  return D
}

/** عدادات القائمة الجانبية (navBadges): بيحمّل بيانات اللوحة لو مش محمّلة، والعدادات بتتحدث أول ما التحميل يخلص — يتنادى مرة في الـShell */
export function useDashBadges() { useDashData() }
