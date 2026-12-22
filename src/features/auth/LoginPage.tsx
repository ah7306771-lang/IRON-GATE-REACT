import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useSession } from '../../app/session'
import { preCompanies } from '../../lib/legacy/data'
import { IUser, ILock, IEye, IEyeOff, IShield, IDb, IBox, IChart, IOut } from '../../ui/icons'

// نفس رسائل البرنامج القديم: "أدخل رقم مستخدم صحيح" / "أدخل كلمة المرور"
const schema = z.object({
  no: z.string().trim().refine(v => /^\d+$/.test(v) && parseInt(v, 10) > 0, 'أدخل رقم مستخدم صحيح'),
  pass: z.string().min(1, 'أدخل كلمة المرور'),
})
type F = z.infer<typeof schema>
const REM = 'igx_react_user_no'
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']

/** نفس هيكل شاشة الدخول في ملف 26: بانر على الكمبيوتر + كارت الدخول */
function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  const d = new Date()
  return (
    <div className="lg" dir="rtl">
      <div className="lg-banner" aria-hidden="true">
        <div className="lgb-in">
          <img src="img/hm.webp" alt="" />
          <div className="lgb-orn"><i /></div>
          <div className="lgb-tag">Integrated. Intelligent. Impactful.</div>
          <div className="lgb-cards">
            <div className="lgb-card"><IDb s={28} sw={1.8} /><b>Finance</b><span>Real-time control</span></div>
            <div className="lgb-card"><IBox s={28} sw={1.8} /><b>Inventory</b><span>Smarter operations</span></div>
            <div className="lgb-card"><IChart s={28} sw={1.8} /><b>Sales</b><span>Faster growth</span></div>
          </div>
        </div>
        <svg className="lgb-chart" viewBox="0 0 900 180" preserveAspectRatio="none"><polyline points="0,165 120,150 210,120 300,132 365,95 430,108 515,70 600,82 700,48 790,58 900,12" fill="none" stroke="#d9b45a" strokeWidth="2.5" /><g fill="#f4d77b">{[[210, 120], [365, 95], [515, 70], [700, 48]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.5" />)}</g></svg>
        <div className="lgb-foot">H2M+ ERP SYSTEMS • PREMIUM BUSINESS SOLUTIONS</div>
      </div>
      <div className="lg-side">
        <div className="lg-date"><b>{DAYS[d.getDay()]}</b><i /><span>{d.getDate()} {MONTHS[d.getMonth()]} {d.getFullYear()}</span></div>
        <div className="lg-wrap">
          <div className="lg-box">
            <div className="lg-sec"><IShield s={13} /><span>دخول آمن</span></div>
            <h2>{title}</h2>
            <div className="lg-sub">نظام الإدارة</div>
            {children}
            <div className="lg-dev">Developed by <b>H2M+ ERP Systems</b></div>
          </div>
        </div>
        <div className="lg-brand"><img src="img/hm.webp" alt="" /><div className="t1">H2M+ ERP SYSTEMS • PREMIUM BUSINESS SOLUTIONS</div><div className="t2">BY Ahmed Hamdy</div></div>
      </div>
    </div>
  )
}

export function LoginPage() {
  const { signIn, bootError } = useSession()
  const [err, setErr] = useState(bootError)
  const [note, setNote] = useState('')
  const [eye, setEye] = useState(false)
  const [cos, setCos] = useState<{ code: string; name: string }[]>([])
  const [co, setCo] = useState('')
  const [saved] = useState(() => { try { return localStorage.getItem(REM) || '' } catch { return '' } })
  const [rem, setRem] = useState(!!saved)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<F>({ resolver: zodResolver(schema), defaultValues: { no: saved, pass: '' } })
  // الشركات بتتقري قبل الدخول (زي القديم) — لو مقدرناش نقراها بنسيب اختيار الشركة لبعد الدخول
  useEffect(() => { let on = true; preCompanies().then(l => { if (!on) return; setCos(l); setCo(c => c || (l[0] && l[0].code) || '') }); return () => { on = false } }, [])
  const coName = (cos.find(c => c.code === co) || { name: '' }).name || 'آيرون جيت للتوريدات'
  const onSubmit = async (v: F) => {
    setErr(''); setNote('')
    try { if (rem) localStorage.setItem(REM, v.no.trim()); else localStorage.removeItem(REM) } catch { }
    try { await signIn(v.no, v.pass, co || undefined) } catch (e: any) { setErr(e && e.message ? e.message : String(e)) }
  }
  return (
    <Shell title={coName}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="lg-f"><label htmlFor="lgNo">رقم المستخدم</label>
          <div className="lg-in"><IUser s={20} className="ic" /><input id="lgNo" inputMode="numeric" autoComplete="username" placeholder="1" {...register('no')} /></div></div>
        {errors.no && <p className="lg-err">{errors.no.message}</p>}
        <div className="lg-f"><label htmlFor="lgPass">كلمة المرور</label>
          <div className="lg-in"><ILock s={20} className="ic" /><input id="lgPass" type={eye ? 'text' : 'password'} autoComplete="current-password" placeholder="••••••" {...register('pass')} />
            <button type="button" className="lg-eye" aria-label={eye ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'} onClick={() => setEye(!eye)}>{eye ? <IEyeOff s={20} /> : <IEye s={20} />}</button></div></div>
        {errors.pass && <p className="lg-err">{errors.pass.message}</p>}
        {cos.length > 0 && <div className="lg-f"><label htmlFor="lgCo">الشركة</label>
          <div className="lg-in"><select id="lgCo" value={co} onChange={e => setCo(e.target.value)}>{cos.map(c => <option key={c.code} value={c.code}>{c.code} — {c.name}</option>)}</select></div></div>}
        <div className="lg-rem"><label><input type="checkbox" checked={rem} onChange={e => setRem(e.target.checked)} />تذكّرني على هذا الجهاز (رقم المستخدم)</label></div>
        {err && <p role="alert" className="lg-err">{err}</p>}
        <button type="submit" className="lg-go" disabled={isSubmitting}>{isSubmitting ? 'جاري الدخول…' : 'دخول ←'}</button>
        <div className="lg-fgw"><button type="button" className="lg-fg" onClick={() => setNote('تغيير كلمة السر من البرنامج الحالي أو من المدير — النسخة دي للعرض بس.')}>نسيت كلمة السر؟</button></div>
        {note && <p className="lg-note">{note}</p>}
      </form>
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
      {companies.length === 0 ? (
        <p className="lg-err">مفيش شركات متاحة لحسابك — راجع المدير</p>
      ) : (
        <>
          <div className="lg-f"><label htmlFor="lgCo2">الشركة</label>
            <div className="lg-in"><select id="lgCo2" value={code} onChange={e => setCode(e.target.value)}>{companies.map(c => <option key={c.code} value={c.code}>{c.code} — {c.name}</option>)}</select></div></div>
          {err && <p role="alert" className="lg-err">{err}</p>}
          <button type="button" className="lg-go" onClick={go} disabled={busy || !code}>{busy ? 'جاري الدخول…' : 'دخول ←'}</button>
        </>
      )}
      <div className="lg-fgw"><button type="button" className="lg-fg" onClick={signOut}><IOut s={14} /> تسجيل الخروج</button></div>
    </Shell>
  )
}
