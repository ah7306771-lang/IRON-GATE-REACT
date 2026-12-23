import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { APPS, AP_MI, GROUPS, NavItem, QN, SVG, TABS, apBarMenus, appOf, findItem, itemIsCurrent, pageOf, pathFor } from './nav'
import { Html, PageProvider, usePageInfo } from './page'
import { Sidebar, roleLabel } from './Sidebar'
import { badgeTotal, useBadges } from './badges'
import { pushRecent, isFav, toggleFav } from './recent'
import { Calc } from './Calc'
import { bootShell } from './theme'
import { bootMobileShell } from './mobileFix'
import { bootFix55 } from './mobileFix55'
import { bootIgmx } from './igmxEngine'
import { useDashBadges } from '../../features/dashboard/data'
import { useSession } from '../session'
import { S } from '../../lib/legacy/store'
import { Ask, ConfirmDlg, Toast } from '../../features/sales/orders/edit/shared'

declare const __BUILD_TIME__: string
const ocPath = (oc: string) => { const m = /go\('([^']+)'(?:\s*,\s*'([^']*)')?\)/.exec(oc || ''); return m ? pathFor({ id: m[1], tab: m[2] || '' }) : '' }
const qnPath = (oc: string) => (/soNew|saleOrder/.test(oc) ? '/orders/new' : ocPath(oc) || '/p/' + ((/'([^']+)'/.exec(oc) || [])[1] || 'dashboard'))

function useWide() {
  const [w, setW] = useState(() => window.innerWidth)
  useEffect(() => { const f = () => setW(window.innerWidth); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f) }, [])
  return w
}

/** الهيكل الأساسي — نفس #app .layout في البرنامج القديم: القائمة الجانبية + الشريط العلوي + الفوتر + تبويبات الموبايل */
export default function Shell() { return <PageProvider><ShellIn /></PageProvider> }

function ShellIn() {
  const loc = useLocation(), nav = useNavigate()
  const w = useWide(), mob = w <= 900
  const [mOpen, setMOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('igr_sb_collapsed') === '1')
  const [pop, setPop] = useState<{ k: 'new' | 'user'; r: DOMRect } | null>(null)
  const [ck, setCk] = useState(false)
  const [calc, setCalc] = useState(false)
  const pg = pageOf(loc.pathname)
  const info = usePageInfo()
  useDashBadges()
  const [, setTick] = useState(0)
  useEffect(() => { bootIgmx(); bootFix55(); return bootMobileShell() }, [])
  useEffect(() => { bootShell().then(ch => { if (ch) setTick(t => t + 1) }).catch(() => { }) }, [loc.pathname])

  useLayoutEffect(() => { if (pg.id !== 'saleOrder') document.documentElement.classList.toggle('igmx', w < 820) }, [w, pg.id])
  useEffect(() => { const c = 'page-' + (pg.id || 'dashboard'); document.body.classList.add(c); return () => document.body.classList.remove(c) }, [pg.id])
  useEffect(() => { setMOpen(false); setPop(null); setCk(false) }, [loc.pathname])
  useEffect(() => { if (pg.id !== 'dashboard') pushRecent(loc.pathname) }, [loc.pathname])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCk(true) } if (e.key === 'Escape') { setCk(false); setPop(null); setMOpen(false) } }
    const o = () => setCk(true)
    window.addEventListener('keydown', k); window.addEventListener('ig-cmdk', o)
    return () => { window.removeEventListener('keydown', k); window.removeEventListener('ig-cmdk', o) }
  }, [])

  const toggle = () => { if (mob) setMOpen(!mOpen); else { const c = !collapsed; setCollapsed(c); localStorage.setItem('igr_sb_collapsed', c ? '1' : '0') } }
  return (
    <div id="app" style={{ display: 'block' }}>
      <a className="skip-link" href="#content">تخطي إلى المحتوى</a>
      <div className={`layout${!mob && collapsed ? ' collapsed' : ''}${mob && mOpen ? ' mobile-menu-open' : ''}`} onClick={e => { if (mob && mOpen && e.target === e.currentTarget) setMOpen(false) }}>
        <button type="button" className="ig-menu-x" aria-label="إغلاق القائمة" onClick={() => setMOpen(false)}>✕</button>
        <Sidebar onToggle={toggle} onClose={() => setMOpen(false)} collapsed={!mob && collapsed} />
        <main>
          <ApBar />
          <Topbar onToggle={toggle} mOpen={mOpen} onPop={(k, el) => setPop(pop && pop.k === k ? null : { k, r: el.getBoundingClientRect() })} onCk={() => setCk(true)} />
          <Outlet />
          <div className="ig-devbar" id="igDevBar" aria-label="Developed by H2M+ ERP Systems">
            <div id="igDevTools" aria-label="أدوات سريعة">
              <button id="igCalcFab" type="button" title="الآلة الحاسبة" aria-label="الآلة الحاسبة" style={{ display: 'flex' }} onClick={() => setCalc(!calc)} dangerouslySetInnerHTML={{ __html: SVG.calc }} />
              <SaFab />
            </div>
            <img id="igDevBarImg" alt="H2M+" src="img/hm.webp" />
            <span>Developed by <b>H2M+ ERP Systems</b></span>
          </div>
        </main>
      </div>
      <nav id="mobileTabs" aria-label="التنقل السريع">
        {TABS.map((t, i) => {
          const isS = /openCmdk/.test(t.oc), p = isS ? '' : ocPath(t.oc)
          const on = !isS && (p === '/' ? pg.id === 'dashboard' : pageOf(p).id === pg.id || (pg.id === 'saleOrder' && pageOf(p).id === 'saleOrderList'))
          return <button key={i} type="button" className={`${on ? 'on' : ''}${isS ? ' mt-search' : ''}`} aria-label={t.label} onClick={() => (isS ? setCk(true) : nav(p))}><Html className="mt-i" aria-hidden="true" h={t.svg} /><span>{t.label}</span></button>
        })}
      </nav>
      {pop && <TbPop k={pop.k} r={pop.r} onClose={() => setPop(null)} />}
      {ck && <Cmdk onClose={() => setCk(false)} />}
      {calc && <Calc onClose={() => setCalc(false)} />}
    </div>
  )
}

function SaFab() {
  const B = useBadges(), nav = useNavigate()
  return <button id="saFab" type="button" title="فتح شاشة الاعتماد" aria-label="فتح شاشة الاعتماد" data-n={B.sappr} onClick={() => nav(pathFor({ id: 'salesApproval' }))} dangerouslySetInnerHTML={{ __html: SVG.sa }} />
}

/** نفس appOfPage/modOfPage في القديم: في شاشة التطبيقات = appsView/appsMod، غير كده المجموعة اللي فيها الشاشة الحالية */
function apCtx(pathname: string) {
  const pg = pageOf(pathname)
  if (pg.id === 'apps') {
    const m = pathname.match(/^\/apps\/([^/]+)(?:\/([^/]+))?/)
    const a = m ? APPS.find(x => x.id === decodeURIComponent(m[1])) || null : null
    const g = m && m[2] ? GROUPS.find(x => x.id === decodeURIComponent(m[2])) || null : null
    return { pg, a, g, it: null as NavItem | null }
  }
  const g = GROUPS.find(x => x.app && x.items.some(it => itemIsCurrent(it, pg))) || null
  return { pg, a: g ? appOf(g.id) : null, g, it: g ? g.items.find(x => itemIsCurrent(x, pg)) || null : null }
}

function ApBar() {
  const loc = useLocation(), nav = useNavigate()
  const { a, g, it } = apCtx(loc.pathname)
  const multi = !!a && GROUPS.filter(x => x.app === a.id).length > 1
  const coName = S.company ? S.company.name : ''
  const { signOut } = useSession()
  return (
    <div id="apBar" className="ap-bar">
      <button type="button" className="ap-apps" onClick={() => nav('/apps')} dangerouslySetInnerHTML={{ __html: SVG.apApps + ' التطبيقات' }} />
      <span className="ap-brand" title={coName}>{coName}</span>
      {a && <button type="button" className="ap-cur ap-cur-ic" title={a.label} onClick={() => nav('/apps/' + a.id)}><Html className="ap-bic" h={g && !multi ? g.apIco : a.ico} /><span>{a.label}</span></button>}
      {a && g && multi && <button type="button" className="ap-cur ap-cur-ic" title={g.label} onClick={() => nav('/apps/' + a.id + '/' + g.id)}>› <Html className="ap-bic" h={g.apIco} /><span>{g.label}</span></button>}
      {it && <span className="ap-here">› {it.label}</span>}
      <span className="ap-build" id="apBuildStamp" title="آخر تحديث للبرنامج"><small>آخر تحديث</small><bdi>{__BUILD_TIME__}</bdi></span>
      <span className="ap-sp1" />
      <span className="ap-dev"><img src="img/hm.webp" alt="H2M+" /><span><small>Developed by</small>H2M+ ERP Systems</span></span>
      <span className="ap-sp1" />
      <span className="ap-status" id="apStatus" />
      <button type="button" className="ap-act" onClick={() => window.dispatchEvent(new Event('ig-cmdk'))} title="بحث سريع (Ctrl+K)" dangerouslySetInnerHTML={{ __html: SVG.apSearch + ' بحث' }} />
      <button type="button" className="ap-act" onClick={() => nav('/')} title="الرئيسية">⌂ الرئيسية</button>
      <button type="button" className="ap-act ap-exit" data-logout="" onClick={signOut}>خروج ⎋</button>
    </div>
  )
}

/** نفس _navStack في القديم: زرار الرجوع يظهر لما يبقى فيه شاشة قبلها جوه البرنامج (أكتر من شاشة في الكومة) */
const NAV_STACK: string[] = []
function useNavStack() {
  const loc = useLocation(), type = useNavigationType()
  const [n, setN] = useState(NAV_STACK.length)
  useEffect(() => {
    const p = loc.pathname
    if (NAV_STACK[NAV_STACK.length - 1] !== p) {
      const i = NAV_STACK.lastIndexOf(p)
      if (type === 'POP' && i >= 0) NAV_STACK.length = i + 1
      else { NAV_STACK.push(p); if (NAV_STACK.length > 40) NAV_STACK.shift() }
    }
    setN(NAV_STACK.length)
  }, [loc.key, loc.pathname]) // الرابط اللي بيتغير بالـ hash بيجي بنفس key ‎'default'‎
  return n > 1
}

function Topbar({ onToggle, mOpen, onPop, onCk }: { onToggle: () => void; mOpen: boolean; onPop: (k: 'new' | 'user', el: HTMLElement) => void; onCk: () => void }) {
  const { user, companies, co, pickCompany } = useSession()
  const loc = useLocation(), nav = useNavigate()
  const info = usePageInfo(), B = useBadges()
  const pg = pageOf(loc.pathname), w = useWide(), mx = w < 820
  const canBack = useNavStack()
  const home = pg.id === 'dashboard'
  const name = user ? user.name : '', ini = (name || '?').trim().charAt(0) || '?'
  const tot = badgeTotal(B)
  const { g } = apCtx(loc.pathname)
  useEffect(() => { document.body.classList.toggle('ap-has-menus', !!g); return () => document.body.classList.remove('ap-has-menus') }, [!!g])
  // نفس igCoSwitchLoad: خيار المجمّع للمدير/المجمّع، ويتقفل لو شركة واحدة
  const isCons = !!user && (user.role === 'admin' || !!(user as any).isConsolidated)
  const coOne = companies.length <= 1 && !isCons
  const [ask, setAsk] = useState<Ask | null>(null)
  const [fav, setFav] = useState(false), [tst, setTst] = useState<{ m: string; k: 'ok' | 'err' } | null>(null)
  useEffect(() => { setFav(isFav(loc.pathname)) }, [loc.pathname])
  const coSel = (
    <div id="igTopTools">
      <button type="button" id="igFavBtn" className={fav ? 'on' : undefined} title={fav ? 'إزالة الشاشة الحالية من المفضلة' : 'أضف الشاشة الحالية للمفضلة'} aria-label={fav ? 'إزالة الشاشة الحالية من المفضلة' : 'أضف الشاشة الحالية للمفضلة'} onClick={() => { const on = toggleFav(loc.pathname, info.title); setFav(on); setTst({ m: on ? 'اتضافت للمفضلة ⭐' : 'اتشالت من المفضلة', k: 'ok' }); setTimeout(() => setTst(null), 2400) }}>{fav ? '★' : '☆'}</button>
      <select id="igCoSwitch" className="inp" title={coOne ? 'شركة واحدة متاحة لك' : 'تبديل الشركة — يعيد تحميل النظام على الشركة الجديدة'} aria-label="تبديل الشركة — يعيد تحميل النظام على الشركة الجديدة" value={co} disabled={coOne} onChange={e => {
        const v = e.target.value, sel = e.target
        if (!v || v === co) return
        sel.value = co
        if (v === '*') { setAsk({ text: 'العرض المجمّع لكل الشركات لسه في البرنامج القديم.', single: true, resolve: () => setAsk(null) }); return }
        const nm = (companies.find(c => c.code === v) || { name: v }).name
        setAsk({ text: 'تبديل الشركة إلى «' + nm + '»؟\nسيتم إعادة تحميل النظام على الشركة الجديدة.', resolve: ok => { setAsk(null); if (ok) pickCompany(v).then(() => nav('/')) } })
      }}>
        {companies.map(c => <option key={c.code} value={c.code}>{c.code} — {c.name}</option>)}
        {isCons && <option value="*">🌐 كل الشركات (مجمّع — قراءة فقط)</option>}
      </select>
      <ConfirmDlg a={ask} />
      <Toast t={tst} />
    </div>
  )
  const newBtn = <button type="button" className="tb-new" id="tbNew" aria-label="إنشاء جديد" aria-haspopup="menu" onClick={e => onPop('new', e.currentTarget)}><b>+</b><span>جديد</span></button>
  return (
    <div className="topbar">
      <button className="sidebar-toggle" onClick={onToggle} title="فتح القائمة الجانبية" aria-label="فتح القائمة الجانبية" aria-controls="mainSidebar" aria-expanded={mOpen} data-n={tot || undefined}>☰</button>
      <button type="button" className="tb-back" id="tbBack" style={canBack ? undefined : { display: 'none' }} onClick={() => { if (canBack) nav(-1); else if (pg.id !== 'dashboard') nav('/') }} aria-label="رجوع للشاشة السابقة" title="رجوع">→</button>
      <h2 id="pageTitle">{info.title}</h2>
      <span className="crumb" id="pageCrumb">{info.crumb}</span>
      <div id="apMenus" className="ap-menus">{g && <ApMenus gid={g.id} />}</div>
      <div className="spacer" />
      <button type="button" id="igTopExit" className="ig-top-exit" title="العودة إلى الشاشة الرئيسية" aria-label="خروج من الشاشة والعودة للرئيسية" style={home ? { display: 'none' } : undefined} onClick={() => nav('/')}><span aria-hidden="true">↩</span><span className="ig-exit-long"> خروج من الشاشة</span><span className="ig-exit-short">خروج</span></button>
      <button type="button" className="ig-sync saved" id="igSync" data-s="saved" aria-live="polite" title="كل التعديلات محفوظة على قاعدة البيانات" aria-label="حالة الحفظ: تم الحفظ"><span className="d" aria-hidden="true" /><span className="t">تم الحفظ</span></button>
      <button type="button" className="tb-cust" id="tbCust" onClick={onCk} aria-label="بحث عن عميل" title="بحث عن عميل (Ctrl+K)"><Html aria-hidden="true" className="tb-cust-ic" h={SVG.tbCust} /><span className="tb-cust-t">بحث عن عميل</span></button>
      {mx ? <><button type="button" id="igmxBell" aria-label="الإشعارات" title="الإشعارات" onClick={() => nav(pathFor({ id: 'alertsCenter' }))} dangerouslySetInnerHTML={{ __html: SVG.bell + '<b></b>' }}></button>{coSel}{newBtn}</> : <>{newBtn}{coSel}</>}
      <div className="user">
        <button type="button" className="tb-theme" title="وضع ليلي" aria-label="تبديل الثيم" style={{ background: 'rgba(255,255,255,.08)', border: '1px solid rgba(212,160,23,.45)', color: '#fff', borderRadius: '50%', width: 34, height: 34, cursor: 'pointer', fontSize: 16, marginLeft: 6 }}>🌙</button>
        <button type="button" className="tb-user-btn" aria-label="حساب المستخدم" aria-haspopup="menu" onClick={e => onPop('user', e.currentTarget)}><span className="tb-av">{ini}</span><span className="tb-ut"><b>{name}</b><small>{roleLabel(user?.role)}</small></span><span className="tb-car">▾</span></button>
      </div>
    </div>
  )
}

function ApMenus({ gid }: { gid: string }) {
  const loc = useLocation(), nav = useNavigate()
  const pg = pageOf(loc.pathname)
  const g = GROUPS.find(x => x.id === gid)!
  const menus = apBarMenus(g)
  const [open, setOpen] = useState(-1)
  const t = useRef<number>()
  const B = useBadges()
  // نقل حرفي لـ igApDdPlace: القائمة fixed دايمًا، تحت الزرار أو تحت الهيدر (الأكبر) + 6، وعلى الموبايل بعرض الشاشة
  const place = (m: Element | null) => {
    const dd = m && m.querySelector('.ap-dd') as HTMLElement | null, b = m && m.querySelector('button')
    if (!dd || !b) return
    const tb = m!.closest('.topbar'), hb = tb ? tb.getBoundingClientRect().bottom : 0, r = b.getBoundingClientRect()
    const top = Math.max(r.bottom + 6, hb + 6)
    dd.style.position = 'fixed'; dd.style.top = Math.round(top) + 'px'; dd.style.maxHeight = Math.max(160, Math.round(window.innerHeight - top - 12)) + 'px'; dd.style.overflowY = 'auto'
    if (window.matchMedia('(max-width:900px)').matches) { dd.style.left = '8px'; dd.style.right = '8px' }
    else { const w = Math.round(dd.offsetWidth || 300); dd.style.right = Math.round(Math.max(8, Math.min(window.innerWidth - r.right, window.innerWidth - w - 8))) + 'px'; dd.style.left = 'auto' }
  }
  useLayoutEffect(() => { document.querySelectorAll('#apMenus .ap-m').forEach(place) })
  const hold = (i: number, m: Element) => { clearTimeout(t.current); place(m); setOpen(i) }
  const release = () => { clearTimeout(t.current); t.current = window.setTimeout(() => setOpen(-1), 200) }
  useEffect(() => setOpen(-1), [loc.pathname])
  useEffect(() => {
    const c = (e: MouseEvent) => { const x = e.target as Element; if (!(x && x.closest && x.closest('.ap-m'))) setOpen(-1) }
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(-1) }
    document.addEventListener('click', c, true); document.addEventListener('keydown', k, true)
    return () => { document.removeEventListener('click', c, true); document.removeEventListener('keydown', k, true) }
  }, [])
  return (
    <>
      {menus.map((m, i) => {
        const cur = m.items.some(it => itemIsCurrent(it, pg))
        return (
          <div key={m.t} className={`ap-m${cur ? ' ap-cur-m' : ''}${open === i ? ' ap-open' : ''}`} onMouseEnter={e => hold(i, e.currentTarget)} onMouseLeave={release} onFocus={e => hold(i, e.currentTarget)}>
            <button type="button" aria-haspopup="menu" aria-expanded={open === i}><Html className="ap-mi" h={AP_MI[m.t] || ''} /><span className="ap-lb">{m.t}</span><i className="ap-cv" /></button>
            <div className="ap-dd" role="menu">
              {m.items.map((it: NavItem, j: number) => <button key={j} type="button" className={itemIsCurrent(it, pg) ? 'ap-on' : ''} onClick={() => { setOpen(-1); nav(pathFor(it)) }}><Html h={it.ico || ''} /><span>{it.label}</span>{(() => { const n = it.badge ? (B as any)[it.badge] || 0 : 0; return n ? <span className="ap-b2">{n > 99 ? '99+' : n}</span> : null })()}</button>)}
            </div>
          </div>
        )
      })}
    </>
  )
}

function TbPop({ k, r, onClose }: { k: 'new' | 'user'; r: DOMRect; onClose: () => void }) {
  const { user, signOut } = useSession(), nav = useNavigate()
  const mob = window.innerWidth <= 900
  const tb = document.querySelector('.topbar')?.getBoundingClientRect()
  const st = mob ? undefined : { position: 'fixed' as const, top: Math.max(r.bottom + 8, (tb ? tb.bottom : 0) + 6), left: Math.max(8, Math.min(r.left, window.innerWidth - 300)) }
  const name = user ? user.name : '', ini = (name || '?').trim().charAt(0) || '?'
  const go = (p: string) => { onClose(); nav(p) }
  return (
    <div id="tbPop" className="on" data-k={k}>
      <div className="tbp-scrim" onClick={onClose} />
      <div className={`tbp-sheet k-${k}`} role="menu" style={st}>
        {k === 'new' ? (
          <>
            <div className="tbp-h">إنشاء جديد</div>
            {QN.map((q, i) => <button key={i} type="button" className={`igx-b ${i ? 'igx-bn' : 'igx-bg'}`} onClick={() => go(qnPath(q.oc))}><Html as="i" h={q.svg} /><span>{q.label}</span></button>)}
          </>
        ) : (
          <>
            <div className="tbp-user"><span className="tb-av">{ini}</span><div><b>{name}</b><small>#{user ? user.no : ''} · {roleLabel(user?.role)}</small></div></div>
            <button type="button" onClick={() => go('/p/changePassword')}><Html as="i" h={SVG.pass} /><span>تغيير كلمة المرور</span></button>
            <button type="button" onClick={() => go('/p/mfa')}><Html as="i" h={SVG.mfa} /><span>المصادقة الثنائية (2FA)</span></button>
            <button type="button" onClick={() => go('/p/bio')}><i>🖐</i><span>الدخول بالبصمة على هذا الجهاز</span></button>
            <button type="button" className="out" onClick={() => { onClose(); signOut() }}>⏻ تسجيل خروج</button>
          </>
        )}
      </div>
    </div>
  )
}

interface CkRow { h?: string; ico?: string; label?: string; sub?: string; path?: string }
function Cmdk({ onClose }: { onClose: () => void }) {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const inp = useRef<HTMLInputElement>(null)
  useEffect(() => { inp.current && inp.current.focus() }, [])
  const screens = useMemo(() => {
    const out: { ico: string; label: string; sub: string; path: string }[] = []
    GROUPS.forEach(g => g.items.forEach(it => { if (it.label && it.id) out.push({ ico: it.ico || g.ico, label: it.label, sub: g.label, path: pathFor(it) }) }))
    return out
  }, [])
  const rows: CkRow[] = useMemo(() => {
    const s = q.trim().toLowerCase(), r: CkRow[] = []
    const sc = screens.filter(x => !s || x.label.toLowerCase().includes(s) || x.sub.toLowerCase().includes(s)).slice(0, s ? 12 : 8)
    if (sc.length) { r.push({ h: 'الشاشات' }); sc.forEach(x => r.push(x)) }
    if (s) {
      const cu = S.customers.filter(c => (c.name || '').toLowerCase().includes(s) || String(c.code || '').includes(s)).slice(0, 8)
      if (cu.length) { r.push({ h: 'العملاء' }); cu.forEach(c => r.push({ ico: '👤', label: c.name, sub: 'كشف حساب عميل', path: '/p/clientStatement' })) }
      const so = S.orders.filter((o: any) => String(o.orderNo || '').includes(s) || String(o.customer || '').toLowerCase().includes(s)).slice(0, 8)
      if (so.length) { r.push({ h: 'أوامر البيع' }); so.forEach((o: any) => r.push({ ico: '🧾', label: 'أمر بيع ' + o.orderNo, sub: o.customer || '', path: '/orders/' + encodeURIComponent(o.id || o.orderNo) })) }
    }
    return r
  }, [q, screens])
  const items = rows.filter(r => !r.h)
  const go = (p?: string) => { if (p) { onClose(); nav(p) } }
  return (
    <div id="cmdk" className="on" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="ck-panel" role="dialog" aria-label="بحث سريع">
        <div className="ck-in">
          <Html h={SVG.ck} />
          <input id="ckIn" ref={inp} value={q} autoComplete="off" placeholder="اكتب اسم شاشة أو عميل أو فاتورة أو رقم سند أو مبلغ…" onChange={e => { setQ(e.target.value); setSel(0) }}
            onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); setSel(Math.min(items.length - 1, sel + 1)) } else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(Math.max(0, sel - 1)) } else if (e.key === 'Enter') go(items[sel] && items[sel].path) }} />
          <button type="button" className="ck-x" onClick={onClose} aria-label="إغلاق">×</button>
        </div>
        <div className="ck-list" id="ckList">
          {rows.length === 0 && <div className="ck-h">لا توجد نتائج</div>}
          {(() => { let n = -1; return rows.map((r, i) => r.h ? <div className="ck-h" key={i}>{r.h}</div> : (n++, <button key={i} type="button" className={`ck-it${n === sel ? ' sel' : ''}`} onClick={() => go(r.path)}><Html className="ci" h={r.ico || ''} /><span className="ct"><b>{r.label}</b><small>{r.sub}</small></span></button>)) })()}
        </div>
      </div>
    </div>
  )
}

export { findItem, APPS }
