import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useSession } from './session'
import { S } from '../lib/legacy/store'
import { useDesktop, todayDmy } from '../lib/useMedia'
import { IDown, IBack, IMenu, IOut, IBuilding } from '../ui/icons'

const coName = (co: string, list: { code: string; name?: string }[]) => (S.company && S.company.code === co && S.company.name) || (list.find(c => c.code === co) || {} as any).name || 'آيرون جيت'
const coLabel = (co: string, list: { code: string; name?: string }[] = []) => `${co} — ${coName(co, list)}`
const first = (n?: string) => (n || 'أ').trim().charAt(0) || 'أ'

/** نفس الشريط العلوي بتاعة البرنامج القديم: موبايل (navy 48) وكمبيوتر (سطرين) */
export function Layout() {
  const { user, co, companies, pickCompany, signOut } = useSession()
  const desktop = useDesktop()
  const loc = useLocation(), nav = useNavigate()
  const inOrder = loc.pathname.startsWith('/orders/')
  const [menu, setMenu] = useState(false)
  const [coOpen, setCoOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!menu && !coOpen) return
    const f = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) { setMenu(false); setCoOpen(false) } }
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMenu(false); setCoOpen(false) } }
    document.addEventListener('mousedown', f); document.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', f); document.removeEventListener('keydown', k) }
  }, [menu, coOpen])
  const canSwitch = companies.length > 1
  const switchCo = async (c: string) => { setCoOpen(false); setMenu(false); if (c !== co) { await pickCompany(c); nav('/') } }
  const coList = coOpen && (
    <div className="ig-menu" style={desktop ? { top: 92, left: 'auto', right: 16 } : { left: 'auto', right: 10 }} role="menu">
      {companies.map(c => <button key={c.code} type="button" role="menuitem" onClick={() => switchCo(c.code)} style={c.code === co ? { background: '#fdf3d7' } : undefined}><IBuilding s={16} />{c.code} — {c.name}</button>)}
    </div>
  )
  const userMenu = menu && (
    <div className="ig-menu" style={desktop ? { top: 92, left: 16 } : undefined} role="menu">
      <div className="who">{user ? user.name : ''}<small>{user ? `مستخدم رقم ${user.no}` : ''}</small></div>
      {canSwitch && <button type="button" role="menuitem" onClick={() => { setMenu(false); setCoOpen(true) }}><IBuilding s={16} />تغيير الشركة</button>}
      <button type="button" role="menuitem" onClick={signOut} style={{ color: '#c0392b' }}><IOut s={16} />تسجيل الخروج</button>
    </div>
  )
  if (desktop) return (
    <div ref={box}>
      <header className="ig-dtop">
        <div className="b1">
          <span className="co"><IBuilding s={16} />{coName(co, companies)}</span>
          <span className="crumb">نظام المبيعات ‹ <b>أوامر البيع</b></span>
          <span className="sp" />
          <span className="dt num">{todayDmy()}</span>
          <button type="button" className="out" onClick={signOut}><IOut s={14} />خروج</button>
        </div>
        <div className="b2">
          <span className="mod">أوامر البيع</span>
          <button type="button" className="cosel" onClick={() => canSwitch && setCoOpen(o => !o)} aria-haspopup={canSwitch || undefined} style={canSwitch ? undefined : { cursor: 'default' }}>
            <span className="flex-1 truncate text-start">{coLabel(co, companies)}</span>{canSwitch && <IDown s={14} />}
          </button>
          <span className="sp" />
          <button type="button" className="user" onClick={() => setMenu(m => !m)} aria-haspopup="menu" aria-expanded={menu}>
            <span className="text-start"><b>{user ? user.name : ''}</b><small>{user && user.role === 'admin' ? 'أدمن' : 'مستخدم'}</small></span>
            <span className="av">{first(user?.name)}</span>
          </button>
          <button type="button" className="exit" onClick={signOut}><IOut s={16} />خروج</button>
        </div>
      </header>
      {userMenu}{coList}
      <main className="ig-main"><Outlet /></main>
      <footer className="ig-foot"><img src="img/hm.webp" alt="" />Developed by <b>H2M+ ERP Systems</b></footer>
    </div>
  )
  return (
    <div ref={box} className="min-h-dvh" style={{ background: '#edf0f5' }}>
      <header className="ig-top">
        <button type="button" className="ib" onClick={() => setMenu(m => !m)} aria-label="القائمة" aria-haspopup="menu" aria-expanded={menu}><IMenu s={20} /></button>
        {inOrder && <button type="button" className="ib" onClick={() => nav('/')} aria-label="رجوع لأوامر البيع"><IBack s={18} /></button>}
        <button type="button" className="co" onClick={() => canSwitch && setCoOpen(o => !o)} style={canSwitch ? undefined : { cursor: 'default' }} aria-label="الشركة">
          <span>{coLabel(co, companies)}</span>{canSwitch && <IDown s={14} />}
        </button>
        <button type="button" className="av" onClick={() => setMenu(m => !m)} aria-label={user ? user.name : 'المستخدم'}>{first(user?.name)}</button>
      </header>
      {userMenu}{coList}
      <main><Outlet /></main>
    </div>
  )
}
