import { createClient, SupabaseClient } from '@supabase/supabase-js'

// العنوان والمفتاح من .env بس (مشروع TEST). مفيش أي مفتاح مكتوب في الكود.
const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY_ = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const envReady = !!(URL_ && KEY_)

export let CUR_CO = sessionStorage.getItem('ig_react_co') || ''
export function setCo(c: string) { CUR_CO = c; try { sessionStorage.setItem('ig_react_co', c) } catch { } }

// نفس غلاف upsert في البرنامج القديم (company_id في مفتاح التعارض). المرحلة الأولى قراءة بس، بس الغلاف بيفضل زي القديم.
const NO_SCOPE = ['push_subscriptions', 'push_subscriptions_ops', 'profiles', 'companies', 'user_companies', 'sales_services']
const SINGLE = ['settings', 'gl_settings', 'fa_settings']
function wrap(raw: any): any {
  const from0 = raw.from.bind(raw)
  raw.from = (t: string) => {
    const q = from0(t)
    if (NO_SCOPE.includes(t)) return q
    const up = q.upsert.bind(q)
    q.upsert = (rows: any, opts?: any) => {
      if (opts && opts.onConflict && !/company_id/.test(opts.onConflict)) {
        const oc = String(opts.onConflict)
        const keep = SINGLE.includes(t) ? false : oc === 'id' || /(^|,)[a-z_]*_id(,|$)/.test(oc) || /(^|,)id(,|$)/.test(oc)
        if (!keep) opts = Object.assign({}, opts, { onConflict: 'company_id,' + oc })
      }
      return up(rows, opts)
    }
    return q
  }
  return raw
}

let client: SupabaseClient | any = null
export async function initSb() {
  if (client) return client
  if (import.meta.env.VITE_DEMO === '1') {
    // بيانات تجربة للفحص البصري بس — مش بتدخل في نسخة التسليم
    const m = await import('../demo/fakeSb')
    client = wrap(m.createFake())
    return client
  }
  if (!envReady) throw new Error('VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY مش موجودين في .env')
  client = wrap(createClient(URL_!, KEY_!, {
    // البرنامج القديم بيحفظ الجلسة في sessionStorage (لكل تبويب) — نفس الطريقة هنا
    auth: { persistSession: true, autoRefreshToken: true, storage: window.sessionStorage },
    global: { fetch: (u: any, o: any) => { const h = new Headers((o && o.headers) || {}); if (CUR_CO) h.set('x-company-id', CUR_CO); return fetch(u, { ...o, headers: h }) } },
  }))
  return client
}
export const sb = () => client as any
