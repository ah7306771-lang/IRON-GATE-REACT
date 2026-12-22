import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { S, SaleOrder } from '../../../../lib/legacy/store'
import { can, custDocOk, soPricingAllowed, srFind, sdName } from '../../../../lib/legacy/perm'
import { soDiscCalc, soLineCalc, soChargesCalc, soPricingOn, soQtyText, soDiscType } from '../../../../lib/legacy/calc'
import { uomLineShown, uomLineName } from '../../../../lib/legacy/uom'
import { fmt, soPriceNum } from '../../../../lib/format'
import { useListMaps, useOrder, useSalesData } from '../hooks'
import { partyWithCode, pipeSteps, solDmy } from '../model'
import { ApprBadges, PipeFull, StatusBadge } from '../components/Status'
import { PrintOverlay } from '../components/PrintOverlay'
import { Button, Card, Empty, ErrorState, Skeleton, cx } from '../../../../ui'
import { NoAccessError } from '../api'

const dash = (v: unknown) => (v == null || v === '' ? '—' : String(v))
function Info({ l, v, full }: { l: string; v: React.ReactNode; full?: boolean }) {
  return <div className={cx('min-w-0', full && 'col-span-2')}><div className="text-[11px] text-ink-mute">{l}</div><div className="break-words text-sm font-semibold">{v}</div></div>
}

/** soPriceRefresh — نفس جمع القديم: السطور اللي ليها سعر بس + الخدمات */
function priceTotals(o: SaleOrder) {
  const T = { sub: 0, tax: 0, dis: 0, tot: 0 }, DC = soDiscCalc(o)
  const lines = (o.items || []).map((it, i) => { const has = soPriceNum(it.unitPrice) > 0, c = soLineCalc(o, it, (DC.lines[i] || ({} as any)).disc); if (has) { T.sub += c.subtotal; T.tax += c.tax; T.dis += c.discount; T.tot += c.total } return { has, c } })
  const CH = soChargesCalc(o); T.sub += CH.sub; T.tax += CH.tax; T.tot += CH.total
  return { T, CH, lines, err: DC.err }
}

function ViewSkeleton() {
  return <div className="space-y-3" aria-busy="true" aria-label="جاري التحميل"><Skeleton className="h-10" /><Skeleton className="h-40" /><Skeleton className="h-56" /><Skeleton className="h-28" /></div>
}

export default function OrderView() {
  const { id } = useParams()
  const q = useSalesData()
  const M = useListMaps(q.data?.at)
  const o = useOrder(id, q.data?.at)
  const [pv, setPv] = useState<{ html: string; title: string } | null>(null)
  const [msg, setMsg] = useState('')
  // لو اتغيّر الأمر (رجوع/تقديم في المتصفح) نقفل المعاينة والرسالة القديمة
  useEffect(() => { setPv(null); setMsg('') }, [id])
  const pr = useMemo(() => (o ? priceTotals(o) : null), [o])

  if (q.isPending) return <ViewSkeleton />
  if (q.isError) return q.error instanceof NoAccessError ? <Empty>{q.error.message}</Empty> : <ErrorState error={q.error} onRetry={() => q.refetch()} />
  if (!o || !custDocOk(o.customer)) return <Empty>أمر البيع ده مش موجود أو خارج نطاق صلاحياتك. <Link to="/" className="font-semibold text-navy underline">رجوع للقائمة</Link></Empty>

  const priced = soPricingAllowed() && soPricingOn(o)
  const canPrint = can('saleOrder', 'print')
  const items = (o.items || []).map((it, ix) => ({ it, ix })).filter(({ it }) => it.diameter || it.qty || it.spec || it.type)
  const wh = S.warehouses.find(w => String(w.id) === String(o.warehouseId || ''))
  const rep = o.repCode ? srFind(o.repCode) : null
  const deliv = o.deliveryRepCode ? srFind(o.deliveryRepCode) : null
  const qt = soQtyText(o)
  const invDisc = soPriceNum(o.invDiscVal)

  // كود الطباعة (HTML وCSS القديم) بيتحمّل وقت الضغط بس
  const printSale = async () => {
    setMsg('')
    const { soSaleHtml, printDoc, soSaleValidate } = await import('../print')
    const err = soSaleValidate(o, true); if (err) { setMsg(err); return }
    setPv({ html: printDoc('sale', soSaleHtml(o, o, true), 'أمر بيع ' + o.orderNo), title: 'أمر بيع رقم ' + o.orderNo })
  }
  const printPo = async () => {
    setMsg('')
    const { soPoHtml, printDoc, igSoPrintStateError } = await import('../print')
    const err = igSoPrintStateError(o, o.id); if (err) { setMsg(err); return }
    setPv({ html: printDoc('po', soPoHtml(o, o), 'أمر شراء ' + o.orderNo), title: 'أمر شراء — أمر بيع رقم ' + o.orderNo })
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Link to="/" className="inline-flex h-10 items-center rounded-card border border-line bg-white px-3 text-sm font-semibold text-navy">→ القائمة</Link>
        <h1 className="min-w-0 flex-1 truncate text-base font-bold text-navy">أمر بيع <span className="text-gold-text">#{o.orderNo}</span></h1>
        <span className="rounded-full bg-navy-50 px-2 py-0.5 text-[11px] font-semibold text-navy">عرض فقط</span>
      </div>
      {canPrint && (
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Button variant="gold" onClick={printSale}>🖨 طباعة أمر البيع</Button>
          <Button onClick={printPo}>🖨 أمر الشراء</Button>
        </div>
      )}
      {msg && <p role="alert" className="rounded-card bg-bad-bg p-2 text-sm text-bad">{msg}</p>}

      {M && <Card title="🔄 دورة الصفقة"><PipeFull steps={pipeSteps(o, M, true)} /></Card>}

      <Card title="بيانات الأمر" actions={<StatusBadge o={o} />}>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
          <Info l="رقم الأمر" v={<span className="num">{o.orderNo}</span>} />
          <Info l="التاريخ" v={<span className="num">{solDmy(o.date)}</span>} />
          <Info l="العميل" v={partyWithCode(o.customer || '')} full />
          <Info l="المورد" v={dash(o.supplier)} />
          <Info l="المخزن" v={wh ? (wh.code ? wh.code + ' — ' : '') + wh.name : dash(o.warehouseId)} />
          <Info l="مندوب المبيعات" v={rep ? `${rep.code} — ${rep.name}${rep.deptCode ? ' (' + (sdName(rep.deptCode) || rep.deptCode) + ')' : ''}` : dash(o.repName)} />
          <Info l="مندوب التسليم" v={deliv ? deliv.name : dash(o.rep)} />
          <Info l="عناية" v={dash(o.attention)} />
          <Info l="مسئول التواصل" v={dash(o.contactName)} />
          <Info l="رقم التواصل" v={<span className="num">{dash(o.contactPhone)}</span>} />
          <Info l="زيادة كمية التسليم" v={o.allowOverDelivery === false ? 'غير مسموح' : 'مسموح'} />
          <Info l="عنوان التوصيل" v={dash(o.address)} full />
          {o.closed && <Info l="سبب الإقفال" v={dash(o.closeReason)} full />}
        </div>
        <div className="mt-3 flex flex-wrap gap-3 border-t border-line pt-2.5"><ApprBadges o={o} labels /></div>
      </Card>

      <Card title="تفاصيل الطلب (الأصناف)" bodyClass="p-0">
        {/* موبايل: كارت لكل صنف */}
        <ul className="divide-y divide-line lg:hidden">
          {items.map(({ it, ix }, n) => { const c = pr!.lines[ix]; return (
            <li key={it.id || ix} className="p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0"><div className="text-[11px] text-ink-mute">#{n + 1}{it.type ? ' · ' + it.type : ''}</div><div className="break-words font-semibold">{dash(it.diameter)}</div></div>
                <div className="shrink-0 text-end"><div className="num font-bold">{dash(uomLineShown(it.diameter, it))}</div><div className="text-[11px] text-ink-soft">{uomLineName(it.diameter, it) || '—'}</div></div>
              </div>
              <div className="mt-1 grid grid-cols-3 gap-1 text-xs">
                <div><span className="text-ink-mute">المواصفة: </span>{dash(it.spec)}</div>
                {priced && <><div><span className="text-ink-mute">السعر: </span><span className="num">{c.has ? fmt(soPriceNum(it.unitPrice)) : '—'}</span></div>
                <div className="text-end"><span className="text-ink-mute">الإجمالي: </span><span className="num font-bold">{c.has ? fmt(c.c.total) : '—'}</span></div></>}
              </div>
              {it.notes && <div className="mt-1 rounded bg-gold-soft px-2 py-1 text-xs">📝 {it.notes}</div>}
            </li>) })}
        </ul>
        {/* ديسكتوب: جدول */}
        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full border-collapse text-sm">
            <thead><tr>{['#', 'الصنف', 'النوع', 'المواصفة', 'الوحدة', 'الكمية', ...(priced ? ['سعر الوحدة للبيع', 'خصم الصنف', 'قبل الضريبة', 'الضريبة', 'الإجمالي'] : [])].map(h => <th key={h} className="whitespace-nowrap border-b border-line bg-navy-50 px-2 py-2 text-xs font-bold text-navy">{h}</th>)}</tr></thead>
            <tbody>
              {items.map(({ it, ix }, n) => { const c = pr!.lines[ix], f = (v: number) => (c.has ? fmt(v) : '—'); return (
                <tr key={it.id || ix} className="text-center">
                  <td className="border-b border-line px-2 py-2 text-ink-mute">{n + 1}</td>
                  <td className="border-b border-line px-2 py-2 font-semibold">{dash(it.diameter)}{it.notes ? <div className="text-xs font-normal text-ink-soft">📝 {it.notes}</div> : null}</td>
                  <td className="border-b border-line px-2 py-2">{dash(it.type)}</td>
                  <td className="border-b border-line px-2 py-2">{dash(it.spec)}</td>
                  <td className="border-b border-line px-2 py-2">{uomLineName(it.diameter, it) || '—'}</td>
                  <td className="num border-b border-line px-2 py-2">{dash(uomLineShown(it.diameter, it))}</td>
                  {priced && <>
                    <td className="num border-b border-line px-2 py-2">{c.has ? fmt(soPriceNum(it.unitPrice)) : '—'}</td>
                    <td className="num border-b border-line px-2 py-2">{f(c.c.discount)}</td>
                    <td className="num border-b border-line px-2 py-2">{f(c.c.subtotal)}</td>
                    <td className="num border-b border-line px-2 py-2">{f(c.c.tax)}</td>
                    <td className="num border-b border-line px-2 py-2 font-bold">{f(c.c.total)}</td>
                  </>}
                </tr>) })}
            </tbody>
          </table>
        </div>
      </Card>

      {priced && (o.charges || []).some(c => soPriceNum(c.amount) > 0) && (
        <Card title="خدمات ومصاريف إضافية (نقل / تحميل …)">
          <ul className="space-y-1 text-sm">
            {(o.charges || []).filter(c => soPriceNum(c.amount) > 0).map((c, i) => (
              <li key={i} className="flex justify-between gap-2"><span className="min-w-0 truncate">{c.serviceCode ? c.serviceCode + ' — ' : ''}{c.name || ''}{c.vat === false ? ' (بدون ضريبة)' : ''}</span><span className="num font-semibold">{fmt(soPriceNum(c.amount))}</span></li>
            ))}
          </ul>
          <div className="mt-2 flex justify-between border-t border-line pt-2 text-sm"><span>إجمالي الخدمات قبل الضريبة:</span><span className="num font-bold">{fmt(pr!.CH.sub)}</span></div>
        </Card>
      )}

      <Card title="الإجماليات">
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-card bg-page p-2"><div className="text-[11px] text-ink-mute">إجمالي الكمية</div><div className="num font-bold">{qt.text === '0' ? '0' : qt.text.split('، ').map(x => x.replace(/\s+\S+$/, '')).join('، ')}{qt.multi && <span className="mr-1 text-[11px] font-normal text-ink-mute">حسب الوحدة</span>}</div></div>
          {priced && <>
            {invDisc > 0 && <div className="rounded-card bg-page p-2"><div className="text-[11px] text-ink-mute">خصم الفاتورة</div><div className="num font-bold">{fmt(invDisc)}{soDiscType(o.invDiscType) === 'pct' ? ' %' : ''}</div></div>}
            <div className="rounded-card bg-page p-2"><div className="text-[11px] text-ink-mute">الخصم</div><div className="num font-bold">{fmt(pr!.T.dis)}</div></div>
            <div className="rounded-card bg-page p-2"><div className="text-[11px] text-ink-mute">قبل الضريبة</div><div className="num font-bold">{fmt(pr!.T.sub)}</div></div>
            <div className="rounded-card bg-page p-2"><div className="text-[11px] text-ink-mute">الضريبة</div><div className="num font-bold">{fmt(pr!.T.tax)}</div></div>
            <div className="col-span-2 rounded-card bg-grand p-3 text-white"><div className="text-xs opacity-80">الإجمالي</div><div className="num text-xl font-bold">{fmt(pr!.T.tot)}</div></div>
          </>}
        </div>
        {pr!.err && <p className="mt-2 text-xs text-bad">{pr!.err}</p>}
      </Card>

      <Card title="ملاحظات أمر البيع"><p className="whitespace-pre-wrap break-words text-sm">{o.notes ? o.notes : <span className="text-ink-mute">—</span>}</p></Card>

      {pv && <PrintOverlay html={pv.html} title={pv.title} onClose={() => setPv(null)} />}
    </div>
  )
}
