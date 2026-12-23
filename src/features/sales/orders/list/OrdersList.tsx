import { useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { can } from '../../../../lib/legacy/perm'
import { useWindowVirtualizer } from '@tanstack/react-virtual'
import { ColumnDef, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { S, SaleOrder } from '../../../../lib/legacy/store'
import { custDocOk } from '../../../../lib/legacy/perm'
import { soApprStatus } from '../../../../lib/legacy/rules'
import { fmt, parseDmy, dmy } from '../../../../lib/format'
import { useDesktop } from '../../../../lib/useMedia'
import { useListMaps, useSalesData } from '../hooks'
import { APPR_L, apprCells, ListFilter, ListMaps, emptyFilter, filterRows, lineCount, lineQty, nextSort, partyWithCode, pipeSteps, solCanValue, solDmy, solOrderValue, listPrintDoc, downloadXls } from '../model'
import { PipeMini } from '../components/Status'
import { PrintOverlay } from '../components/PrintOverlay'
import { ErrorState, Skeleton } from '../../../../ui'
import { IExt, IFilter, IPrint, ISearch, IRefresh, IDown } from '../../../../ui/icons'
import { NoAccessError } from '../api'

const dash = (v: string) => v || '—'
const cur = () => (S.settings && (S.settings as any).currency) || 'ج.م'
/** igsCount — نفس صيغة العدد في القديم */
const count = (n: number) => (n === 1 ? 'أمر واحد' : n === 2 ? 'أمرين' : n >= 3 && n <= 10 ? n + ' أوامر' : n + ' أمر')
/** igsStat — نفس حالة الكارت في القديم */
function cardStat(o: SaleOrder): [string, string] {
  if (o.closed) return ['', 'مقفول']
  const c = apprCells(o), s = c ? c.sales : '', a = c ? c.acct : ''
  if (s === 'pending' || a === 'pending') return ['st-pending', 'بانتظار الاعتماد']
  if (s === 'approved' && a === 'approved') return ['st-ok', 'معتمد']
  if (s === 'rejected' || a === 'rejected') return ['st-bad', 'مرفوض']
  return ['st-open', 'مفتوح']
}

/** خانة تاريخ بتقبل الكتابة يوم/شهر/سنة */
function DateInput({ value, onChange, label, className }: { value: string; onChange: (iso: string) => void; label: string; className?: string }) {
  const [txt, setTxt] = useState(value ? dmy(value) : '')
  const commit = () => { const t = txt.trim(); if (!t) { onChange(''); return } const iso = parseDmy(t); if (iso) { onChange(iso); setTxt(dmy(iso)) } else setTxt(value ? dmy(value) : '') }
  return <input className={'ig-inp num ' + (className || '')} style={{ textAlign: 'center' }} aria-label={label} placeholder="يوم/شهر/سنة" inputMode="numeric" value={txt} onChange={e => setTxt(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') commit() }} />
}

interface RowVM { o: SaleOrder; items: number; qty: number; aw: { posted: number; open: number }; val: number; paid: number }

function useLists() {
  const custs = useMemo(() => [...new Set(S.orders.filter(o => custDocOk(o.customer)).map(o => o.customer || '').filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ar')), [])
  const reps = useMemo(() => [...new Set(S.orders.map(o => o.rep || '').filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ar')), [])
  return { custs, reps }
}
const STAT: [string, string][] = [['', 'الكل'], ['open', 'مفتوح'], ['pending', 'بانتظار الاعتماد'], ['closed', 'مقفول']]

// ———————— موبايل (igs) ————————
function MCard({ r, onOpen }: { r: RowVM; onOpen: () => void }) {
  const { o } = r, st = cardStat(o), cv = solCanValue()
  const rows: [string, string][] = [['التاريخ', solDmy(o.date)], ['المورد', o.supplier || ''], ['المندوب', o.rep || ''], ['الكمية', r.qty ? fmt(r.qty) : '']]
  return (
    <div role="button" tabIndex={0} className="igs-card" onClick={onOpen} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen() } }}>
      <div className="hd"><span className="igs-lk">أمر بيع <b className="num">{o.orderNo}</b><IExt s={14} /></span><span className={'igs-st ' + st[0]}>{st[1]}</span></div>
      <div className="nm">{o.customer || '—'}</div>
      {rows.filter(x => x[1]).map(x => <div key={x[0]} className="rw"><span>{x[0]}</span><b className={x[0] === 'التاريخ' || x[0] === 'الكمية' ? 'num' : ''}>{x[1]}</b></div>)}
      {cv && r.val > 0 && <div className="rw tot"><span>قيمة الأمر</span><b className="num">{fmt(r.val)} <small>{cur()}</small></b></div>}
    </div>
  )
}
function MobileList({ rows, onOpen }: { rows: RowVM[]; onOpen: (o: SaleOrder) => void }) {
  const parent = useRef<HTMLDivElement>(null)
  const v = useWindowVirtualizer({ count: rows.length, estimateSize: () => 240, overscan: 6, scrollMargin: parent.current?.offsetTop ?? 0 })
  return (
    <div ref={parent} style={{ height: v.getTotalSize(), position: 'relative' }}>
      {v.getVirtualItems().map(vi => (
        <div key={vi.key} data-index={vi.index} ref={v.measureElement} style={{ position: 'absolute', insetInline: 0, paddingBottom: 10, transform: `translateY(${vi.start - v.options.scrollMargin}px)` }}>
          <MCard r={rows[vi.index]} onOpen={() => onOpen(rows[vi.index].o)} />
        </div>
      ))}
    </div>
  )
}
function MobileView({ rows, f, set, onOpen, onPrint, onXls, refetch, fetching, onNew }: VP) {
  const [open, setOpen] = useState(false)
  const { custs, reps } = useLists()
  const n = [f.from, f.to, f.cust, f.rep].filter(Boolean).length
  return (
    <div className="igs">
      <div className="igs-top">
        {onNew && <button type="button" className="igs-pri igs-new" onClick={onNew}>+ أمر بيع جديد</button>}
        <button type="button" className={onNew ? 'igs-ic' : 'igs-pri'} onClick={onPrint} aria-label="طباعة القائمة"><IPrint s={20} />{onNew ? null : 'طباعة القائمة'}</button>
        <button type="button" className="igs-ic" onClick={onXls} aria-label="تصدير Excel"><span style={{ fontSize: 12, fontWeight: 900 }}>XLS</span></button>
        <button type="button" className="igs-ic" onClick={refetch} disabled={fetching} aria-label="تحديث"><IRefresh s={18} className={fetching ? 'animate-spin' : ''} /></button>
      </div>
      <div className="igs-sr">
        <label className="igs-search"><ISearch s={20} /><input type="search" placeholder="بحث: رقم الأمر / عميل / مورد / مندوب / عنوان" value={f.q} onChange={e => set({ q: e.target.value })} /></label>
        <button type="button" className="igs-flt" onClick={() => setOpen(v => !v)} aria-expanded={open} aria-label="فلاتر"><IFilter s={20} />{n ? <i>{n}</i> : null}</button>
      </div>
      {open && (
        <div className="igs-sheet">
          <label className="full">العميل<select className="ig-inp" value={f.cust} onChange={e => set({ cust: e.target.value })}><option value="">كل العملاء</option>{custs.map(c => <option key={c} value={c}>{partyWithCode(c)}</option>)}</select></label>
          <label className="full">المندوب<select className="ig-inp" value={f.rep} onChange={e => set({ rep: e.target.value })}><option value="">كل المناديب</option>{reps.map(r => <option key={r} value={r}>{r}</option>)}</select></label>
          <label>من تاريخ<DateInput key={'f' + f.from} label="من تاريخ" value={f.from} onChange={v => set({ from: v })} /></label>
          <label>إلى تاريخ<DateInput key={'t' + f.to} label="إلى تاريخ" value={f.to} onChange={v => set({ to: v })} /></label>
          <button type="button" className="ig-btn-navy full" onClick={() => set({ ...emptyFilter, sk: f.sk, sd: f.sd })}>مسح الكل</button>
        </div>
      )}
      <div className="igs-chips" role="tablist">{STAT.map(([v, l]) => <button key={v} type="button" role="tab" aria-selected={f.status === v} className={'igs-chip' + (f.status === v ? ' on' : '')} onClick={() => set({ status: v })}>{l}</button>)}</div>
      <div className="igs-cnt"><span><b>{count(rows.length)}</b></span><span>الأحدث أولًا</span></div>
      {rows.length ? <MobileList rows={rows} onOpen={onOpen} /> : <div className="ig-empty">مفيش أوامر بيع بالفلتر ده</div>}
    </div>
  )
}

// ———————— كمبيوتر ————————
function Kpis() {
  const all = S.orders.filter(o => custDocOk(o.customer)), open = all.filter(o => !o.closed).length
  let pend = 0; try { pend = all.filter(o => soApprStatus(o) === 'pending').length } catch { }
  const k = (l: string, v: number) => <div className="dk-kpi"><span>{l}</span><b className="num">{v}</b></div>
  return <div className="dk-kpis">{k('إجمالي الأوامر', all.length)}{k('مفتوحة', open)}{k('مقفولة', all.length - open)}{k('بانتظار الاعتماد', pend)}</div>
}
function ApprOne({ o, which }: { o: SaleOrder; which: 'sales' | 'acct' }) {
  const c = apprCells(o); const v = c ? c[which] : ''
  return v ? <span className={'dk-chip' + (v === 'approved' ? '' : v === 'rejected' ? ' b' : ' w')}>{APPR_L[v] || v}</span> : <span style={{ color: '#9aa3b2' }}>—</span>
}
function StChip({ o }: { o: SaleOrder }) { return <span className={'dk-chip' + (o.closed ? ' n' : '')}>{o.closed ? 'مقفول' : 'مفتوح'}</span> }

function DesktopTable({ rows, M, f, set, onOpen }: { rows: RowVM[]; M: ListMaps; f: ListFilter; set: (p: Partial<ListFilter>) => void; onOpen: (o: SaleOrder) => void }) {
  const cv = solCanValue()
  const cols = useMemo<ColumnDef<RowVM>[]>(() => {
    const c: ColumnDef<RowVM>[] = [
      { id: 'no', header: 'رقم الأمر', cell: ({ row }) => <span className="no num">#{row.original.o.orderNo}</span> },
      { id: 'date', header: 'التاريخ', cell: ({ row }) => <span className="num">{solDmy(row.original.o.date)}</span> },
      { id: 'cust', header: 'العميل', cell: ({ row }) => partyWithCode(row.original.o.customer || '') },
      { id: 'sup', header: 'المورد', cell: ({ row }) => dash(row.original.o.supplier) },
      { id: 'rep', header: 'المندوب', cell: ({ row }) => dash(row.original.o.rep || '') },
      { id: 'items', header: 'الأصناف', cell: ({ row }) => <span className="num">{row.original.items}</span> },
      { id: 'qty', header: 'الكمية', cell: ({ row }) => <span className="num">{fmt(row.original.qty)}</span> },
      { id: 'aw', header: 'الوزن الفعلي', cell: ({ row }) => { const a = row.original.aw; return <span className="num">{a.posted ? fmt(a.posted, 3) : '—'}{a.open ? <><br /><small className="dk-rem">+{fmt(a.open, 3)} مفتوحة</small></> : null}</span> } },
    ]
    if (cv) c.push(
      { id: 'val', header: 'قيمة الأمر', cell: ({ row }) => <span className="num">{row.original.val > 0 ? fmt(row.original.val) : '—'}</span> },
      { id: 'paid', header: 'المحصل', cell: ({ row }) => <span className="num">{row.original.paid > 0 ? fmt(row.original.paid) : '—'}</span> },
      { id: 'rem', header: 'الباقي', cell: ({ row }) => { const r = row.original, rem = Math.max(0, r.val - r.paid); return <span className={'num' + (r.val > 0 && rem > 0.005 ? ' dk-rem' : '')}>{r.val > 0 && rem > 0.005 ? fmt(rem) : '—'}</span> } },
    )
    c.push(
      { id: 'apprS', header: 'اعتماد المبيعات', enableSorting: false, cell: ({ row }) => <ApprOne o={row.original.o} which="sales" /> },
      { id: 'apprA', header: 'اعتماد الحسابات', enableSorting: false, cell: ({ row }) => <ApprOne o={row.original.o} which="acct" /> },
      { id: 'st', header: 'الحالة', cell: ({ row }) => <StChip o={row.original.o} /> },
      { id: 'pipe', header: 'دورة الصفقة', enableSorting: false, cell: ({ row }) => <PipeMini sm steps={pipeSteps(row.original.o, M, true)} /> },
    )
    return c
  }, [cv, M])
  const table = useReactTable({ data: rows, columns: cols, getCoreRowModel: getCoreRowModel(), manualSorting: true })
  const parent = useRef<HTMLDivElement>(null)
  const v = useWindowVirtualizer({ count: rows.length, estimateSize: () => 45, overscan: 12, scrollMargin: parent.current?.offsetTop ?? 0 })
  const items = v.getVirtualItems(), trs = table.getRowModel().rows
  const padTop = items.length ? items[0].start - v.options.scrollMargin : 0
  const padBot = items.length ? v.getTotalSize() - items[items.length - 1].end : 0
  const tot = rows.reduce((t, r) => ({ q: t.q + r.qty, w: t.w + r.aw.posted, v: t.v + r.val, p: t.p + r.paid }), { q: 0, w: 0, v: 0, p: 0 })
  return (
    <div ref={parent} className="dk-tblw">
      <table className="dk-tbl">
        <thead>{table.getHeaderGroups().map(hg => (
          <tr key={hg.id}>{hg.headers.map(h => {
            const sortable = h.column.columnDef.enableSorting !== false, on = f.sk === h.column.id
            return <th key={h.id}>{sortable ? <button type="button" onClick={() => set(nextSort(f, h.column.id))}>{flexRender(h.column.columnDef.header, h.getContext())}<span className="so">{on ? (f.sd === 'asc' ? '▲' : '▼') : '⇅'}</span></button> : flexRender(h.column.columnDef.header, h.getContext())}</th>
          })}</tr>
        ))}</thead>
        <tbody>
          {padTop > 0 && <tr style={{ height: padTop }} aria-hidden />}
          {items.map(vi => { const r = trs[vi.index]; return (
            <tr key={r.id} data-index={vi.index} ref={v.measureElement} onClick={() => onOpen(r.original.o)}>
              {r.getVisibleCells().map(c => <td key={c.id}>{flexRender(c.column.columnDef.cell, c.getContext())}</td>)}
            </tr>) })}
          {padBot > 0 && <tr style={{ height: padBot }} aria-hidden />}
        </tbody>
        <tfoot><tr>
          <td colSpan={6}>الإجمالي</td>
          <td className="num m">{fmt(tot.q)}</td><td className="num m">{fmt(tot.w, 3)}</td>
          {cv && <><td className="num m">{fmt(tot.v)}</td><td className="num m">{fmt(tot.p)}</td><td className="num m">{fmt(Math.max(0, tot.v - tot.p))}</td></>}
          <td colSpan={4} />
        </tr></tfoot>
      </table>
    </div>
  )
}
function DesktopView({ rows, total, M, f, set, onOpen, onPrint, onXls, refetch, fetching, onNew }: VP & { M: ListMaps; total: number }) {
  return (
    <div>
      <Kpis />
      <div className="dk-acts">
        {onNew && <button type="button" className="ig-btn-gold" onClick={onNew}>+ أمر بيع جديد</button>}
        <button type="button" className="ig-btn-gold" onClick={onXls}>Excel <IDown s={14} /></button>
        <button type="button" className="ig-btn-navy" onClick={onPrint}>طباعة <IPrint s={15} /></button>
        <span className="dk-cnt">{rows.length === total ? `${rows.length} سجل` : `${rows.length} من ${total} سجل`}</span>
        <span style={{ flex: 1 }} />
        <button type="button" className="ig-btn-navy" onClick={refetch} disabled={fetching}><IRefresh s={15} className={fetching ? 'animate-spin' : ''} />{fetching ? 'جاري التحديث…' : 'تحديث'}</button>
      </div>
      <div className="dk-flt">
        <input className="ig-inp q" type="search" placeholder="بحث: رقم الأمر / عميل / مورد / مندوب / عنوان" value={f.q} onChange={e => set({ q: e.target.value })} />
        <select className="ig-inp s" value={f.status} onChange={e => set({ status: e.target.value })} aria-label="الحالة">
          <option value="">كل الحالات</option><option value="open">مفتوح</option><option value="closed">مقفول</option><option value="pending">بانتظار الاعتماد</option>
        </select>
        <DateInput className="d" key={'f' + f.from} label="من تاريخ" value={f.from} onChange={v => set({ from: v })} />
        <DateInput className="d" key={'t' + f.to} label="إلى تاريخ" value={f.to} onChange={v => set({ to: v })} />
        <button type="button" className="ig-btn-navy" onClick={() => set({ ...emptyFilter, sk: f.sk, sd: f.sd })}>مسح الكل</button>
      </div>
      {rows.length === 0 ? <div className="ig-empty" style={{ marginTop: 12 }}>{total ? 'مفيش أوامر بيع بالفلتر ده' : 'لسه مفيش أوامر بيع'}</div> : <DesktopTable rows={rows} M={M} f={f} set={set} onOpen={onOpen} />}
      <div className="dk-show">عرض {rows.length} من {total}</div>
    </div>
  )
}

interface VP { onNew?: () => void; rows: RowVM[]; f: ListFilter; set: (p: Partial<ListFilter>) => void; onOpen: (o: SaleOrder) => void; onPrint: () => void; onXls: () => void; refetch: () => void; fetching: boolean }

export function OrdersListSkeleton() {
  return (
    <div style={{ padding: 12, display: 'grid', gap: 10 }} aria-busy="true" aria-label="جاري التحميل">
      <Skeleton className="h-12" /><Skeleton className="h-11" />
      {[0, 1, 2].map(i => <Skeleton key={i} className="h-52" />)}
    </div>
  )
}

export default function OrdersList() {
  const q = useSalesData()
  const M = useListMaps(q.data?.at)
  const nav = useNavigate()
  const loc = useLocation()
  const [f, setF] = useState<ListFilter>(() => {
    let b: ListFilter = emptyFilter; try { b = { ...emptyFilter, ...JSON.parse(sessionStorage.getItem('ig_sol_f') || '{}') } } catch { }
    const st = (loc.state as { status?: string } | null)?.status // «الأوامر غير المقفولة» من قائمة خيارات الأمر
    return st != null ? { ...emptyFilter, sk: b.sk, sd: b.sd, status: st } : b
  })
  const set = (p: Partial<ListFilter>) => setF(x => { const n = { ...x, ...p }; try { sessionStorage.setItem('ig_sol_f', JSON.stringify(n)) } catch { } return n })
  const desktop = useDesktop()
  const [pr, setPr] = useState('')
  const rows = useMemo<RowVM[]>(() => {
    if (!M) return []
    const cv = solCanValue()
    return filterRows(f, M).map(o => ({ o, items: lineCount(o), qty: lineQty(o), aw: M.aw.get(String(o.id)) || { posted: 0, open: 0 }, val: cv ? solOrderValue(o) : 0, paid: M.paid.get(String(o.id)) || 0 }))
  }, [f, M])

  if (q.isPending) return <OrdersListSkeleton />
  if (q.isError) return q.error instanceof NoAccessError ? <div className="ig-empty" style={{ margin: 12 }}>{q.error.message}</div> : <div style={{ padding: 12 }}><ErrorState error={q.error} onRetry={() => q.refetch()} /></div>
  const total = S.orders.filter(o => custDocOk(o.customer)).length
  const open = (o: SaleOrder) => nav('/orders/' + encodeURIComponent(o.id))
  const fl = () => { const p: string[] = []; if (f.status) p.push(STAT.find(s => s[0] === f.status)?.[1] || ''); if (f.from) p.push('من ' + dmy(f.from)); if (f.to) p.push('إلى ' + dmy(f.to)); if (f.cust) p.push(f.cust); if (f.rep) p.push(f.rep); if (f.q) p.push('بحث: ' + f.q); return p.join(' · ') }
  let canNew = true; try { canNew = can('saleOrder', 'add') } catch { }
  const vp: VP = { onNew: canNew ? () => nav('/orders/new', { state: { fresh: Date.now() } }) : undefined, rows, f, set, onOpen: open, onPrint: () => setPr(listPrintDoc(rows.map(r => r.o), M!, fl())), onXls: () => downloadXls(rows.map(r => r.o), M!), refetch: () => q.refetch(), fetching: q.isFetching }
  return (
    <>
      {desktop ? <DesktopView {...vp} M={M!} total={total} /> : <MobileView {...vp} />}
      {pr && <PrintOverlay html={pr} title="قايمة أوامر البيع" onClose={() => setPr('')} />}
    </>
  )
}
