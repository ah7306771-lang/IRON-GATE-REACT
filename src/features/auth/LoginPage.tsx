import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useSession } from '../../app/session'
import { Button, Field, Input, Select } from '../../ui'

// نفس رسائل البرنامج القديم: "أدخل رقم مستخدم صحيح" / "أدخل كلمة المرور"
const schema = z.object({
  no: z.string().trim().refine(v => /^\d+$/.test(v) && parseInt(v, 10) > 0, 'أدخل رقم مستخدم صحيح'),
  pass: z.string().min(1, 'أدخل كلمة المرور'),
})
type F = z.infer<typeof schema>

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh items-start justify-center bg-navy px-4 pt-[12vh]">
      <div className="w-full max-w-sm rounded-card border border-gold-border/40 bg-white p-5 shadow-xl">
        <div className="mb-4 text-center">
          <div className="text-lg font-bold text-navy">آيرون جيت للتوريدات</div>
          <div className="text-xs text-ink-soft">أوامر البيع — النسخة الجديدة</div>
        </div>
        {children}
      </div>
    </div>
  )
}

export function LoginPage() {
  const { signIn, bootError } = useSession()
  const [err, setErr] = useState(bootError)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<F>({ resolver: zodResolver(schema), defaultValues: { no: '', pass: '' } })
  const onSubmit = async (v: F) => { setErr(''); try { await signIn(v.no, v.pass) } catch (e: any) { setErr(e && e.message ? e.message : String(e)) } }
  return (
    <Shell>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
        <Field label="رقم المستخدم"><Input inputMode="numeric" autoComplete="username" {...register('no')} /></Field>
        {errors.no && <p className="text-xs text-bad">{errors.no.message}</p>}
        <Field label="كلمة المرور"><Input type="password" autoComplete="current-password" {...register('pass')} /></Field>
        {errors.pass && <p className="text-xs text-bad">{errors.pass.message}</p>}
        {err && <p role="alert" className="rounded-card bg-bad-bg p-2 text-sm text-bad">{err}</p>}
        <Button type="submit" variant="gold" className="w-full" disabled={isSubmitting}>{isSubmitting ? 'جاري الدخول…' : 'دخول'}</Button>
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
    <Shell>
      {companies.length === 0 ? (
        <p className="mb-3 text-sm text-bad">مفيش شركات متاحة لحسابك — راجع المدير</p>
      ) : (
        <div className="space-y-3">
          <Field label="اختر الشركة">
            <Select value={code} onChange={e => setCode(e.target.value)}>{companies.map(c => <option key={c.code} value={c.code}>{c.code} — {c.name}</option>)}</Select>
          </Field>
          {err && <p role="alert" className="rounded-card bg-bad-bg p-2 text-sm text-bad">{err}</p>}
          <Button variant="gold" className="w-full" onClick={go} disabled={busy || !code}>{busy ? 'جاري الدخول…' : 'دخول'}</Button>
        </div>
      )}
      <Button variant="plain" className="mt-2 w-full" onClick={signOut}>تسجيل الخروج</Button>
    </Shell>
  )
}
