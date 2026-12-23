import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useSession } from '../../app/session'
import { preCompanies } from '../../lib/legacy/data'
import { CUR_CO } from '../../lib/supabase'
import { applyAppearance } from '../../app/shell/theme'

/*
 * شاشة الدخول — نفس #login في ملف 26 حرفيًا: نفس العناصر والـ ids والكلاسات، والستايل متولّد من نفس قواعد القديم
 * (src/styles/legacy-login.css). الفرق الوحيد: الأزرار المستخبية في القديم (البصمة، أيقونات الإشعارات، الشات) مش منقولة.
 */
// نفس رسائل البرنامج القديم: "أدخل رقم مستخدم صحيح" / "أدخل كلمة المرور"
const schema = z.object({
  no: z.string().trim().refine(v => /^\d+$/.test(v) && parseInt(v, 10) > 0, 'أدخل رقم مستخدم صحيح'),
  pass: z.string().min(1, 'أدخل كلمة المرور'),
})
type F = z.infer<typeof schema>
// نفس saveLogin/restoreSavedLogin في القديم (irongate_saved_login / irongate_remember) بمفاتيح النسخة الجديدة
const SAVED_KEY = 'igr_saved_login', REMEMBER_KEY = 'igr_remember'
const rememberOn = () => { try { return localStorage.getItem(REMEMBER_KEY) !== '0' } catch { return true } }
const readSaved = (): { no?: string; p?: string } => { try { return JSON.parse(localStorage.getItem(SAVED_KEY) || 'null') || {} } catch { return {} } }
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
const BANNER = "\n  <div class=\"lgb-in\">\n    <img id=\"lgBannerLogo\" src=\"img/hm.webp\" alt=\"H2M+ ERP Systems\">\n    <div class=\"lgb-orn\"><i></i><b></b><i></i></div>\n    <div class=\"lgb-tag\">Integrated. Intelligent. Impactful.</div>\n    <div class=\"lgb-cards\"><div><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><ellipse cx=\"12\" cy=\"6\" rx=\"7\" ry=\"3\"/><path d=\"M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6\"/><path d=\"M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6\"/></svg><b>Finance</b><span>Real-time control</span></div><div><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M21 8l-9-5-9 5v8l9 5 9-5V8z\"/><path d=\"M3 8l9 5 9-5M12 13v8\"/></svg><b>Inventory</b><span>Smarter operations</span></div><div><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 20h18\"/><path d=\"M5 16l4-5 4 3 6-8\"/><path d=\"M15 6h4v4\"/></svg><b>Sales</b><span>Faster growth</span></div></div>\n  </div>\n  <svg class=\"lgb-chart\" viewBox=\"0 0 480 170\" preserveAspectRatio=\"none\" aria-hidden=\"true\">\n    <defs><linearGradient id=\"lgbG\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#EDD69E\" stop-opacity=\".30\"/><stop offset=\"1\" stop-color=\"#EDD69E\" stop-opacity=\"0\"/></linearGradient>\n    <filter id=\"lgbF\" x=\"-5%\" y=\"-20%\" width=\"110%\" height=\"140%\"><feGaussianBlur stdDeviation=\"2.2\" result=\"b\"/><feMerge><feMergeNode in=\"b\"/><feMergeNode in=\"SourceGraphic\"/></feMerge></filter></defs>\n    <g stroke=\"#7f95c9\" stroke-opacity=\".16\"><path d=\"M0 40H480M0 80H480M0 120H480\"/><path d=\"M60 0V170M120 0V170M180 0V170M240 0V170M300 0V170M360 0V170M420 0V170\"/></g>\n    <path d=\"M0 160L40 146L80 150L120 122L160 130L200 98L240 108L280 72L320 82L360 46L400 56L440 22L480 8V170H0Z\" fill=\"url(#lgbG)\"/>\n    <path d=\"M0 160L40 146L80 150L120 122L160 130L200 98L240 108L280 72L320 82L360 46L400 56L440 22L480 8\" fill=\"none\" stroke=\"#EDD69E\" stroke-width=\"2\" stroke-linejoin=\"round\" filter=\"url(#lgbF)\"/>\n    <g fill=\"#fff6cf\"><circle cx=\"200\" cy=\"98\" r=\"2.4\"/><circle cx=\"280\" cy=\"72\" r=\"2.4\"/><circle cx=\"360\" cy=\"46\" r=\"2.4\"/><circle cx=\"440\" cy=\"22\" r=\"2.8\"/></g>\n  </svg>\n  <div class=\"lgb-foot\">H2M+ ERP SYSTEMS &bull; PREMIUM BUSINESS SOLUTIONS</div>\n"
const ADMIN_WA = '201005833218'

/*
 * ألوان أزرار القديم (igSkin): على الموبايل زرار الدخول ذهبي و«نسيت كلمة السر» كحلي؛ على الكمبيوتر زرار الدخول
 * بستايله الأصلي و«نسيت كلمة السر» ذهبي — ده اللي بيطلع فعلًا في القديم على المقاسين.
 */
function useDesk() {
  const q = '(min-width: 901px)'
  const [d, setD] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(q).matches)
  useEffect(() => { const m = matchMedia(q), f = () => setD(m.matches); m.addEventListener ? m.addEventListener('change', f) : m.addListener(f); return () => { m.removeEventListener ? m.removeEventListener('change', f) : m.removeListener(f) } }, [])
  return d
}

function DateBar() {
  const d = new Date()
  return <div id="lgDateBar" aria-live="polite"><span id="lgDay">{DAYS[d.getDay()]}</span><i className="lgd-sep"></i><span id="lgDate">{d.getDate()} {MONTHS[d.getMonth()]} {d.getFullYear()}</span></div>
}

/** نفس هيكل #login في ملف 26: شريط التاريخ + البانر (على الكمبيوتر) + الكارت */
function Shell({ title, children, after }: { title: string; children: React.ReactNode; after?: React.ReactNode }) {
  // نفس القديم: خط الصفحة وألوان الثيم على body/:root قبل الدخول كمان
  useLayoutEffect(() => { try { applyAppearance() } catch { } }, [])
  // القديم بيحط html.igmx على الموبايل (≤820) من أول الصفحة، فخط شاشة الدخول على الموبايل Cairo
  useLayoutEffect(() => {
    const m = matchMedia('(max-width: 820px)'), f = () => document.documentElement.classList.toggle('igmx', m.matches)
    f(); m.addEventListener ? m.addEventListener('change', f) : m.addListener(f)
    return () => { m.removeEventListener ? m.removeEventListener('change', f) : m.removeListener(f) }
  }, [])
  return (
    <div id="login" dir="rtl">
      <DateBar />
      <div className="lg-top"></div>
      <div className="lg-banner" aria-hidden="true" dangerouslySetInnerHTML={{ __html: BANNER }} />
      <div className="lg-formwrap">
        <div className="box">
          <span className="logo-frame ig-logo-frame" data-ig-h="132" style={{ boxSizing: 'border-box', height: 132, width: 132, aspectRatio: '1 / 1', borderRadius: '50%', overflow: 'hidden' }}><img id="hmLoginLogo" className="lg-logo lg-hm" alt="H2M+ ERP Systems" title="H2M+ ERP Systems" src="img/hm.webp" style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} /></span>
          <div className="lg-secure"><i></i><span><svg className="ig-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"></path></svg> دخول آمن</span><i></i></div>
          <h2 id="lgCoTitle" style={{ letterSpacing: 0 }}>{title}</h2>
          <div className="sub">نظام الإدارة</div>
          {children}
          <div className="foot"></div>
          <div className="lg-dev">Developed by <b>H2M+ ERP Systems</b></div>
        </div>
      </div>
      {after}
      <div className="lg-by">BY Ahmed Hamdy</div>
    </div>
  )
}

const UserIc = () => <svg className="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
const LockIc = () => <svg className="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
const EyeIc = () => <svg className="ig-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"></path><circle cx="12" cy="12" r="3"></circle></svg>
const SEL: React.CSSProperties = { width: '100%', boxSizing: 'border-box', minHeight: 52, padding: '14px 16px', borderRadius: 12, border: '1px solid rgba(204,172,119,.45)', background: 'rgba(0,0,0,.35)', color: '#fff', font: 'inherit', fontSize: 16, fontWeight: 700, direction: 'rtl', textAlign: 'right', outline: 'none', cursor: 'pointer' }

/** نفس lgForgotOpen/lgForgotSend: بيفتح واتساب برسالة جاهزة للأدمن */
function Forgot({ no0, onClose }: { no0: string; onClose: () => void }) {
  const [no, setNo] = useState(no0)
  const [msg, setMsg] = useState<{ k: 'err' | 'ok'; url?: string } | null>(null)
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { const t = setTimeout(() => ref.current?.focus(), 30); const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }; document.addEventListener('keydown', esc); return () => { clearTimeout(t); document.removeEventListener('keydown', esc) } }, [onClose])
  const send = () => {
    const n = parseInt((no || '').trim(), 10)
    if (!n || n <= 0) { setMsg({ k: 'err' }); ref.current?.focus(); return }
    const url = 'https://wa.me/' + ADMIN_WA + '?text=' + encodeURIComponent('السلام عليكم، نسيت كلمة السر لنظام H2M+.\nرقم المستخدم: ' + n)
    try { window.open(url, '_blank', 'noopener') } catch { }
    setMsg({ k: 'ok', url })
  }
  return (
    <div className="lgfp-ov" id="lgForgotOv" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="lgfp-card" role="dialog" aria-modal="true" aria-labelledby="lgfpT">
        <h3 id="lgfpT">نسيت كلمة السر؟</h3>
        <p>اكتب رقم المستخدم واضغط إرسال — هيفتح واتساب برسالة جاهزة للأدمن علشان يعيد تعيين كلمة السر لك.</p>
        <input ref={ref} id="lgfpNo" type="number" min="1" inputMode="numeric" placeholder="رقم المستخدم" autoComplete="off" value={no} onChange={e => setNo(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); send() } }} />
        <div className={'lgfp-msg' + (msg ? ' ' + msg.k : '')} id="lgfpMsg" role="status" aria-live="polite">
          {msg && msg.k === 'err' && 'أدخل رقم المستخدم'}
          {msg && msg.k === 'ok' && <>اتفتح واتساب برسالة جاهزة للأدمن — ابعتها وهيتواصل معاك. لو ماتفتحش: <a href={msg.url} target="_blank" rel="noopener">اضغط هنا</a> أو كلّم <b dir="ltr">01005833218</b>.</>}
        </div>
        <div className="lgfp-act"><button type="button" className="lgfp-send" id="lgfpSend" onClick={send}>إرسال عبر واتساب</button><button type="button" className="lgfp-x" onClick={onClose}>إلغاء</button></div>
      </div>
    </div>
  )
}

export function LoginPage() {
  const { signIn, bootError } = useSession()
  const [err, setErr] = useState(bootError)
  const [caps, setCaps] = useState(false)
  const [forgot, setForgot] = useState(false)
  const [cos, setCos] = useState<{ code: string; name: string }[]>([])
  const [co, setCo] = useState(CUR_CO)
  const [saved] = useState(readSaved)
  const [rem, setRem] = useState(rememberOn)
  const { register, handleSubmit, getValues, formState: { errors, isSubmitting } } = useForm<F>({ resolver: zodResolver(schema), defaultValues: { no: saved.no || '', pass: saved.p || '' } })
  // الشركات بتتقري قبل الدخول (زي القديم) — لو مقدرناش نقراها بنسيب اختيار الشركة لبعد الدخول
  useEffect(() => { let on = true; preCompanies().then(l => { if (!on) return; setCos(l); setCo(c => (l.some(x => x.code === c) ? c : (l[0] && l[0].code) || '')) }); return () => { on = false } }, [])
  const coName = (cos.find(c => c.code === co) || { name: '' }).name || 'آيرون جيت للتوريدات'
  const fe = errors.no?.message || errors.pass?.message
  const onSubmit = async (v: F) => {
    setErr('')
    try { await signIn(v.no, v.pass, co || undefined) } catch (e: any) { setErr(e && e.message ? e.message : String(e)); return }
    // نفس saveLogin بعد الدخول الناجح
    try { localStorage.setItem(REMEMBER_KEY, rem ? '1' : '0'); if (rem) localStorage.setItem(SAVED_KEY, JSON.stringify({ no: v.no.trim(), p: v.pass })); else localStorage.removeItem(SAVED_KEY) } catch { }
  }
  const capsKey = (e: React.KeyboardEvent<HTMLInputElement>) => { try { setCaps(!!e.getModifierState && e.getModifierState('CapsLock')) } catch { } }
  const passReg = register('pass')
  const desk = useDesk()
  const [show, setShow] = useState(false)
  return (
    <Shell title={coName} after={forgot ? <Forgot no0={getValues('no') || ''} onClose={() => setForgot(false)} /> : null}>
      <form id="loginForm" onSubmit={handleSubmit(onSubmit)} noValidate autoComplete="on" method="post" action="#">
        <div className="login-field">
          <label>رقم المستخدم</label>
          <div className="field-icon-input">
            <input id="loginUserNo" type="text" inputMode="numeric" pattern="[0-9]*" placeholder="1" autoComplete="username" aria-label="رقم المستخدم" {...register('no')} />
            <UserIc />
          </div>
        </div>
        <div className="login-field">
          <label>كلمة المرور</label>
          <div className="field-icon-input">
            <input id="loginPass" type={show ? 'text' : 'password'} placeholder="••••••" autoComplete="current-password" autoCapitalize="off" autoCorrect="off" spellCheck={false} aria-label="كلمة المرور" {...passReg} onKeyDown={capsKey} onKeyUp={capsKey} onBlur={e => { setCaps(false); passReg.onBlur(e) }} />
            <LockIc />
            <button type="button" className="eye" title="إظهار/إخفاء" onClick={() => setShow(s => !s)} aria-label="إظهار أو إخفاء كلمة المرور"><EyeIc /></button>
          </div>
          <div className="lg-caps" id="lgCaps" role="status" aria-live="polite" hidden={!caps}><span>⇪</span> Caps Lock شغال</div>
        </div>
        {cos.length > 0 && <div className="login-field">
          <label>الشركة</label>
          <div className="field-icon-input"><select id="loginCompany" value={co} onChange={e => setCo(e.target.value)} style={SEL} aria-label="الشركة">{cos.map(c => <option key={c.code} value={c.code}>{c.code} — {c.name}</option>)}</select></div>
        </div>}
        <label htmlFor="loginRemember" style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, margin: '2px 2px 14px', cursor: 'pointer', userSelect: 'none' }}><input type="checkbox" id="loginRemember" checked={rem} onChange={e => setRem(e.target.checked)} style={{ width: 16, height: 16, margin: 0, cursor: 'pointer' }} /><span>تذكّرني على هذا الجهاز (رقم المستخدم وكلمة المرور)</span></label>
        <button className={'btn-login' + (desk ? '' : ' igx-b igx-bg') + (isSubmitting ? ' is-busy' : '')} type="submit" disabled={isSubmitting}>{isSubmitting ? 'جارٍ الدخول... ⏳' : 'دخول'}</button>
        <button type="button" className={'lg-forgot igx-b ' + (desk ? 'igx-bg' : 'igx-bn')} id="lgForgot" onClick={() => setForgot(true)}>نسيت كلمة السر؟</button>
      </form>
      <div className="err" id="loginErr" role="alert">{fe || err}</div>
    </Shell>
  )
}

export function CompanyPage() {
  const { companies, pickCompany, signOut } = useSession()
  const [code, setCode] = useState(companies[0]?.code || '')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const go = async () => { setErr(''); setBusy(true); try { await pickCompany(code) } catch (e: any) { setErr(e && e.message ? e.message : String(e)) } finally { setBusy(false) } }
  return (
    <Shell title="اختر الشركة">
      <form id="loginForm" onSubmit={e => { e.preventDefault(); go() }} noValidate>
        {companies.length === 0 ? null : <div className="login-field">
          <label>الشركة</label>
          <div className="field-icon-input"><select id="loginCompany" value={code} onChange={e => setCode(e.target.value)} style={SEL} aria-label="الشركة">{companies.map(c => <option key={c.code} value={c.code}>{c.code} — {c.name}</option>)}</select></div>
        </div>}
        <button className="btn-login igx-b igx-bg" type="submit" disabled={busy || !code}>{busy ? 'جارٍ الدخول... ⏳' : 'دخول'}</button>
        <button type="button" className="lg-forgot igx-b igx-bn" onClick={signOut}>تسجيل الخروج</button>
      </form>
      <div className="err" id="loginErr" role="alert">{companies.length === 0 ? 'مفيش شركات متاحة لحسابك — راجع المدير' : err}</div>
    </Shell>
  )
}
