import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { S, SaleOrder, SoItem } from '../../../../lib/legacy/store'
import { can, custDocOk, soPricingAllowed, srFind } from '../../../../lib/legacy/perm'
import { soDiscCalc, soLineCalc, soChargesCalc, soPricingOn, soQtyText, soDiscType, soComputeRemaining, soUnitSummary } from '../../../../lib/legacy/calc'
import { uomLineShown, uomLineName } from '../../../../lib/legacy/uom'
import { termsFromOrder, orderHasCollections, supOrderLocked, orderDocs } from '../../../../lib/legacy/data'
import { soApprStatus } from '../../../../lib/legacy/rules'
import { fmt, soPriceNum } from '../../../../lib/format'
import { useListMaps, useOrder, useSalesData } from '../hooks'
import { acctStatus, pipeSteps, solDmy, PipeStep } from '../model'
import { PrintOverlay } from '../components/PrintOverlay'
import { Empty, ErrorState, Skeleton, cx } from '../../../../ui'
import { useDesktop } from '../../../../lib/useMedia'
import { NoAccessError } from '../api'
import { IBack, IMenu, ICal, ITruck, IPhone, IFac, ILock, IPrint, IShare, ICheck, IDown, IFwd, IQuote, IReceipt, IAppr, IInv, ICoin } from '../../../../ui/icons'

const dash = (v: unknown) => (v == null || v === '' ? '—' : String(v))
const has = (v: unknown) => !(v == null || v === '')

/** soPriceRefresh — نفس جمع القديم: السطور اللي ليها سعر بس + الخدمات */
function priceTotals(o: SaleOrder) {
  const T = { sub: 0, tax: 0, dis: 0, tot: 0 }, DC = soDiscCalc(o)
  const lines = (o.items || []).map((it, i) => { const has = soPriceNum(it.unitPrice) > 0, c = soLineCalc(o, it, (DC.lines[i] || ({} as any)).disc); if (has) { T.sub += c.subtotal; T.tax += c.tax; T.dis += c.discount; T.tot += c.total } return { has, c } })
  const CH = soChargesCalc(o); T.sub += CH.sub; T.tax += CH.tax; T.tot += CH.total
  return { T, CH, lines, err: DC.err }
}

// نفس ألوان ودوائر كروت الأصناف في g2 (ملف 26)
const COLS = [['#c2691d', '#7c3f08'], ['#14c08a', '#047857'], ['#3fc0f5', '#0284c7'], ['#b79cff', '#7c5cf0'], ['#4d8df7', '#1d4ed8'], ['#b05cf5', '#7e22ce'], ['#22c98d', '#059669'], ['#5b9cf8', '#2563eb']]
function hue(s: string) { let h = 0; for (const ch of String(s || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return COLS[h % 8] }
function letter(s: string) { const t = String(s || '').trim().replace(/^(ال)(?=..)/, ''); const m = t.match(/[\u0621-\u064Aa-zA-Z0-9]/); return m ? m[0].toUpperCase() : '•' }
const grpName = (g?: string) => (S.itemGroups.find(x => String(x.id) === String(g || '')) || { name: '' }).name || ''
const custCode = (n: string) => (S.customers.find(p => p && p.name === n) || { code: '' }).code || ''
const supCode = (n: string) => (S.suppliers.find(p => p && p.name === n) || { code: '' }).code || ''
const realItem = (it: SoItem) => !!(it.diameter || it.group || soPriceNum(it.qty) > 0)
// نفس قاعدة القديم: أول مرحلة مش متنفذة (عرض السعر بيتعدّى لو الأمر اتعمل من غيره)
function curStep(st: PipeStep[]) { for (let i = 0; i < st.length; i++) { if (i === 0 && !st[0].done && st[1] && st[1].done) continue; if (st[i].blocked || !st[i].done) return i } return -1 }
const STEP_T = ['عرض سعر', 'أمر بيع', 'اعتماد', 'بوليصة', 'فاتورة', 'محصل']
const STEP_I = [IQuote, IReceipt, IAppr, ITruck, IInv, ICoin]

// ———— قطع الموبايل (g2) ————
function F({ l, v, full }: { l: React.ReactNode; v: React.ReactNode; full?: boolean }) {
  return <div className={cx('g2-f', full && 'full')}><label>{l}</label><div className="g2-box ro"><span className={cx('val', !has(v) && 'ph')}>{has(v) ? v : '—'}</span></div></div>
}
function Sel({ l, v, ph, req }: { l: string; v: string; ph: string; req?: boolean }) {
  return <div className="g2-f"><label>{l}{req && <span className="g2-req">*</span>}</label><div className="g2-box"><span className={cx('val', !v && 'ph')}>{v || ph}</span><IDown className="chev" /></div></div>
}
function Party({ name, code, gold }: { name: string; code: string; gold?: boolean }) {
  return (
    <div className="g2-party">
      <span className={cx('g2-ava', gold && 'gold')}>{gold ? <IFac s={22} /> : letter(name)}</span>
      <span className="who"><span className={cx('name', !name && 'ph')}>{name || '—'}</span>{code && <span className="meta">كود {code}</span>}</span>
      <IFwd className="chev" />
    </div>
  )
}
// ———— قطع الكمبيوتر ————
function V({ l, v, cls, req }: { l: string; v: React.ReactNode; cls?: string; req?: boolean }) {
  return <div className={cx('dk-f', cls)}><label>{l}{req && <i>*</i>}</label><div className={cx('dk-v', !has(v) && 'ph')}>{has(v) ? v : '—'}</div></div>
}
function Ck({ on, t }: { on: boolean; t: string }) {
  return <div className="dk-ck"><span className={cx('bx', on && 'on')}>{on && <ICheck s={12} sw={3} />}</span>{t}</div>
}

function ViewSkeleton() {
  return <div className="space-y-3 p-3" aria-busy="true" aria-label="جاري التحميل"><Skeleton className="h-24" /><Skeleton className="h-12" /><Skeleton className="h-56" /><Skeleton className="h-40" /></div>
}

export default function OrderView() {
  const { id } = useParams()
  const nav = useNavigate()
  const dk = useDesktop()
  const q = useSalesData()
  const M = useListMaps(q.data?.at)
  const o = useOrder(id, q.data?.at)
  const [pv, setPv] = useState<{ html: string; title: string } | null>(null)
  const [msg, setMsg] = useState('')
  const [info, setInfo] = useState('')
  const [tab, setTab] = useState<'data' | 'items' | 'pay' | 'notes'>('data')
  const [fold, setFold] = useState(false)
  const [more, setMore] = useState(false)
  // لو اتغيّر الأمر (رجوع/تقديم في المتصفح) نقفل المعاينة والرسالة القديمة
  useEffect(() => { setPv(null); setMsg(''); setInfo(''); setTab('data'); setFold(false); setMore(false) }, [id])
  const pr = useMemo(() => (o ? priceTotals(o) : null), [o])
  const ex = useMemo(() => (o ? soComputeRemaining(o) : null), [o])

  if (q.isPending) return <ViewSkeleton />
  if (q.isError) return q.error instanceof NoAccessError ? <Empty>{q.error.message}</Empty> : <ErrorState error={q.error} onRetry={() => q.refetch()} />
  if (!o || !pr || !custDocOk(o.customer)) return <Empty>أمر البيع ده مش موجود أو خارج نطاق صلاحياتك. <Link to="/" className="font-semibold text-navy underline">رجوع للقائمة</Link></Empty>

  const pa = soPricingAllowed(), priced = pa && soPricingOn(o)
  const canPrint = can('saleOrder', 'print')
  const items = (o.items || []).map((it, ix) => ({ it, ix })).filter(({ it }) => realItem(it))
  const wh = S.warehouses.find(w => String(w.id) === String(o.warehouseId || ''))
  const rep = o.repCode ? srFind(o.repCode) : null
  const deliv = o.deliveryRepCode ? srFind(o.deliveryRepCode) : null
  const whTxt = wh ? (wh.code ? wh.code + ' — ' : '') + wh.name : ''
  const repTxt = rep ? `${rep.code} — ${rep.name}` : o.repName || ''
  const dlvTxt = deliv ? `${deliv.code} — ${deliv.name}` : o.rep || ''
  const tq = soQtyText(o).text || '0'
  const invDisc = soPriceNum(o.invDiscVal), invTxt = invDisc > 0 ? fmt(invDisc) + (soDiscType(o.invDiscType) === 'pct' ? ' %' : ' ج') : '0'
  const steps = M ? pipeSteps(o, M, true) : []
  const cur = curStep(steps)
  const stTxt = o.closed ? 'مقفول' : 'مفتوح'
  const terms = termsFromOrder(o.orderNo)
  const tv = (v: unknown) => (has(v) ? <span className="num">{String(v)}</span> : '')
  const hasCol = orderHasCollections(o.orderNo), posted = supOrderLocked(o.orderNo)
  const pols = Array.from(new Set(orderDocs(o.orderNo).filter(d => !d.isReturn).map(d => String(d.policyNo || '')).filter(Boolean)))
  const charges = (o.charges || []).filter(c => soPriceNum(c.amount) > 0)
  const T = pr.T
  const lockNote = hasCol ? 'على هذا الأمر تحصيلات مسجّلة — لا يمكن تعديل الشروط. لتعديلها لازم تلغي/ترجّع التحصيلات المخصّصة عليه أولاً.'
    : posted ? 'أمر البيع اترحّلت حساباته — لا يمكن تعديل الشروط. ألغِ الترحيل أولًا من بيانات حركات المخزن اليومية.' : ''

  // كود الطباعة (HTML وCSS القديم) بيتحمّل وقت الضغط بس
  const printSale = async () => {
    setMsg(''); setInfo('')
    const { soSaleHtml, printDoc, soSaleValidate } = await import('../print')
    const err = soSaleValidate(o, true); if (err) { setMsg(err); return }
    setPv({ html: printDoc('sale', soSaleHtml(o, o, true), 'أمر بيع ' + o.orderNo), title: 'أمر بيع رقم ' + o.orderNo })
  }
  const printPo = async () => {
    setMsg(''); setInfo('')
    const { soPoHtml, printDoc, igSoPrintStateError } = await import('../print')
    const err = igSoPrintStateError(o, o.id); if (err) { setMsg(err); return }
    setPv({ html: printDoc('po', soPoHtml(o, o), 'أمر شراء ' + o.orderNo), title: 'أمر شراء — أمر بيع رقم ' + o.orderNo })
  }
  const share = async () => {
    setMsg(''); setInfo('')
    const url = location.href, title = 'أمر بيع ' + o.orderNo
    if (navigator.share) { try { await navigator.share({ title, url }) } catch { } return }
    try { await navigator.clipboard.writeText(url); setInfo('اتنسخ رابط أمر البيع') } catch { setMsg('مقدرتش أنسخ الرابط') }
  }
  const overlay = pv && <PrintOverlay html={pv.html} title={pv.title} onClose={() => setPv(null)} />

  // ———————————— الكمبيوتر: نفس شاشة أمر البيع في ملف 26 ————————————
  if (dk) {
    let sa = ''; try { sa = soApprStatus(o) || '' } catch { }
    const cols = ['#', 'التصنيف', 'الصنف', 'الوحدة', 'النوع', 'المواصفة', 'الكمية', ...(priced ? ['سعر الوحدة', 'خصم الصنف', 'قبل الضريبة', 'الضريبة', 'الإجمالي'] : [])]
    return (
      <div>
        <div className="dk-bar">
          <button type="button" className="bk" onClick={() => nav('/')}><IBack s={15} /> كل أوامر البيع</button>
          <h1>أمر بيع رقم <span className="num">{o.orderNo}</span></h1>
          <span className={cx('st', !o.closed && 'ok')}>{stTxt}</span>
          <span className="sp" />
          {canPrint && <button type="button" className="bk" onClick={printPo}><IFac s={15} /> أمر الشراء</button>}
          {canPrint && <button type="button" className="bk gold" onClick={printSale}><IPrint s={15} /> طباعة أمر البيع</button>}
        </div>
        {msg && <div className="dk-msg" role="alert">{msg}</div>}

        {steps.length > 0 && <>
          <span className="dk-pipe-chip">دورة الصفقة</span>
          <div className="dk-card"><div className="dk-pipe">
            {steps.map((s, i) => { const I = STEP_I[i]; return [
              i > 0 && <span key={'s' + i} className={cx('dk-sep', s.done && steps[i - 1].done && 'done')} />,
              <div key={s.k} className={cx('dk-ps', s.done && 'done', i === cur && 'cur', s.blocked && 'blk')}><span className="c"><I s={15} /></span><b>{STEP_T[i]}</b>{s.sub && <small className="num">{s.sub}</small>}</div>,
            ] })}
          </div></div>
        </>}

        {ex && <div className="dk-card"><div className="dk-exec">
          <h4>حالة التنفيذ</h4>
          <span className="k">المخطط <b className="num">{soUnitSummary(ex, 'planned')}</b></span>
          <span className="k">المسحوب <b className="num">{soUnitSummary(ex, 'used')}</b>{ex.linkedCount ? `(${ex.linkedCount} بوليصة)` : ''}</span>
          <span className="k">المتبقي <b className="num">{soUnitSummary(ex, 'remaining')}</b></span>
          {pols.length > 0 && <span className="k">البوالص <span className="pl">{pols.map(p => <span key={p} className="num">{p}</span>)}</span></span>}
        </div></div>}

        <div className="dk-card acc">
          <div className="hd"><h3>بيانات أمر البيع</h3></div>
          <div className="bd">
            <div className="dk-grid">
              <V l="رقم الأمر" req v={<span className="num">{o.orderNo}</span>} cls="s2" />
              <V l="التاريخ" v={<span className="num">{solDmy(o.date)}</span>} cls="s2" />
              <V l="اسم العميل" req v={o.customer} cls="s2" />
              <V l="اسم المورد" req v={o.supplier} cls="s2" />
              <V l="المخزن (للترحيل المحاسبي)" req v={whTxt} />
              <V l="مندوب المبيعات" v={repTxt} />
              <V l="عناية" v={o.attention} />
              <V l="مسئول التواصل" v={o.contactName} />
              <V l="مندوب التسليم" v={dlvTxt} />
              <V l="رقم التواصل" v={tv(o.contactPhone)} />
              <V l="عنوان التوصيل" v={o.address} cls="s2" />
              <div className="dk-f"><label>زيادة كمية التسليم</label><div className="dk-ck"><span className={cx('dk-sw', o.allowOverDelivery !== false && 'on')} />السماح بالزيادة عن أمر البيع</div></div>
              <div className="dk-f s2 dk-cks">
                <Ck on={sa === 'approved'} t="اعتماد مبيعات" />
                <Ck on={!!o.closed} t="مقفول" />
                <Ck on={acctStatus(o) === 'approved'} t="اعتماد حسابات" />
              </div>
            </div>
          </div>
        </div>

        <div className="dk-card acc">
          <div className="hd"><h3>تفاصيل الطلب (الأصناف)</h3><span className="sp" />{pa && <span className="dk-ck"><span className={cx('dk-sw', priced && 'on')} />التسعير (اختياري)</span>}</div>
          <div className="bd" style={{ overflowX: 'auto' }}>
            {items.length ? <table className="dk-items">
              <thead><tr>{cols.map(h => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>{items.map(({ it, ix }, n) => { const c = pr.lines[ix], f = (v: number) => (c.has ? fmt(v) : '—'); const dt = soDiscType(it.discType); return (
                <tr key={it.id || ix}>
                  <td><span className="n">{n + 1}</span></td>
                  <td><span className="cv">{dash(grpName(it.group))}</span></td>
                  <td><span className="cv">{dash(it.diameter)}</span></td>
                  <td><span className="cv">{uomLineName(it.diameter, it) || '—'}</span></td>
                  <td><span className="cv">{dash(it.type)}</span></td>
                  <td><span className="cv">{dash(it.spec)}</span></td>
                  <td><span className="cv q num">{dash(uomLineShown(it.diameter, it))}</span></td>
                  {priced && <>
                    <td><span className="cv num">{c.has ? fmt(soPriceNum(it.unitPrice)) : '—'}</span></td>
                    <td><span className="cv mu num">{soPriceNum(it.discVal) > 0 ? fmt(soPriceNum(it.discVal)) + (dt === 'pct' ? ' %' : ' ج') : '0'}</span></td>
                    <td><span className="cv mu num">{f(c.c.subtotal)}</span></td>
                    <td><span className="cv mu num">{f(c.c.tax)}</span></td>
                    <td><span className="cv num">{f(c.c.total)}</span></td>
                  </>}
                </tr>) })}
              </tbody>
            </table> : <div className="dk-v ph" style={{ minHeight: 60 }}>لسه مفيش أصناف في الأمر.</div>}
            <div className="dk-tot">
              الإجماليات
              <span>الكمية</span><b className="num">{tq}</b>
              {priced && <>
                <span>خصم الفاتورة</span><b className="num">{invTxt}</b>
                <span>الخصم</span><b className="num">{fmt(T.dis)}</b>
                <span>قبل الضريبة</span><b className="num">{fmt(T.sub)}</b>
                <span>الضريبة</span><b className="num">{fmt(T.tax)}</b>
                <b className="g">الإجمالي <span className="num">{fmt(T.tot)}</span> <span>ج.م</span></b>
              </>}
            </div>
            {pr.err && <p className="dk-note">{pr.err}</p>}
            {priced && charges.length > 0 && <>
              <div className="dk-chg-h"><b>خدمات ومصاريف إضافية (نقل / تحميل …)</b><span>إجمالي الخدمات قبل الضريبة: <b className="num">{fmt(pr.CH.sub)}</b></span></div>
              <table className="dk-chg"><thead><tr><th>الخدمة</th><th>المبلغ</th><th>الضريبة</th></tr></thead>
                <tbody>{charges.map((c, i) => <tr key={i}><td>{c.serviceCode ? c.serviceCode + ' — ' : ''}{c.name || ''}</td><td className="num">{fmt(soPriceNum(c.amount))}</td><td>{c.vat === false ? 'بدون' : 'بضريبة'}</td></tr>)}</tbody></table>
            </>}
          </div>
        </div>

        <div className="dk-card">
          <div className="hd"><h3>شروط السداد <small className="dk-hs">— المصدر الوحيد لكل بوالص الأمر</small></h3></div>
          <div className="bd">
            <div className="dk-grid c3">
              <V l="نسبة النقدي %" v={tv(terms.cashPct)} />
              <V l="عدد الأقساط" v={tv(terms.installments)} />
              <V l="فترة القسط (يوم)" v={tv(terms.periodDays)} />
            </div>
            {lockNote && <p className="dk-note"><ILock s={12} className="inline-block align-[-1px]" /> {lockNote}</p>}
          </div>
        </div>

        <div className="dk-card">
          <div className="hd"><h3>ملاحظات أمر البيع</h3></div>
          <div className="bd"><div className="dk-f"><label>ملاحظات</label><div className={cx('dk-v ta', !o.notes && 'ph')}>{o.notes || 'ملاحظات (اختياري)'}</div></div></div>
        </div>
        {overlay}
      </div>
    )
  }

  // ———————————— الموبايل: نفس شاشة g2 بتاعة ملف 26 ————————————
  const foldS = [o.contactName, o.contactPhone, o.address].filter(Boolean).join(' · ')
  return (
    <div className="g2" dir="rtl">
      <header className="g2-bar">
        <div className="g2-row">
          <button type="button" className="g2-ib" aria-label="كل أوامر البيع" onClick={() => nav('/')}><IBack s={22} /></button>
          <div className="g2-ttl">
            <div className="t"><h2>أمر بيع <span className="num">{o.orderNo}</span></h2><span className={cx('g2-st', o.closed && 'ok')}>{stTxt}</span></div>
            <div className="s">{S.company?.name || ''}</div>
          </div>
          <button type="button" className="g2-ib" aria-label="خيارات الأمر" aria-expanded={more} onClick={() => setMore(!more)}><IMenu /></button>
          {more && <>
            <div className="g2-more-bg" onClick={() => setMore(false)} />
            <div className="g2-more" role="menu">
              {canPrint && <button type="button" role="menuitem" onClick={() => { setMore(false); printSale() }}><IPrint s={18} /> طباعة أمر البيع</button>}
              {canPrint && <button type="button" role="menuitem" onClick={() => { setMore(false); printPo() }}><IFac s={18} /> طباعة أمر الشراء</button>}
              <button type="button" role="menuitem" onClick={() => { setMore(false); share() }}><IShare s={18} /> مشاركة الأمر</button>
              <button type="button" role="menuitem" onClick={() => { setMore(false); nav('/') }}><IBack s={18} /> كل أوامر البيع</button>
            </div>
          </>}
        </div>
        {steps.length > 0 && <nav className="g2-steps" aria-label="مراحل الأمر">
          {steps.map((s, i) => <div key={s.k} className={cx('g2-step', s.done && 'done', i === cur && 'now')} title={s.sub || ''}><span className="g2-pip">{s.done ? <ICheck s={12} sw={3} /> : <i />}</span><b>{STEP_T[i]}</b></div>)}
        </nav>}
      </header>

      <div className="g2-tabs-wrap"><div className="g2-tabs" role="tablist">
        {([['data', 'بيانات'], ['items', 'أصناف'], ['pay', 'دفع'], ['notes', 'ملاحظات']] as const).map(([k, t]) => (
          <button key={k} type="button" className="g2-tab" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{t}{k === 'items' && <span className="g2-badge">{items.length}</span>}</button>
        ))}
      </div></div>

      <div className="g2-scroll">
        {(msg || info) && <div className="g2-top">{msg && <div className="g2-msg" role="alert">{msg}</div>}{info && <div className="g2-msg ok" role="status">{info}</div>}</div>}

        <section className={cx('g2-panel', tab === 'data' && 'on')}>
          <div className="g2-card">
            <div className="g2-grid2">
              <div className="g2-f"><label>رقم الأمر <span className="g2-req">*</span></label><div className="g2-box order-no"><span className="val">{o.orderNo}</span></div></div>
              <div className="g2-f"><label>التاريخ</label><div className="g2-box date"><span className="val">{solDmy(o.date)}</span><ICal s={20} className="lead" /></div></div>
            </div>
            <div className="g2-f g2-mt"><label>العميل <span className="g2-req">*</span></label><Party name={o.customer} code={custCode(o.customer)} /></div>
            <div className="g2-f g2-mt"><label>المورد <span className="g2-req">*</span></label><Party name={o.supplier} code={supCode(o.supplier)} gold /></div>
          </div>

          <div className="g2-card">
            <div className="g2-sec"><span className="ic"><ITruck s={15} /></span><h3>التسليم والمناديب</h3></div>
            <div className="g2-grid2">
              <Sel l="المخزن " req v={whTxt} ph="اختر المخزن" />
              <Sel l="مندوب المبيعات" v={repTxt} ph="بدون" />
              <Sel l="مندوب التسليم" v={dlvTxt} ph="بدون" />
              <div className="g2-f"><label>عناية</label><div className="g2-box"><span className={cx('val', !o.attention && 'ph')}>{o.attention || 'عناية'}</span></div></div>
            </div>
            <div className="g2-swrow">
              <div className="tx"><div className="t">زيادة كمية التسليم</div><div className="s">يسمح بتسليم كمية أكبر من اللي في الأمر</div></div>
              <span className="g2-sw" role="switch" aria-checked={o.allowOverDelivery !== false} aria-disabled="true" aria-label="زيادة كمية التسليم" />
            </div>
          </div>

          <div className={cx('g2-card g2-fold', fold && 'open')}>
            <button type="button" className="g2-fold-head" aria-expanded={fold} onClick={() => setFold(!fold)}>
              <span className="ic"><IPhone s={16} /></span>
              <span className="tx"><span className="t">التواصل والتوصيل</span><span className="s">{foldS || 'مسئول التواصل والتليفون وعنوان التوصيل'}</span></span>
              <IDown className="chev" s={18} />
            </button>
            <div className="g2-fold-body">
              <div className="g2-grid2">
                <F l="مسئول التواصل" v={o.contactName} />
                <F l="رقم التواصل" v={tv(o.contactPhone)} />
              </div>
              <F l="عنوان التوصيل" v={o.address} full />
            </div>
          </div>
        </section>

        <section className={cx('g2-panel', tab === 'items' && 'on')}>
          <div className="g2-items">
            {items.length ? items.map(({ it, ix }, n) => {
              const c = pr.lines[ix], u = uomLineName(it.diameter, it) || '', g = grpName(it.group), [c0, c1] = hue(it.diameter || g)
              const q2 = uomLineShown(it.diameter, it)
              return (
                <div key={it.id || ix} className="g2-card g2-item g2-iv">
                  <div className="g2-iv-head">
                    <span className="g2-circ" style={{ background: `linear-gradient(145deg,${c0},${c1})` }}>{letter(it.diameter || g)}</span>
                    <span className="g2-iv-t"><b>{it.diameter || '—'}</b><small>بند {n + 1}{g ? ' · ' + g : ''}</small></span>
                    <span className="g2-iv-lk" aria-label="للعرض فقط"><ILock /></span>
                  </div>
                  <div className="g2-grid2">
                    <F l="التصنيف" v={g} full />
                    <F l="الصنف" v={it.diameter} full />
                    <F l="النوع" v={it.type} />
                    <F l="الوحدة" v={u} />
                    <F l={'الكمية بال' + (u || 'وحدة')} v={has(q2) ? <><span className="num">{q2}</span> <small>{u}</small></> : ''} />
                    {priced ? <>
                      <F l={'سعر ال' + (u || 'وحدة')} v={soPriceNum(it.unitPrice) > 0 ? <span className="num">{fmt(soPriceNum(it.unitPrice))}</span> : ''} />
                      <F l="المواصفة" v={it.spec} />
                      <F l="ملاحظة" v={it.notes} />
                    </> : <>
                      <F l="المواصفة" v={it.spec} />
                      <F l="ملاحظة" v={it.notes} full />
                    </>}
                  </div>
                  {priced && c.has && <div className="g2-iv-tot"><span>إجمالي البند شامل الضريبة</span><b><span className="num">{fmt(c.c.total)}</span> <small>ج.م</small></b></div>}
                </div>
              )
            }) : <div className="g2-card g2-empty">لسه مفيش أصناف في الأمر.</div>}
          </div>

          {pa && <div className="g2-card"><div className="g2-swrow first"><div className="tx"><div className="t">التسعير</div><div className="s">إظهار سعر البيع وإجمالي الأمر</div></div><span className="g2-sw" role="switch" aria-checked={priced} aria-disabled="true" aria-label="التسعير" /></div></div>}

          <div className="g2-card">
            <div className="g2-trow"><span>إجمالي الكمية</span><span className="v num">{tq}</span></div>
            {priced && <>
              <div className="g2-trow"><span>خصم الفاتورة</span><span className="v num">{invTxt}</span></div>
              {T.dis > 0 && <div className="g2-trow"><span>خصم</span><span className="v num">{fmt(T.dis)}</span></div>}
              <div className="g2-trow"><span>الإجمالي قبل الضريبة</span><span className="v num">{fmt(T.sub)}</span></div>
              <div className="g2-trow"><span>الضريبة</span><span className="v num">{fmt(T.tax)}</span></div>
              <div className="g2-trow grand"><span className="l">الإجمالي</span><span className="v"><span className="num">{fmt(T.tot)}</span> <small>ج.م</small></span></div>
            </>}
            {pr.err && <div className="g2-note">{pr.err}</div>}
          </div>

          {priced && charges.length > 0 && <div className="g2-card g2-chg">
            <div className="g2-sec"><span className="ic"><ITruck s={15} /></span><h3>خدمات ومصاريف إضافية</h3></div>
            {charges.map((c, i) => <div key={i} className="r"><span>{c.serviceCode ? c.serviceCode + ' — ' : ''}{c.name || ''}{c.vat === false ? ' (بدون ضريبة)' : ''}</span><b className="num">{fmt(soPriceNum(c.amount))}</b></div>)}
            <div className="r"><span>إجمالي الخدمات قبل الضريبة</span><b className="num">{fmt(pr.CH.sub)}</b></div>
          </div>}

          {ex && <div className="g2-card g2-exec">
            <div className="g2-sec" style={{ margin: 0 }}><span className="ic"><ITruck s={15} /></span><h3>حالة التنفيذ</h3></div>
            <div className="r"><span>المخطط</span><b className="num">{soUnitSummary(ex, 'planned')}</b></div>
            <div className="r"><span>المسحوب{ex.linkedCount ? ` (${ex.linkedCount} بوليصة)` : ''}</span><b className="num">{soUnitSummary(ex, 'used')}</b></div>
            <div className="r"><span>المتبقي</span><b className="num">{soUnitSummary(ex, 'remaining')}</b></div>
            {pols.length > 0 && <div className="g2-chips">{pols.map(p => <span key={p} className="g2-chip num">{p}</span>)}</div>}
          </div>}
        </section>

        <section className={cx('g2-panel', tab === 'pay' && 'on')}>
          <div className="g2-card">
            <div className="g2-sec"><span className="ic"><ICoin s={15} /></span><h3>شروط السداد</h3></div>
            <div className="g2-pay3">
              <F l="نسبة النقدي %" v={tv(terms.cashPct)} />
              <F l="عدد الأقساط" v={tv(terms.installments)} />
              <F l="فترة القسط (يوم)" v={tv(terms.periodDays)} />
            </div>
            {lockNote && <p className="g2-note">{lockNote}</p>}
          </div>
        </section>

        <section className={cx('g2-panel', tab === 'notes' && 'on')}>
          <div className="g2-card">
            <div className="g2-sec"><h3>ملاحظات أمر البيع</h3></div>
            <div className="g2-f"><label>ملاحظات</label><div className="g2-box ta"><span className={cx('val', !o.notes && 'ph')}>{o.notes || 'ملاحظات (اختياري)'}</span></div></div>
          </div>
        </section>
      </div>

      <footer className="g2-dock">
        <div className="total"><span className="l">{priced ? 'إجمالي الأمر' : 'إجمالي الكمية'}</span><div className="a"><span className="num">{priced ? fmt(T.tot) : tq}</span>{priced && <small>ج.م</small>}</div></div>
        <button type="button" className="g2-icbtn" aria-label="مشاركة أمر البيع" onClick={share}><IShare /></button>
        {canPrint && <button type="button" className="g2-icbtn" aria-label="طباعة أمر الشراء" title="أمر الشراء" onClick={printPo}><IFac s={20} /></button>}
        {canPrint && <button type="button" className="g2-save" onClick={printSale}><IPrint s={19} /> طباعة الأمر</button>}
      </footer>
      {overlay}
    </div>
  )
}
