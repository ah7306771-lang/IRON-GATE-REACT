// القديم بيحوّل الإيموجي لأيقونات SVG (igEmojiSweep)، نفس الخريطة هنا
import { igIco } from '../../features/dashboard/legacy/icons'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { APPS, GROUPS, NavGroup, NavItem, SVG, itemIsCurrent, pageOf, pathFor, appOf } from './nav'
import { Html } from './page'
import { useBadges, Badges } from './badges'
import { useSession } from '../session'
import { S } from '../../lib/legacy/store'
import { recentList, favList, toggleFav, RecentItem } from './recent'

const LS = { exp: 'igr_nav_expanded', closed: 'igr_nav_apps_closed', rec: 'igr_nav_recent_open' }
const load = (k: string, d: any) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v } catch { return d } }
const save = (k: string, v: any) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* ignore */ } }
const fmtN = (c: number) => (c > 99 ? '99+' : String(c))
const BTITLE: Record<string, string> = { late: 'أقساط متأخرة', chq: 'شيكات مستحقة أو متأخرة', acct: 'أوامر بيع بانتظار اعتماد الحسابات', sappr: 'أوامر بيع بانتظار اعتمادك' }
export const roleLabel = (r?: string) => (r === 'admin' ? 'أدمن' : 'مستخدم')

/** القائمة الجانبية — نفس renderNav و navAppsWrap في البرنامج القديم */
export function Sidebar({ onToggle, onClose, collapsed }: { onToggle: () => void; onClose: () => void; collapsed: boolean }) {
  const { user, signOut } = useSession()
  const loc = useLocation(), nav = useNavigate()
  const pg = pageOf(loc.pathname)
  const B = useBadges()
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => load(LS.exp, {}))
  const [closed, setClosed] = useState<Record<string, number>>(() => load(LS.closed, {}))
  const [recOpen, setRecOpen] = useState<boolean>(() => load(LS.rec, window.matchMedia('(min-width:901px)').matches))
  const navRef = useRef<HTMLElement>(null)
  const [, setFr] = useState(0)
  useEffect(() => { const f = () => setFr(x => x + 1); window.addEventListener('igr-favrec', f); return () => window.removeEventListener('igr-favrec', f) }, [])
  const recents = recentList(), favs = favList()

  // نفس ensureCurrentGroupExpanded: المجموعة اللي فيها الشاشة الحالية تتفتح لوحدها
  const curGroup = useMemo(() => GROUPS.find(g => !g.single && g.items.some(it => itemIsCurrent(it, pg))) || null, [pg.id, pg.tab, pg.scope])
  useEffect(() => {
    if (!curGroup) return
    const e = { [curGroup.id]: true }; setExpanded(e); save(LS.exp, e)
    const a = appOf(curGroup.id)
    if (a) { const c: Record<string, number> = {}; APPS.forEach(x => { if (x.id !== a.id) c[x.id] = 1 }); setClosed(c); save(LS.closed, c) }
  }, [curGroup && curGroup.id])
  // نفس reconcileNavExpansion في القديم: مجموعة واحدة مفتوحة بالكتير، وتطبيق متعدد واحد مفتوح بالكتير (الحالي أو الوحيد المفتوح)
  useEffect(() => {
    const curGid = curGroup ? curGroup.id : null
    const openGroups = Object.keys(expanded).filter(k => expanded[k] && GROUPS.some(g => g.id === k))
    const keepG = curGid || (openGroups.length === 1 ? openGroups[0] : null)
    const ne: Record<string, boolean> = keepG ? { [keepG]: true } : {}
    if (JSON.stringify(ne) !== JSON.stringify(expanded)) { setExpanded(ne); save(LS.exp, ne) }
    const cnt = (id: string) => GROUPS.filter(g => { const a = appOf(g.id); return a && a.id === id }).length
    const multi = APPS.filter(a => cnt(a.id) > 1), mOpen = multi.filter(a => !closed[a.id])
    const ca = curGid ? appOf(curGid) : null, curApp = ca ? ca.id : null
    const keepApp = curApp && multi.some(a => a.id === curApp) ? curApp : mOpen.length === 1 ? mOpen[0].id : null
    const nc: Record<string, number> = { ...closed }
    multi.forEach(a => { if (a.id === keepApp) delete nc[a.id]; else nc[a.id] = 1 })
    if (JSON.stringify(nc) !== JSON.stringify(closed)) { setClosed(nc); save(LS.closed, nc) }
  }, [expanded, closed, curGroup && curGroup.id])
  useEffect(() => { const n = navRef.current; const cur = n && n.querySelector('.navgroup.active'); if (n && cur) { const nr = n.getBoundingClientRect(), cr = cur.getBoundingClientRect(); if (cr.top < nr.top + 8) n.scrollTop -= nr.top + 8 - cr.top; else if (cr.bottom > nr.bottom - 8) n.scrollTop += cr.bottom - nr.bottom + 8 } }, [loc.pathname])

  const go = (path: string) => { nav(path); onClose() }
  const toggleGroup = (g: NavGroup) => {
    if (g.single) { go(pathFor({ id: g.single })); return }
    const was = !!expanded[g.id] && !collapsed
    if (collapsed) onToggle()
    const e: Record<string, boolean> = {}
    if (!was) {
      e[g.id] = true
      const a = appOf(g.id)
      if (a) { const c: Record<string, number> = {}; APPS.forEach(x => { if (x.id !== a.id) c[x.id] = 1 }); setClosed(c); save(LS.closed, c) }
    }
    setExpanded(e); save(LS.exp, e)
  }
  const toggleApp = (id: string) => {
    let c: Record<string, number>
    if (closed[id]) {
      c = {}; APPS.forEach(a => { if (a.id !== id) c[a.id] = 1 })
      const mine = (APPS.find(a => a.id === id) || { groups: [] as string[] }).groups, keep: Record<string, boolean> = {}
      mine.forEach(g => { if (expanded[g]) keep[g] = true }); setExpanded(keep); save(LS.exp, keep)
    } else c = { ...closed, [id]: 1 }
    setClosed(c); save(LS.closed, c)
  }

  const groupHtml = (g: NavGroup) => {
    const isCur = g.items.some(it => itemIsCurrent(it, pg)) && (!!g.single || curGroup === g || !curGroup)
    const exp = g.single ? false : !!expanded[g.id]
    const late = g.items.reduce((a, it) => a + (it.badge === 'late' ? B.late || 0 : 0), 0)
    const chq = g.items.reduce((a, it) => a + (it.badge === 'chq' ? B.chq || 0 : 0), 0)
    const acc = g.items.reduce((a, it) => a + (it.badge === 'acct' || it.badge === 'sappr' ? (B as any)[it.badge!] || 0 : 0), 0)
    let inSep = false
    return (
      <div className="ng-wrap" data-gid={g.id} data-app={g.app} key={g.id}>
        <button className={`navgroup ${isCur ? 'active' : ''} ${exp ? 'open' : ''}`} aria-current={g.single && isCur ? 'page' : undefined} aria-expanded={g.single ? undefined : exp} aria-controls={g.single ? undefined : 'sub-' + g.id} onClick={() => toggleGroup(g)} title={g.label} aria-label={g.label}>
          <span className="ng-drag" aria-hidden="true" title="اسحب">⋮⋮</span>
          <Html className="ng-icon" aria-hidden="true" h={igIco(g.ico)} />
          <span className="ng-label">{g.label}</span>
          {!exp && (late || chq || acc) ? <span className={`nb ${late ? 'late' : chq ? 'chq' : 'acct'}`}>{fmtN(late + chq + acc)}</span> : null}
          {!g.single && <span className="ng-chev">{exp ? '▾' : '◂'}</span>}
        </button>
        {!g.single && exp && (
          <div className="navsub" id={'sub-' + g.id} role="group" aria-label={g.label}>
            {g.items.map((it, i) => {
              if (it.sep) { inSep = true; return <div className="nav-sep" key={'s' + i}>{it.sep}</div> }
              const on = itemIsCurrent(it, pg), c = it.badge ? (B as any)[it.badge] || 0 : 0
              return (
                <button key={i} className={`navbtn ${inSep ? 'navbtn-sub ' : ''}${on ? 'active' : ''}`} aria-current={on ? 'page' : undefined} onClick={() => go(pathFor(it))}>
                  <Html className="ic" aria-hidden="true" h={igIco(it.ico || '')} />
                  <span className="nl" title={it.label}>{it.label}</span>
                  {c ? <span className={`nb ${it.badge}`} title={BTITLE[it.badge!] || ''}>{fmtN(c)}</span> : null}
                </button>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  const singles = GROUPS.filter(g => !g.app)
  const name = user ? user.name : '', ini = (name || '?').trim().charAt(0) || '?'
  const logo = S.company && S.company.logo
  return (
    <aside id="mainSidebar" aria-label="القائمة الجانبية">
      <div className="rail-head"><button type="button" className="rail-toggle" id="railToggle" onClick={onToggle} aria-controls="nav" aria-expanded={!collapsed} aria-label="فتح القائمة الجانبية" title="فتح القائمة الجانبية" dangerouslySetInnerHTML={{ __html: SVG.rail }} /><span className="rail-title" aria-hidden="true">H2M+</span></div>
      <button className="mobile-sidebar-back" onClick={onClose} aria-label="إغلاق القائمة">➜ رجوع وإغلاق</button>
      <button className="sidebar-home-link" onClick={() => go('/')} aria-label="العودة للرئيسية">⌂ <span>العودة للرئيسية</span></button>
      <div className="aside-user" id="asideUser"><div className="au-av">{ini}</div><div className="au-t"><div className="au-n">{name}</div><div className="au-r">#{user ? user.no : ''} · {roleLabel(user?.role)}</div></div></div>
      <div className="gz-user-card"><div className="gz-uc-avatar">{ini}</div><div className="gz-uc-info"><div className="gz-uc-name">{name}</div><div className="gz-uc-role">{roleLabel(user?.role)}</div></div><button className="gz-uc-out" aria-label="تسجيل الخروج" title="تسجيل الخروج" onClick={signOut}>⏻</button></div>
      <div className="brand">
        <span className="logo-frame" data-ig-h="100" style={{ boxSizing: 'border-box', height: 100, width: 200, aspectRatio: '240 / 120', borderRadius: 12, overflow: 'hidden' }}>{logo ? <img id="igSidebarLogo" alt="شعار الشركة الحالية" style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} src={logo} /> : null}</span>
        <div className="t1">H2M+</div>
        <div className="t2">ERP SYSTEMS</div>
      </div>
      <button type="button" className="aside-search" onClick={() => window.dispatchEvent(new Event('ig-cmdk'))} aria-label="بحث سريع" title="بحث عن شاشة أو عميل أو أمر بيع"><Html h={SVG.search} /><span className="as-t">بحث سريع…</span><kbd>Ctrl K</kbd></button>
      <nav id="nav" aria-label="القائمة الرئيسية" ref={navRef}>
        {favs.length > 0 && (
          <div className="ng-wrap ig-fav-sec" data-gid="__fav">
            <div className="navgroup open" style={{ cursor: 'default' }}><span className="ng-icon" aria-hidden="true">⭐</span><span className="ng-label">المفضلة</span></div>
            <div className="navsub" role="group" aria-label="المفضلة">{favs.map((f: RecentItem, i: number) => <div className="ig-fav-row" key={i}><button className="navbtn" onClick={() => go(f.path)}><span className="ic" aria-hidden="true">⭐</span><span className="nl" title={f.label}>{f.label}</span></button><button type="button" className="ig-fav-x" onClick={() => toggleFav(f.path)} title="إزالة من المفضلة">✕</button></div>)}</div>
          </div>
        )}
        {recents.length > 0 && (
          <div className="ng-wrap ig-fav-sec" data-gid="__recent">
            <button type="button" className={'navgroup' + (recOpen ? ' open' : '')} id="igRecentHd" aria-expanded={recOpen} aria-controls="igRecentSub" title="الأخيرة — اضغط للفتح أو القفل" onClick={() => { setRecOpen(!recOpen); save(LS.rec, !recOpen) }}><span className="ng-icon" aria-hidden="true">🕘</span><span className="ng-label">الأخيرة</span><span className="ng-chev">{recOpen ? '▾' : '◂'}</span></button>
            {recOpen && <div className="navsub" id="igRecentSub" role="group" aria-label="الأخيرة">{recents.map((r: RecentItem, i: number) => <div className="ig-fav-row" key={i}><button className="navbtn" onClick={() => go(r.path)}><span className="ic" aria-hidden="true">🕘</span><span className="nl" title={r.label}>{r.label}</span></button></div>)}</div>}
          </div>
        )}
        <div className="ns-top">{singles.map(groupHtml)}</div>
        {APPS.map(a => <AppSection key={a.id} a={a} B={B} expanded={expanded} closed={closed} curGroup={curGroup} toggleApp={toggleApp} toggleGroup={toggleGroup} groupHtml={groupHtml} />)}
      </nav>
      <div className="sidebar-foot" />
      <div className="gz-sync-status ok"><span className="dot" /><span className="gz-ss-txt">✓ مُزامن</span></div>
    </aside>
  )
}

function AppSection({ a, B, expanded, closed, curGroup, toggleApp, toggleGroup, groupHtml }: { a: typeof APPS[number]; B: Badges; expanded: Record<string, boolean>; closed: Record<string, number>; curGroup: NavGroup | null; toggleApp: (id: string) => void; toggleGroup: (g: NavGroup) => void; groupHtml: (g: NavGroup) => JSX.Element }) {
  let list = GROUPS.filter(g => g.app === a.id)
  if (!list.length) return null
  if (a.id === 'distribution') list = list.slice().sort((x, y) => a.groups.indexOf(x.id) - a.groups.indexOf(y.id))
  const solo = list.length === 1, g0 = list[0]
  const isCur = !!curGroup && list.includes(curGroup)
  const isClosed = !solo && !!closed[a.id]
  const cnt = list.reduce((s, g) => s + g.items.filter((it: NavItem) => it.badge && (B as any)[it.badge]).reduce((u: number, it: NavItem) => u + ((B as any)[it.badge!] || 0), 0), 0)
  const open = solo ? !!expanded[g0.id] : !isClosed
  return (
    <section className={`ns-app ${solo ? 'ns-solo' : 'ns-multi'} ${open ? 'open' : 'closed'} ${isCur ? 'cur' : ''}`} data-app={a.id}>
      <button type="button" className="ns-head" onClick={() => (solo ? toggleGroup(g0) : toggleApp(a.id))} aria-expanded={open} title={a.label}>
        <Html className="ns-ai" aria-hidden="true" h={igIco(a.ico)} />
        <span className="ns-al">{a.label}</span>
        {!solo && <span className="ns-cnt" title="عدد الأنظمة">{list.length}</span>}
        {cnt && (isClosed || solo) ? <span className="nb ns-nb">{fmtN(cnt)}</span> : null}
        <span className="ns-chev" aria-hidden="true">{open ? '▾' : '◂'}</span>
      </button>
      <div className="ns-body">{list.map(groupHtml)}</div>
    </section>
  )
}
