import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useWindowVirtualizer } from '@tanstack/react-virtual'
import { ColumnDef, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { S, SaleOrder } from '../../../../lib/legacy/store'
import { custDocOk } from '../../../../lib/legacy/perm'
import { soApprStatus } from '../../../../lib/legacy/rules'
import { fmt, parseDmy, dmy } from '../../../../lib/format'
import { useListMaps, useSalesData } from '../hooks'
import { APPR_L, apprCells, apprTone, ListFilter, ListMaps, emptyFilter, filterRows, lineCount, lineQty, nextSort, partyWithCode, pipeSteps, solCanValue, solDmy, solOrderValue } from '../model'
import { ApprBadges, PipeMini, StatusBadge } from '../components/Status'
import { Badge, Button, Card, Empty, ErrorState, Field, Input, Select, Skeleton, cx } from '../../../../ui'
import { NoAccessError } from '../api'

const dash = (v: string) => v || '—'
const useDesktop = () => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches

/** خانة تاريخ بتقبل الكتابة يوم/شهر/سنة */
function DateInput({ value, onChange, label }: { value: string; onChange: (iso: string) => void; label: string }) {
  const [txt, setTxt] = useState(value ? dmy(value) : '')
  const commit = () => { const t = txt.trim(); if (!t) { onChange(''); return } const iso = parseDmy(t); if (iso) { onChange(iso); setTxt(dmy(iso)) } else setTxt(value ? dmy(value) : '') }
  return <Input aria-label={label} placeholder="يوم/شهر/سنة" inputMode="numeric" value={txt} onChange={e => setTxt(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') commit() }} />
}

function Kpis() {
  const all = S.orders.filter(o => custDocOk(o.customer)), open = all.filter(o => !o.closed).length
  let pend = 0; try { pend = all.filter(o => soApprStatus(o) === 'pending').length } catch { }
  const k = (l: string, v: number) => (
    <div className="min-w-0 rounded-card border border-line bg-white px-3 py-2"><div className="truncate text-[11px] text-ink-soft">{l}</div><div className="num text-lg font-bold text-navy">{v}</div></div>
  )
  return <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{k('إجمالي الأوامر', all.length)}{k('مفتوحة', open)}{k('مقفولة', all.length - open)}{k('بانتظار الاعتماد', pend)}</div>
}

function Filters({ f, set }: { f: ListFilter; set: (p: Partial<ListFilter>) => void }) {
  const [open, setOpen] = useState(false)
  const custs = useMemo(() => [...new Set(S.orders.filter(o => custDocOk(o.customer)).map(o => o.customer || '').filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ar')), [])
  const reps = useMemo(() => [...new Set(S.orders.map(o => o.rep || '').filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ar')), [])
  const n = [f.status, f.from, f.to, f.cust, f.rep].filter(Boolean).length
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input className="flex-1" type="search" placeholder="بحث: رقم الأمر / عميل / مورد / مندوب / عنوان" value={f.q} onChange={e => set({ q: e.target.value })} />
        <Button onClick={() => setOpen(v => !v)} aria-expanded={open} className="lg:hidden">فلاتر{n ? <Badge tone="navy">{n}</Badge> : null}</Button>
      </div>
      <div className={cx('grid grid-cols-2 gap-2 lg:grid-cols-6', !open && 'hidden lg:grid')}>
        <Field label="الحالة">
          <Select value={f.status} onChange={e => set({ status: e.target.value })}>
            <option value="">كل الحالات</option><option value="open">مفتوح</option><option value="closed">مقفول</option><option value="pending">بانتظار الاعتماد</option>
          </Select>
        </Field>
        <Field label="العميل">
          <Select value={f.cust} onChange={e => set({ cust: e.target.value })}><option value="">كل العملاء</option>{custs.map(c => <option key={c} value={c}>{partyWithCode(c)}</option>)}</Select>
        </Field>
        <Field label="المندوب">
          <Select value={f.rep} onChange={e => set({ rep: e.target.value })}><option value="">كل المناديب</option>{reps.map(r => <option key={r} value={r}>{r}</option>)}</Select>
        </Field>
        <Field label="من تاريخ"><DateInput key={'f' + f.from} label="من تاريخ" value={f.from} onChange={v => set({ from: v })} /></Field>
        <Field label="إلى تاريخ"><DateInput key={'t' + f.to} label="إلى تاريخ" value={f.to} onChange={v => set({ to: v })} /></Field>
        <div className="flex items-end"><Button className="w-full" onClick={() => set({ ...emptyFilter, sk: f.sk, sd: f.sd })}>مسح الكل</Button></div>
      </div>
    </div>
  )
}

interface RowVM { o: SaleOrder; items: number; qty: number; aw: { posted: number; open: number }; val: number; paid: number }

function OrderCard({ r, M, onOpen }: { r: RowVM; M: ListMaps; onOpen: () => void }) {
  const { o } = r, cv = solCanValue(), rem = Math.max(0, r.val - r.paid)
  return (
    <button type="button" onClick={onOpen} className="block w-full rounded-card border border-line bg-white p-3 text-start shadow-sm active:bg-navy-50">
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-gold-text">#{o.orderNo}</span>
        <span className="flex items-center gap-1.5"><span className="num text-xs text-ink-soft">{solDmy(o.date)}</span><StatusBadge o={o} /></span>
      </div>
      <div className="mt-1 truncate text-sm font-semibold">{partyWithCode(o.customer || '')}</div>
      <div className="truncate text-xs text-ink-soft">المورد: {dash(o.supplier)} · المندوب: {dash(o.rep || '')}</div>
      <div className="mt-2 grid grid-cols-3 gap-1 text-center text-xs">
        <div className="rounded bg-page py-1"><div className="text-ink-mute">الأصناف</div><div className="num font-semibold">{r.items}</div></div>
        <div className="rounded bg-page py-1"><div className="text-ink-mute">الكمية</div><div className="num font-semibold">{fmt(r.qty)}</div></div>
        <div className="rounded bg-page py-1"><div className="text-ink-mute">الوزن الفعلي</div><div className="num font-semibold">{r.aw.posted ? fmt(r.aw.posted, 3) : '—'}</div>{r.aw.open ? <div className="num text-[10px] text-warn">+{fmt(r.aw.open, 3)} مفتوحة</div> : null}</div>
      </div>
      {cv && (
        <div className="mt-1 grid grid-cols-3 gap-1 text-center text-xs">
          <div className="rounded bg-page py-1"><div className="text-ink-mute">قيمة الأمر</div><div className="num font-semibold">{r.val > 0 ? fmt(r.val) : '—'}</div></div>
          <div className="rounded bg-page py-1"><div className="text-ink-mute">المحصّل</div><div className="num font-semibold">{r.paid > 0 ? fmt(r.paid) : '—'}</div></div>
          <div className="rounded bg-page py-1"><div className="text-ink-mute">الباقي</div><div className={cx('num font-semibold', r.val > 0 && (rem > 0.005 ? 'text-bad' : 'text-ok'))}>{r.val > 0 ? fmt(rem) : '—'}</div></div>
        </div>
      )}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <span className="flex flex-wrap gap-2"><ApprBadges o={o} labels /></span>
        <PipeMini steps={pipeSteps(o, M, true)} />
      </div>
    </button>
  )
}

function DesktopTable({ rows, M, f, set, onOpen }: { rows: RowVM[]; M: ListMaps; f: ListFilter; set: (p: Partial<ListFilter>) => void; onOpen: (o: SaleOrder) => void }) {
  const cv = solCanValue()
  const cols = useMemo<ColumnDef<RowVM>[]>(() => {
    const c: ColumnDef<RowVM>[] = [
      { id: 'no', header: 'رقم الأمر', cell: ({ row }) => <strong className="text-gold-text">#{row.original.o.orderNo}</strong> },
      { id: 'date', header: 'التاريخ', cell: ({ row }) => <span className="num whitespace-nowrap">{solDmy(row.original.o.date)}</span> },
      { id: 'cust', header: 'العميل', cell: ({ row }) => <span className="inline-block min-w-[6.5rem] whitespace-normal">{partyWithCode(row.original.o.customer || '')}</span> },
      { id: 'sup', header: 'المورد', cell: ({ row }) => <span className="inline-block min-w-[4.5rem] whitespace-normal">{dash(row.original.o.supplier)}</span> },
      { id: 'rep', header: 'المندوب', cell: ({ row }) => <span className="inline-block min-w-[4.5rem] whitespace-normal">{dash(row.original.o.rep || '')}</span> },
      { id: 'items', header: 'الأصناف', cell: ({ row }) => <span className="num">{row.original.items}</span> },
      { id: 'qty', header: 'الكمية', cell: ({ row }) => <span className="num">{fmt(row.original.qty)}</span> },
      { id: 'aw', header: 'الوزن الفعلي', cell: ({ row }) => { const a = row.original.aw; return <span className="num">{a.posted ? fmt(a.posted, 3) : '—'}{a.open ? <><br /><small className="text-warn">+{fmt(a.open, 3)} مفتوحة</small></> : null}</span> } },
    ]
    if (cv) c.push(
      { id: 'val', header: 'قيمة الأمر', cell: ({ row }) => <span className="num">{row.original.val > 0 ? fmt(row.original.val) : '—'}</span> },
      { id: 'paid', header: 'المحصّل', cell: ({ row }) => <span className="num">{row.original.paid > 0 ? fmt(row.original.paid) : '—'}</span> },
      { id: 'rem', header: 'الباقي', cell: ({ row }) => { const r = row.original, rem = Math.max(0, r.val - r.paid); return <span className={cx('num', r.val > 0 && (rem > 0.005 ? 'text-bad' : 'text-ok'))}>{r.val > 0 ? fmt(rem) : '—'}</span> } },
    )
    c.push(
      { id: 'apprS', header: 'اعتماد المبيعات', enableSorting: false, cell: ({ row }) => <ApprOne o={row.original.o} which="sales" /> },
      { id: 'apprA', header: 'اعتماد الحسابات', enableSorting: false, cell: ({ row }) => <ApprOne o={row.original.o} which="acct" /> },
      { id: 'st', header: 'الحالة', cell: ({ row }) => <StatusBadge o={row.original.o} /> },
      { id: 'pipe', header: 'الدورة', enableSorting: false, cell: ({ row }) => <PipeMini sm steps={pipeSteps(row.original.o, M, true)} /> },
    )
    return c
  }, [cv, M])
  const table = useReactTable({ data: rows, columns: cols, getCoreRowModel: getCoreRowModel(), manualSorting: true })
  const parent = useRef<HTMLDivElement>(null)
  const v = useWindowVirtualizer({ count: rows.length, estimateSize: () => 52, overscan: 12, scrollMargin: parent.current?.offsetTop ?? 0 })
  const items = v.getVirtualItems(), trs = table.getRowModel().rows
  const padTop = items.length ? items[0].start - v.options.scrollMargin : 0
  const padBot = items.length ? v.getTotalSize() - items[items.length - 1].end : 0
  const tot = rows.reduce((t, r) => ({ q: t.q + r.qty, w: t.w + r.aw.posted, v: t.v + r.val, p: t.p + r.paid }), { q: 0, w: 0, v: 0, p: 0 })
  return (
    <div ref={parent} className="overflow-x-auto rounded-card border border-line bg-white">
      <table className="w-full border-collapse text-sm">
        <thead className="sticky top-0 z-10">
          {table.getHeaderGroups().map(hg => (
            <tr key={hg.id}>{hg.headers.map(h => {
              const sortable = h.column.columnDef.enableSorting !== false, on = f.sk === h.column.id
              return (
                <th key={h.id} className="whitespace-nowrap border-b border-line bg-navy-50 px-1 py-2 text-center text-xs font-bold text-navy">
                  {sortable ? <button type="button" className="inline-flex items-center gap-1" onClick={() => set(nextSort(f, h.column.id))}>{flexRender(h.column.columnDef.header, h.getContext())}<span className="text-[10px]">{on ? (f.sd === 'asc' ? '▲' : '▼') : '↕'}</span></button> : flexRender(h.column.columnDef.header, h.getContext())}
                </th>
              )
            })}</tr>
          ))}
        </thead>
        <tbody>
          {padTop > 0 && <tr style={{ height: padTop }} aria-hidden />}
          {items.map(vi => { const r = trs[vi.index]; return (
            <tr key={r.id} data-index={vi.index} ref={v.measureElement} className="cursor-pointer hover:bg-gold-soft/50" onClick={() => onOpen(r.original.o)}>
              {r.getVisibleCells().map(c => <td key={c.id} className="whitespace-nowrap border-b border-line px-1 py-1.5 text-center align-middle text-[13px] font-semibold">{flexRender(c.column.columnDef.cell, c.getContext())}</td>)}
            </tr>) })}
          {padBot > 0 && <tr style={{ height: padBot }} aria-hidden />}
        </tbody>
        <tfoot>
          <tr className="font-bold text-gold-text">
            <td colSpan={6} className="px-2 py-2 text-left">الإجمالي</td>
            <td className="num px-2 text-center">{fmt(tot.q)}</td><td className="num px-2 text-center">{fmt(tot.w, 3)}</td>
            {cv && <><td className="num px-2 text-center">{fmt(tot.v)}</td><td className="num px-2 text-center">{fmt(tot.p)}</td><td className="num px-2 text-center">{fmt(Math.max(0, tot.v - tot.p))}</td></>}
            <td colSpan={4} />
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
function ApprOne({ o, which }: { o: SaleOrder; which: 'sales' | 'acct' }) {
  const c = apprCells(o); const v = c ? c[which] : ''
  return v ? <Badge tone={apprTone(v)}>{APPR_L[v] || v}</Badge> : <span className="text-ink-mute">—</span>
}

function MobileList({ rows, M, onOpen }: { rows: RowVM[]; M: ListMaps; onOpen: (o: SaleOrder) => void }) {
  const parent = useRef<HTMLDivElement>(null)
  const v = useWindowVirtualizer({ count: rows.length, estimateSize: () => 230, overscan: 6, scrollMargin: parent.current?.offsetTop ?? 0 })
  return (
    <div ref={parent} style={{ height: v.getTotalSize(), position: 'relative' }}>
      {v.getVirtualItems().map(vi => (
        <div key={vi.key} data-index={vi.index} ref={v.measureElement} className="absolute inset-x-0 pb-2" style={{ transform: `translateY(${vi.start - v.options.scrollMargin}px)` }}>
          <OrderCard r={rows[vi.index]} M={M} onOpen={() => onOpen(rows[vi.index].o)} />
        </div>
      ))}
    </div>
  )
}

export function OrdersListSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="جاري التحميل">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-14" />)}</div>
      <Skeleton className="h-10" />
      {[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-36" />)}
    </div>
  )
}

export default function OrdersList() {
  const q = useSalesData()
  const M = useListMaps(q.data?.at)
  const nav = useNavigate()
  const [f, setF] = useState<ListFilter>(() => { try { return { ...emptyFilter, ...JSON.parse(sessionStorage.getItem('ig_sol_f') || '{}') } } catch { return emptyFilter } })
  const set = (p: Partial<ListFilter>) => setF(x => { const n = { ...x, ...p }; try { sessionStorage.setItem('ig_sol_f', JSON.stringify(n)) } catch { } return n })
  const desktop = useDesktop()
  const rows = useMemo<RowVM[]>(() => {
    if (!M) return []
    const cv = solCanValue()
    return filterRows(f, M).map(o => ({ o, items: lineCount(o), qty: lineQty(o), aw: M.aw.get(String(o.id)) || { posted: 0, open: 0 }, val: cv ? solOrderValue(o) : 0, paid: M.paid.get(String(o.id)) || 0 }))
  }, [f, M])

  if (q.isPending) return <OrdersListSkeleton />
  if (q.isError) return q.error instanceof NoAccessError ? <Empty>{q.error.message}</Empty> : <ErrorState error={q.error} onRetry={() => q.refetch()} />
  const total = S.orders.filter(o => custDocOk(o.customer)).length
  const open = (o: SaleOrder) => nav('/orders/' + encodeURIComponent(o.id))
  return (
    <div className="space-y-3">
      <Kpis />
      <Card bodyClass="p-2.5"><Filters f={f} set={set} /></Card>
      <div className="flex items-center justify-between gap-2 text-xs text-ink-soft">
        <span>{rows.length === total ? `${rows.length} سجل` : `${rows.length} من ${total} سجل`}</span>
        <Button variant="plain" className="h-8" onClick={() => q.refetch()} disabled={q.isFetching}>{q.isFetching ? 'جاري التحديث…' : '↻ تحديث'}</Button>
      </div>
      {rows.length === 0 ? (
        <Empty>{total ? 'مفيش نتائج للفلتر ده' : 'لسه مفيش أوامر بيع'}</Empty>
      ) : desktop ? <DesktopTable rows={rows} M={M!} f={f} set={set} onOpen={open} /> : <MobileList rows={rows} M={M!} onOpen={open} />}
    </div>
  )
}
