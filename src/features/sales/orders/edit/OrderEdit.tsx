import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { S, SaleOrder } from '../../../../lib/legacy/store'
import { can, custDocOk } from '../../../../lib/legacy/perm'
import { soDefault, draftDirty, buildSave, apprLocked } from '../../../../lib/legacy/edit'
import { runSave, saveOpen, SAVE_OFF_MSG, autoPoFromSale, apprNotify } from '../../../../lib/legacy/save'
import { clone, soPriceNum } from '../../../../lib/format'
import { useListMaps, useSalesData } from '../hooks'
import { pipeSteps } from '../model'
import { PrintOverlay } from '../components/PrintOverlay'
import { Empty, ErrorState, Skeleton } from '../../../../ui'
import { useDesktop } from '../../../../lib/useMedia'
import { NoAccessError } from '../api'
import { Ask, ConfirmDlg, Toast, MnItem } from './shared'
import { soApprStatus } from '../../../../lib/legacy/rules'
import { EdProps } from './types'
import Desk from './Desk'
import Mob from './Mob'
import { usePage } from '../../../../app/shell/page'

/** نفس soValidate بس بيرجع الخانات الناقصة عشان تتعلّم بالأحمر */
function badOf(d: SaleOrder): Set<string> {
  const s = new Set<string>()
  if (!String(d.orderNo || '').trim()) s.add('orderNo')
  if (!d.customer) s.add('customer'); if (!d.supplier) s.add('supplier'); if (!d.warehouseId) s.add('warehouseId')
  ;(d.items || []).forEach((it, i) => {
    if (!(it.group || it.diameter || it.qty || it.type)) return
    if (!it.group) s.add('it' + i + ':group'); if (!it.diameter) s.add('it' + i + ':diameter'); if (!it.type) s.add('it' + i + ':type')
    if (!(soPriceNum(it.qty) > 0)) s.add('it' + i + ':qty')
  })
  return s
}

export default function OrderEdit() {
  const { id } = useParams()
  usePage('أمر بيع', 'إنشاء أمر بيع — طباعة ومشاركة PDF')
  const nav = useNavigate()
  const loc = useLocation()
  const desk = useDesktop()
  const q = useSalesData()
  const M = useListMaps(q.data?.at)
  const isNew = !id || id === 'new'
  const [d, setD] = useState<SaleOrder | null>(null)
  const [savedId, setSavedId] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ t: string; err: boolean } | null>(null)
  const [bad, setBad] = useState<Set<string>>(new Set())
  const [ask, setAsk] = useState<Ask | null>(null)
  const [toast, setToastS] = useState<{ m: string; k: 'ok' | 'err' } | null>(null)
  const [pv, setPv] = useState<{ html: string; title: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [rev, setRev] = useState(0)
  const tt = useRef<number>()

  // تحميل الأمر أو أمر جديد فاضي
  useEffect(() => {
    if (!q.data) return
    setMsg(null); setBad(new Set())
    if (isNew) { setD(soDefault()); setSavedId(null) }
    else { const o = S.orders.find(x => String(x.id) === String(id)); setD(o ? clone(o) : null); setSavedId(o ? o.id : null) }
  }, [q.data?.at, id, isNew, loc.key])

  const saved = useMemo(() => (savedId ? S.orders.find(x => x.id === savedId) || null : null), [savedId, rev, q.data?.at])
  const steps = useMemo(() => (d && M ? pipeSteps(d, M, !isNew, true) : []), [d, M, isNew])
  const unclosed = useMemo(() => S.orders.filter(o => !o.closed && custDocOk(o.customer)).length, [q.data?.at, rev])

  const up = useCallback((f: (x: SaleOrder) => void) => setD(p => { if (!p) return p; const n = clone(p); f(n); return n }), [])
  const toastF = useCallback((m: string, k: 'ok' | 'err' = 'ok') => { setToastS({ m, k }); window.clearTimeout(tt.current); tt.current = window.setTimeout(() => setToastS(null), 2600) }, [])
  const askF = useCallback((text: string, o: { title?: string; ok?: string; cancel?: string; danger?: boolean } = {}) => new Promise<boolean>(res => setAsk({ ...o, text, resolve: (v: boolean) => { setAsk(null); res(v) } })), [])

  if (q.isPending) return <div className="space-y-3 p-3" aria-busy="true" aria-label="جاري التحميل"><Skeleton className="h-24" /><Skeleton className="h-56" /></div>
  if (q.isError) return q.error instanceof NoAccessError ? <Empty>{q.error.message}</Empty> : <ErrorState error={q.error} onRetry={() => q.refetch()} />
  if (!d) return <Empty>الأمر ده مش موجود أو ملكش صلاحية تشوفه.</Empty>

  const perm = isNew ? can('saleOrder', 'add') : can('saleOrder', 'edit')
  const ro = !perm || apprLocked(savedId) || busy

  const save = async () => {
    if (busy) return
    if (!perm) { setMsg({ t: 'ليس لديك صلاحية حفظ أمر البيع', err: true }); return }
    const r = buildSave(d, savedId)
    if (r.err) { setBad(badOf(d)); setMsg({ t: r.err, err: true }); toastF(r.err, 'err'); return }
    setBad(new Set())
    if (!saveOpen) { setMsg({ t: SAVE_OFF_MSG, err: true }); toastF('الحفظ مقفول في النسخة دي', 'err'); return }
    const plan = (r as any).plan
    setBusy(true); const e = await runSave(plan); setBusy(false)
    if (e) { setMsg({ t: e, err: true }); toastF(e, 'err'); return }
    setMsg({ t: 'تم حفظ أمر البيع رقم ' + plan.rec.orderNo, err: false }); toastF('تم الحفظ')
    // زي soSave في القديم بعد الحفظ: أمر شراء مسودة مرتبط + تنبيه الاعتماد
    autoPoFromSale(plan.rec).then(r => { if (r && r.ok) toastF((r.created ? 'تم توليد أمر شراء مسودة رقم ' : 'تم تحديث أمر الشراء المرتبط رقم ') + r.docNo) })
    if (plan.notify) apprNotify(plan.rec)
    setRev(v => v + 1)
    if (plan.isNew) nav('/orders/' + encodeURIComponent(plan.rec.id), { replace: true })
    else setD(clone(plan.rec))
  }
  const dirtyNew = isNew && draftDirty(d)
  const newOrder = async () => {
    // نفس soNew في القديم: بيسأل لو فيه عميل أو مورد أو صنف في الشاشة
    const has = !!(d.customer || d.supplier || (d.items || []).some(it => it && (it.diameter || it.qty)))
    if (has && !(await askF('إنشاء أمر جديد سيلغي البيانات الحالية. متأكد؟'))) return
    nav('/orders/new', { state: { fresh: Date.now() } })
  }
  const leave = async (to: string, state?: any) => {
    if (dirtyNew && !(await askF('في أمر جديد غير محفوظ. الخروج هيلغي بياناته. متأكد؟'))) return
    nav(to, state ? { state } : undefined)
  }
  const printSale = async () => {
    const { soSaleHtml, printDoc, soSaleValidate } = await import('../print')
    const err = soSaleValidate(d, true); if (err) { setMsg({ t: err, err: true }); return }
    setPv({ html: printDoc('sale', soSaleHtml(d, saved || d, true), 'أمر بيع ' + d.orderNo), title: 'أمر بيع رقم ' + d.orderNo })
  }
  const printPo = async () => {
    const { soPoHtml, printDoc, igSoPrintStateError } = await import('../print')
    const err = igSoPrintStateError(d, savedId); if (err) { setMsg({ t: err, err: true }); return }
    setPv({ html: printDoc('po', soPoHtml(d, saved || d), 'أمر شراء ' + d.orderNo), title: 'أمر شراء — أمر بيع رقم ' + d.orderNo })
  }
  const share = async () => {
    if (isNew) { setMsg({ t: 'احفظ الأمر الأول عشان تقدر تشاركه', err: true }); return }
    const url = location.href, title = 'أمر بيع ' + d.orderNo
    if (navigator.share) { try { await navigator.share({ title, url }) } catch { } return }
    try { await navigator.clipboard.writeText(url); toastF('اتنسخ رابط أمر البيع') } catch { toastF('مقدرتش أنسخ الرابط', 'err') }
  }
  const terms = () => askF(d.termsText ? String(d.termsText) : 'لا توجد شروط عرض سعر مرتبطة بهذا الأمر.', { title: 'شروط عرض السعر', ok: 'تمام', cancel: '' })
  const blocked = (what: string) => { const t = saveOpen ? what + ' لسه مش متاح في النسخة الجديدة — اعمله من البرنامج القديم.' : what + ': ' + SAVE_OFF_MSG; setMsg({ t, err: true }); toastF(saveOpen ? 'لسه مش متاح هنا' : 'مقفول في النسخة دي', 'err') }

  const menu: (MnItem | 0)[] = [
    { i: 'sale', t: 'عرض أمر البيع', s: 'طباعة، PDF، مشاركة', c: 'main', f: printSale },
    { i: 'buy', t: 'عرض أمر الشراء', s: 'للمورد: طباعة، PDF، مشاركة', c: 'main', f: printPo }, 0,
  ]
  if (!isNew) menu.push({ i: 'conv', t: 'تحويل لأمر شراء', f: () => blocked('تحويل الأمر لأمر شراء') })
  menu.push({ i: 'terms', t: 'الشروط', f: terms }, { i: 'find', t: 'بحث عن أمر بيع', f: () => leave('/') },
    { i: 'open', t: 'الأوامر غير المقفولة', n: unclosed, f: () => leave('/', { status: 'open' }) }, { i: 'add', t: 'أمر بيع جديد', f: newOrder })
  if (!isNew) {
    menu.push(0)
    if (!d.closed) menu.push({ i: 'lock', t: 'إقفال الأمر', f: () => blocked('إقفال الأمر') })
    if (saved && soApprStatus(saved) === 'approved') menu.push({ i: 'more', t: 'إلغاء الاعتماد', f: () => blocked('إلغاء الاعتماد') })
    menu.push({ i: 'del', t: 'حذف الأمر', c: 'red', f: () => blocked('حذف الأمر') })
  }
  const p: EdProps = {
    d, up, isNew, saved, ro, steps, unclosed, msg, badKeys: bad, menu,
    act: {
      save, newOrder, back: () => leave('/'), printSale, printPo, share,
      unclosed: () => leave('/', { status: 'open' }), search: () => leave('/'), terms, blocked, toast: toastF, ask: askF,
    },
  }
  return (
    <>
      {desk ? <Desk {...p} /> : <Mob {...p} />}
      <ConfirmDlg a={ask} />
      <Toast t={toast} />
      {pv && <PrintOverlay html={pv.html} title={pv.title} onClose={() => setPv(null)} />}
    </>
  )
}
