import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePage, Html } from '../../app/shell/page'
import { CUR_CO } from '../../lib/supabase'
import { S } from '../../lib/legacy/store'
import { useDashData, refreshDash, dashFailed } from './data'
import { goFromHtml } from './go'
import { viewDashboard, dxTopGreeting, dashRange, DASH_PERIODS } from './legacy/view'
import { decorate, skin } from './legacy/dom'
import { fetchGLTotals } from './legacy/load'
import './legacy/dash-extra.css'

const PERIOD_KEY = 'irongate_dash_period'
const hideKey = () => 'ig_dash_hidden_v1_' + ((S.user && S.user.no) || 'u')
const readHidden = () => { try { return new Set<string>(JSON.parse(localStorage.getItem(hideKey()) || '[]')) } catch { return new Set<string>() } }
const saveHidden = (s: Set<string>) => { try { localStorage.setItem(hideKey(), JSON.stringify([...s])) } catch { } }
const readPeriod = () => { try { const k = localStorage.getItem(PERIOD_KEY) || 'month'; return DASH_PERIODS.some(p => p.k === k) ? k : 'month' } catch { return 'month' } }
const SKEL = '<div class="ig-skel" role="status" aria-label="جاري تحميل البيانات"><div class="ad-ks"><div class="b k"></div><div class="b k"></div><div class="b k"></div><div class="b k"></div></div><div class="ad-g2"><div class="b r"></div><div class="b r"></div></div></div>'

/** الرئيسية — نفس viewDashboard في البرنامج القديم */
export default function Dashboard() {
  const nav = useNavigate()
  const D = useDashData()
  const [period, setPeriod] = useState(readPeriod)
  const [hidden, setHidden] = useState(readHidden)
  const [cust, setCust] = useState(false)
  const [vw, setVw] = useState({ iw: window.innerWidth, cw: 0 })
  const [gl, setGl] = useState<{ key: string; d: any; err?: boolean } | null>(null)
  const [tick, setTick] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const g = dxTopGreeting()
  usePage(g.title, g.crumb)

  // عرض الشاشة ومساحة المحتوى (الرسم البياني بيتحسب منهم زي القديم) — وإعادة الرسم بعد تغيير المقاس بـ250ms
  useLayoutEffect(() => {
    const m = () => setVw(v => { const cw = ref.current ? ref.current.clientWidth : 0, iw = window.innerWidth; return v.cw === cw && v.iw === iw ? v : { iw, cw } })
    m()
    let t: any = 0
    const on = () => { clearTimeout(t); t = setTimeout(m, 250) }
    window.addEventListener('resize', on)
    // لو المحتوى كان مخفي وقت الرسم (عرض 0) نعيد القياس أول ما يظهر
    const ro = typeof ResizeObserver !== 'undefined' && ref.current ? new ResizeObserver(() => { const cw = ref.current ? ref.current.clientWidth : 0; if (cw) setVw(v => (v.cw ? v : { iw: window.innerWidth, cw })); if (cw && !skinned.current) skinned.current = doSkinRef.current() }) : null
    if (ro && ref.current) ro.observe(ref.current)
    return () => { window.removeEventListener('resize', on); clearTimeout(t); if (ro) ro.disconnect() }
  }, [D])

  // مؤشرات الحسابات العامة للفترة (بتتحمّل بعد الرسم زي القديم)
  const range = dashRange(period), glKey = CUR_CO + '|' + range.from + '|' + range.to + '|' + (D ? D.loadedAt : 0)
  useEffect(() => {
    if (!D) return
    let live = true
    fetchGLTotals(CUR_CO, range.from, range.to).then(d => { if (live) setGl({ key: glKey, d }) }, () => { if (live) setGl({ key: glKey, d: null, err: true }) })
    return () => { live = false }
  }, [glKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const html = useMemo(() => {
    if (!D) return ''
    const cur = gl && gl.key === glKey ? gl : null
    try { return decorate(viewDashboard({ period, hidden, cust, innerWidth: vw.iw, contentWidth: vw.cw, gl: cur ? cur.d : null, glErr: !!(cur && cur.err) })) } catch (e) { console.error(e); return '' }
  }, [D, period, hidden, cust, vw, gl, glKey, tick])

  // igSkin + تمرير زرار الفترة المختارة لمكانه (dxFixPeriodScroll)
  const skinned = useRef(false)
  const doSkin = () => {
    const r = ref.current
    if (!r || !html || !r.offsetHeight) return false // المحتوى مخفي: igSkin بيقيس الارتفاع، فنستنى لحد ما يظهر
    skin(r)
    try { const b = r.querySelector('.dx-periods button.on') as HTMLElement | null; const p = b && b.parentElement; if (b && p && p.scrollWidth > p.clientWidth) b.scrollIntoView({ inline: 'center', block: 'nearest' }) } catch { }
    return true
  }
  const doSkinRef = useRef(doSkin)
  doSkinRef.current = doSkin
  useLayoutEffect(() => { skinned.current = doSkin() }, [html]) // eslint-disable-line react-hooks/exhaustive-deps

  // «آخر تحديث» بيتحسب وقت الرسم — نحدّثه كل دقيقة
  useEffect(() => { const t = setInterval(() => setTick(x => x + 1), 60000); return () => clearInterval(t) }, [])

  const onClick = (e: React.MouseEvent) => {
    const el = (e.target as HTMLElement).closest('[data-dx]') as HTMLElement | null
    if (!el) { goFromHtml(e, nav); return }
    const a = el.dataset.dx, k = el.dataset.k || ''
    if (a === 'hide') { e.preventDefault(); e.stopPropagation(); const s = readHidden(); s.add(k); saveHidden(s); setHidden(s) }
    else if (a === 'toggle') { const s = readHidden(); if ((el as HTMLInputElement).checked) s.delete(k); else s.add(k); saveHidden(s); setHidden(s) }
    else if (a === 'showall') { const s = new Set<string>(); saveHidden(s); setHidden(s) }
    else if (a === 'cust') setCust(c => !c)
    else if (a === 'period') { try { localStorage.setItem(PERIOD_KEY, k) } catch { } setPeriod(k) }
    else if (a === 'print' || a === 'pdf') window.print()
    else if (a === 'refresh') { setGl(null); refreshDash() }
  }

  if (!D) {
    const err = dashFailed()
    return <div className="content" id="content" ref={ref}>{err ? <div className="dx-note">تعذر تحميل بيانات لوحة التحكم — <button type="button" className="dx-link" onClick={() => refreshDash()}>إعادة المحاولة ↻</button></div> : <Html as="div" h={SKEL} style={{ display: 'contents' }} />}</div>
  }
  return <div className="content" id="content" ref={ref} onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />
}
