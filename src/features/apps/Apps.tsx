import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { APPS, GROUPS, NavGroup, NavItem, apCat, pathFor, SVG } from '../../app/shell/nav'
import { Html, usePage } from '../../app/shell/page'
import { useBadges, Badges } from '../../app/shell/badges'
import { S } from '../../lib/legacy/store'
import { ModuleDash } from './ModuleDash'

const cnt = (B: Badges, items: NavItem[]) => items.reduce((s, it) => s + (it.badge ? (B as any)[it.badge] || 0 : 0), 0)
const favKey = 'igr_app_favs'
const loadFav = (): string[] => { try { return JSON.parse(localStorage.getItem(favKey) || '[]') } catch { return [] } }

/** شاشة التطبيقات — نفس viewApps في القديم: التطبيقات ← أنظمة التطبيق ← لوحة النظام */
export default function Apps() {
  const { app, mod } = useParams()
  const nav = useNavigate(), B = useBadges()
  const [q, setQ] = useState('')
  const [fav, setFav] = useState<string[]>(loadFav)
  const a = app ? APPS.find(x => x.id === app) : null
  const g = mod ? GROUPS.find(x => x.id === mod) : null
  const groupsOf = (id: string) => { let l = GROUPS.filter(x => x.app === id); l = l.slice().sort((x, y) => { const o = (APPS.find(z => z.id === id) || { groups: [] as string[] }).groups; return o.indexOf(x.id) - o.indexOf(y.id) }); return l }
  // نفس عنوان القديم: اسم المجموعة لو التطبيق فيه أكتر من مجموعة، وإلا اسم التطبيق
  const multiA = !!a && groupsOf(a.id).length > 1
  usePage(a ? (g && multiA ? g.label : a.label) : 'التطبيقات', a ? 'التطبيقات › ' + a.label + (g && multiA ? ' › ' + g.label : '') : 'اختر التطبيق للمتابعة')
  const coName = (S.company && S.company.name) || ''

  const toggleFav = (id: string) => { const f = fav.includes(id) ? fav.filter(x => x !== id) : [...fav, id]; setFav(f); try { localStorage.setItem(favKey, JSON.stringify(f)) } catch { /* */ } }
  const openApp = (id: string) => { const l = groupsOf(id); nav(l.length === 1 ? `/apps/${id}/${l[0].id}` : `/apps/${id}`) }

  const s = q.trim()
  const hits = useMemo(() => {
    if (!s) return []
    const out: { it: NavItem; g: NavGroup }[] = []
    GROUPS.forEach(gr => gr.items.forEach(it => { if (it.id && it.label && (it.label.includes(s) || gr.label.includes(s))) out.push({ it, g: gr }) }))
    return out.slice(0, 24)
  }, [s])

  const tile = (key: string, ico: string, label: string, b: number, onClick: () => void, favId?: string) => (
    <button key={key} className="ap-tile" onClick={onClick} data-gz-fav="1">
      <Html className="ap-ic" h={ico} />
      <span className="ap-t">{label}</span>
      {b ? <span className="ap-b">{b}</span> : null}
      {favId && <span className={'gz-fav' + (fav.includes(favId) ? ' on' : '')} role="button" tabIndex={0} aria-label="إضافة للمفضلة" onClick={e => { e.stopPropagation(); toggleFav(favId) }}>⭐</span>}
    </button>
  )

  let body: JSX.Element
  if (s) {
    body = <><div className="ap-h"><h2>نتائج البحث</h2><p>{hits.length ? hits.length + ' شاشة' : 'لا توجد نتائج'}</p></div><div className="ap-row" style={{ gridTemplateColumns: `repeat(${Math.min(6, Math.max(1, hits.length))},minmax(0,1fr))` }}>{hits.map(({ it, g: gr }, i) => tile('h' + i, gr.apIco, it.label!, 0, () => nav(pathFor(it))))}</div></>
  } else if (g) {
    body = <ModuleDash g={g} />
  } else if (a) {
    const l = groupsOf(a.id)
    body = (
      <>
        <div className="ap-h"><div className="ap-hico" role="button" tabIndex={0} style={{ cursor: 'pointer' }} title="الرجوع للتطبيقات" aria-label="الرجوع للتطبيقات" onClick={() => nav('/apps')} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') nav('/apps') }} dangerouslySetInnerHTML={{ __html: a.ico }} /></div>
        <div className="ap-row" style={{ gridTemplateColumns: `repeat(${l.length},minmax(0,1fr))` }}>{l.map(gr => tile(gr.id, gr.apIco, gr.label, cnt(B, gr.items), () => nav(gr.single ? pathFor({ id: gr.single }) : `/apps/${a.id}/${gr.id}`), gr.id))}</div>
      </>
    )
  } else {
    const list = APPS.filter(x => groupsOf(x.id).length)
    body = (
      <>
        <div className="ap-h"><h2>التطبيقات</h2><p>اختر التطبيق للمتابعة</p></div>
        <div className="ap-row" style={{ gridTemplateColumns: `repeat(${list.length},minmax(0,1fr))` }}>{list.map(x => tile(x.id, x.ico, x.label, groupsOf(x.id).reduce((t, gr) => t + cnt(B, gr.items), 0), () => openApp(x.id), x.id))}</div>
      </>
    )
  }
  return (
    <div className="content" id="content">
      <div className="ap-title">
        <span>الأنظمة</span><i className="ap-sep">›</i><b>{coName}</b>
        {a && <><i className="ap-sep">›</i><span>{a.label}</span></>}
        {g && <><i className="ap-sep">›</i><span>{g.label}</span></>}
      </div>
      <div className="ap-wrap" style={{ ['--wm' as any]: 'url(' + new URL('img/hm.webp', document.baseURI).href + ')' }}>
        <div className="gz-apps-search">
          <Html className="gz-s-ic" h={SVG.search} />
          <input type="search" placeholder="ابحث في التطبيقات..." aria-label="بحث التطبيقات" enterKeyHint="search" value={q} onChange={e => setQ(e.target.value)} />
          <button className="gz-s-clear" aria-label="مسح" onClick={() => setQ('')}>✕</button>
        </div>
        {body}
      </div>
    </div>
  )
}

export { apCat }
