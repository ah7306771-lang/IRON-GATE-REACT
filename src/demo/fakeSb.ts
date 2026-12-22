// قاعدة بيانات وهمية في الذاكرة — لتجربة الشاشات وأخذ الصور بس (VITE_DEMO=1).
// مش بتدخل في النسخة اللي بتتسلّم، وكل "كتابة" بتتسجل في window.__writes من غير ما تروح لأي سيرفر.
// البيانات دي ملفات محلية مش في git؛ لو مش موجودة (نسخة جديدة من المستودع) الوضع التجريبي بيشتغل فاضي والبناء ما يقعش
const fxMod = import.meta.glob('./data.json', { eager: true, import: 'default' }) as Record<string, any>
const txt = import.meta.glob(['./logo.txt', './stamp.txt'], { eager: true, query: '?raw', import: 'default' }) as Record<string, string>
const fx: any = fxMod['./data.json'] || { company: { name: 'شركة تجريبية' }, settings: {}, customers: [], suppliers: [], diameters: [], itemGroups: [], types: [], warehouses: [], salesDepts: [], salesReps: [] }
const logo = txt['./logo.txt'] || '', stamp = txt['./stamp.txt'] || ''

type Row = Record<string, any>
const F: any = fx
const T: Record<string, Row[]> = {}
const W: any[] = ((window as any).__writes = [])

function seed() {
  T.profiles = [{ id: 'u1', user_no: 1, name: 'أحمد', role: 'admin', active: true, perms: {}, is_consolidated: false, default_company: '01' }]
  T.companies = [{ code: '01', name: F.company.name, is_active: true, address: F.company.address || '', phone: F.company.phone || '', logo_data: logo.trim(), stamp_data: stamp.trim() }]
  T.user_companies = []
  T.customers = F.customers.map((c: any, i: number) => ({ name: c.name, code: c.code, address: c.address, phone: c.phone, contact_person: c.contactPerson, apply_discount_1pct: !!c.applyDiscount1Pct, sort: i }))
  T.suppliers = F.suppliers.map((c: any, i: number) => ({ name: c.name, code: c.code, sort: i }))
  T.diameters = F.diameters.map((c: any, i: number) => ({ name: c.name, group_id: c.g, code: c.code, sort: i }))
  T.item_groups = F.itemGroups.map((c: any, i: number) => ({ id: c.id, name: c.name, sort: i }))
  T.steel_types = F.types.map((n: string, i: number) => ({ name: n, sort: i }))
  T.warehouses = F.warehouses.map((c: any, i: number) => ({ id: c.id, parent_id: c.parentId || null, code: c.code, name: c.name, sort: i }))
  T.sales_departments = F.salesDepts.map((c: any, i: number) => ({ code: c.code, name: c.name, sort: i }))
  T.sales_reps = F.salesReps.map((c: any, i: number) => ({ code: c.code, name: c.name, dept_code: c.deptCode, phone: c.phone, commission_pct: c.commissionPct, sort: i }))
  T.settings = [{ id: 1, data: F.settings }]
  T.sales_services = (F.services || []).map((c: any, i: number) => ({ code: c.code, name: c.name, sort: i }))
  T.app_counters = [{ name: 'soNextNum', value: 120 }]
  T.audit_log = []; T.alert_events = []; T.purchase_orders = []; T.purchase_order_items = []
  // جداول أوامر البيع والبوالص والتحصيلات زي ما راجعة من السيرفر بالظبط (صفوف خام)
  for (const k of ['sale_orders', 'sale_order_items', 'shipments', 'shipment_items', 'treasury_entries', 'sale_order_terms', 'sale_order_payment_plans', 'sale_order_postings']) T[k] = (F.raw?.[k] || []).map((r: Row) => ({ ...r }))
}
seed()

class Q {
  t: string; filters: ((r: Row) => boolean)[] = []; orders: [string, boolean][] = []; rng: [number, number] | null = null
  op: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select'; payload: any = null; opts: any = null; ret = false; one: 0 | 1 | 2 = 0; lim = 0
  constructor(t: string) { this.t = t; if (!T[t]) T[t] = [] }
  select(_c?: string) { this.ret = true; return this }
  eq(c: string, v: any) { this.filters.push(r => String(r[c]) === String(v)); return this }
  neq(c: string, v: any) { this.filters.push(r => String(r[c]) !== String(v)); return this }
  is(c: string, v: any) { this.filters.push(r => (v === null ? r[c] == null : r[c] === v)); return this }
  in(c: string, vs: any[]) { const s = new Set(vs.map(String)); this.filters.push(r => s.has(String(r[c]))); return this }
  gt(c: string, v: any) { this.filters.push(r => Number(r[c]) > Number(v)); return this }
  gte(c: string, v: any) { this.filters.push(r => r[c] >= v); return this }
  order(c: string, o?: any) { this.orders.push([c, !(o && o.ascending === false)]); return this }
  range(a: number, b: number) { this.rng = [a, b]; return this }
  limit(n: number) { this.lim = n; return this }
  maybeSingle() { this.one = 1; return this }
  single() { this.one = 2; return this }
  insert(p: any) { this.op = 'insert'; this.payload = p; return this }
  update(p: any) { this.op = 'update'; this.payload = p; return this }
  upsert(p: any, o?: any) { this.op = 'upsert'; this.payload = p; this.opts = o; return this }
  delete() { this.op = 'delete'; return this }
  private match(r: Row) { return this.filters.every(f => f(r)) }
  run(): { data: any; error: any } {
    const tb = T[this.t]
    let out: Row[] = []
    if (this.op === 'select') {
      out = tb.filter(r => this.match(r))
      for (const [c, asc] of [...this.orders].reverse()) out.sort((a, b) => (String(a[c] ?? '').localeCompare(String(b[c] ?? ''), undefined, { numeric: true })) * (asc ? 1 : -1))
      if (this.rng) out = out.slice(this.rng[0], this.rng[1] + 1)
      if (this.lim) out = out.slice(0, this.lim)
    } else {
      W.push({ table: this.t, op: this.op, payload: this.payload, opts: this.opts })
      const rows: Row[] = Array.isArray(this.payload) ? this.payload : this.payload ? [this.payload] : []
      if (this.op === 'insert') { rows.forEach(r => tb.push({ ...r })); out = rows }
      if (this.op === 'update') { tb.forEach(r => { if (this.match(r)) { Object.assign(r, this.payload); out.push(r) } }) }
      if (this.op === 'delete') { for (let i = tb.length - 1; i >= 0; i--) if (this.match(tb[i])) { out.push(tb[i]); tb.splice(i, 1) } }
      if (this.op === 'upsert') {
        const keys = String((this.opts && this.opts.onConflict) || 'id').split(',').filter(k => k !== 'company_id')
        rows.forEach(r => { const ex = tb.find(x => keys.every(k => String(x[k]) === String(r[k]))); if (ex) Object.assign(ex, r); else tb.push({ ...r }); out.push(ex || r) })
      }
    }
    const data = this.one ? (out[0] ?? null) : (this.op === 'select' || this.ret ? out.map(r => ({ ...r })) : null)
    if (this.one === 2 && !out.length) return { data: null, error: { message: 'no rows' } }
    return { data: data && this.one ? { ...data } : data, error: null }
  }
  then(res: any, rej?: any) { return new Promise(r => setTimeout(() => r(this.run()), 30)).then(res, rej) }
}

export function createFake() {
  return {
    from: (t: string) => new Q(t),
    rpc: async (fn: string) => {
      W.push({ rpc: fn })
      if (fn === 'company_access_check') return { data: true, error: null }
      if (fn === 'ig_purchase_next_number') return { data: 'PO-' + (T.purchase_orders.length + 1), error: null }
      return { data: null, error: null }
    },
    auth: {
      signInWithPassword: async ({ email, password }: any) => (email === 'u1@irongate.app' && password ? { data: { user: { id: 'u1' } }, error: null } : { data: null, error: { message: 'bad' } }),
      signOut: async () => ({ error: null }),
      getSession: async () => ({ data: { session: null } }),
    },
  }
}
