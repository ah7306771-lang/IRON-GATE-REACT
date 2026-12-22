import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { initSb, sb, CUR_CO, setCo } from '../lib/supabase'
import { S, Profile } from '../lib/legacy/store'
import { login as legacyLogin, loadCompanies, enterCompany, LoginError } from '../lib/legacy/data'

// الدخول — نفس طريقة البرنامج القديم: رقم المستخدم + كلمة المرور على Supabase auth، وبعدين اختيار الشركة.
type Phase = 'boot' | 'login' | 'company' | 'ready'
interface Co { code: string; name: string }
interface SessionCtx {
  phase: Phase; user: Profile | null; companies: Co[]; co: string; bootError: string
  signIn: (no: string, pass: string, co?: string) => Promise<void>
  pickCompany: (code: string) => Promise<void>
  signOut: () => Promise<void>
}
const Ctx = createContext<SessionCtx>(null as any)
export const useSession = () => useContext(Ctx)

async function profileFor(uid: string): Promise<Profile | null> {
  const p = await sb().from('profiles').select('id,user_no,name,role,active,must_change,perms,is_consolidated,default_company').eq('id', uid).maybeSingle()
  if (p.error || !p.data || p.data.active === false) return null
  const d = p.data
  return { id: d.id, no: d.user_no, name: d.name, role: d.role, active: d.active, perms: d.perms || {}, isConsolidated: d.is_consolidated, defaultCompany: d.default_company || '' }
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [phase, setPhase] = useState<Phase>('boot')
  const [user, setUser] = useState<Profile | null>(null)
  const [companies, setCompanies] = useState<Co[]>([])
  const [co, setCoState] = useState('')
  const [bootError, setBootError] = useState('')

  const afterLogin = useCallback(async (u: Profile, preferCo?: string) => {
    S.user = u; setUser(u)
    const list = await loadCompanies(u); setCompanies(list)
    const want = preferCo && list.some((c: Co) => c.code === preferCo) ? preferCo : list.length === 1 ? list[0].code : ''
    if (want) { await enterCompany(want); setCoState(want); setPhase('ready') } else setPhase('company')
  }, [])

  useEffect(() => {
    let off = false
    ;(async () => {
      try {
        await initSb()
        const s = await sb().auth.getSession()
        const uid = s.data && s.data.session && s.data.session.user && s.data.session.user.id
        if (!uid) { if (!off) setPhase('login'); return }
        const u = await profileFor(uid)
        if (!u) { await sb().auth.signOut(); if (!off) setPhase('login'); return }
        if (!off) await afterLogin(u, CUR_CO)
      } catch (e: any) { if (!off) { setBootError(e && e.message ? e.message : String(e)); setPhase('login') } }
    })()
    return () => { off = true }
  }, [afterLogin])

  const signIn = useCallback(async (no: string, pass: string, coPick?: string) => { const u = await legacyLogin(no, pass); await afterLogin(u, coPick || CUR_CO) }, [afterLogin])
  const pickCompany = useCallback(async (code: string) => { await enterCompany(code); setCoState(code); setPhase('ready') }, [])
  const signOut = useCallback(async () => { try { await sb().auth.signOut() } catch { } S.user = null; setUser(null); setCo(''); setCoState(''); setPhase('login') }, [])

  return <Ctx.Provider value={{ phase, user, companies, co, bootError, signIn, pickCompany, signOut }}>{children}</Ctx.Provider>
}
export { LoginError }
