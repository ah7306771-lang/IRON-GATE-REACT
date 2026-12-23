import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { S, SaleOrder } from '../../../../lib/legacy/store'
import { custOk, supOk, srScoped, whLeafList, srFind } from '../../../../lib/legacy/perm'
import { soDiscCalc, soLineCalc, soChargesCalc } from '../../../../lib/legacy/calc'
import { dmy, parseDmy, soPriceNum } from '../../../../lib/format'
// قطع مشتركة بين شاشة الكمبيوتر والموبايل

/** soPriceRefresh — نفس جمع القديم: السطور اللي ليها سعر بس + الخدمات */
export function priceTotals(o: SaleOrder) {
  const T = { sub: 0, tax: 0, dis: 0, tot: 0 }, DC = soDiscCalc(o)
  const lines = (o.items || []).map((it, i) => { const has = soPriceNum(it.unitPrice) > 0, c = soLineCalc(o, it, (DC.lines[i] || ({} as any)).disc); if (has) { T.sub += c.subtotal; T.tax += c.tax; T.dis += c.discount; T.tot += c.total } return { has, c } })
  const CH = soChargesCalc(o); T.sub += CH.sub; T.tax += CH.tax; T.tot += CH.total
  return { T, CH, lines, err: DC.err }
}

/** القوايم اللي بتظهر في الاختيارات (بنفس نطاق الصلاحيات) — ولو القيمة الحالية برا القايمة بنضيفها عشان متختفيش */
export function lists(d: SaleOrder) {
  const cust = S.customers.filter(c => c && c.name && custOk(c.name))
  if (d.customer && !cust.some(c => c.name === d.customer)) cust.unshift({ name: d.customer })
  const sup = S.suppliers.filter(c => c && c.name && supOk(c.name))
  if (d.supplier && !sup.some(c => c.name === d.supplier)) sup.unshift({ name: d.supplier })
  const wh = whLeafList().slice()
  if (d.warehouseId && !wh.some(w => String(w.id) === String(d.warehouseId))) { const w = S.warehouses.find(x => String(x.id) === String(d.warehouseId)); if (w) wh.unshift(w) }
  const reps = srScoped().slice()
  ;[d.repCode, d.deliveryRepCode].forEach(c => { if (c && !reps.some(r => String(r.code) === String(c))) { const r = srFind(c); if (r) reps.push(r) } })
  const groups = new Map<string, typeof reps>()
  reps.forEach(r => { const k = String(r.deptCode || ''); if (!groups.has(k)) groups.set(k, []); groups.get(k)!.push(r) })
  const repGroups = [...groups.entries()].map(([k, rs]) => { const dp = S.depts.find(x => String(x.code) === k); return { label: k ? k + ' — ' + (dp ? dp.name : '') : 'بدون قسم', reps: rs } })
  return { cust, sup, wh, reps, repGroups }
}
export const whText = (w: any) => (w ? (w.code ? w.code + ' — ' : '') + w.name : '')

/** خانة تاريخ بتتكتب يوم/شهر/سنة (نفس قاعدة البرنامج كله) */
export function DateText({ value, onChange, className, disabled, id, label }: { value: string; onChange: (iso: string) => void; className?: string; disabled?: boolean; id?: string; label: string }) {
  const [txt, setTxt] = useState(value ? dmy(value) : '')
  useEffect(() => { setTxt(value ? dmy(value) : '') }, [value])
  const commit = () => { const t = txt.trim(); if (!t) { setTxt(value ? dmy(value) : ''); return } const iso = parseDmy(t); if (iso) { onChange(iso); setTxt(dmy(iso)) } else setTxt(value ? dmy(value) : '') }
  return <input id={id} className={className} disabled={disabled} aria-label={label} placeholder="يوم/شهر/سنة" inputMode="numeric" dir="ltr" value={txt} onChange={e => setTxt(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') commit() }} />
}

/** رسالة تأكيد بنفس شكل askConfirm في القديم (نفس العنوان والأزرار والألوان) */
export interface Ask { title?: string; text: string; ok?: string; cancel?: string; danger?: boolean; single?: boolean; input?: boolean; def?: string; resolve: (v: boolean, txt?: string) => void }
const DANGER_RE = /حذف|مسح|نهائي|إعادة تعيين|استبدال|سيلغي/
export function ConfirmDlg({ a }: { a: Ask | null }) {
  const [txt, setTxt] = useState('')
  useEffect(() => { setTxt(a && a.def || '') }, [a])
  useEffect(() => { if (!a) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); a.resolve(!!a.single) } }; document.addEventListener('keydown', k, true); return () => document.removeEventListener('keydown', k, true) }, [a])
  if (!a) return null
  const danger = a.danger ?? DANGER_RE.test(a.text)
  const title = a.title || (a.input ? 'إدخال' : a.single ? 'تنبيه' : danger ? 'تأكيد — إجراء لا يمكن التراجع عنه' : 'تأكيد')
  const ok = a.ok || (a.input ? 'موافق' : a.single ? 'حسنًا' : /حذف/.test(a.text) ? 'حذف' : 'تأكيد')
  return (
    <div className="ig-dlg-bg" dir="rtl">
      <div className={'ig-dlg' + (danger ? ' dz' : '')} role={danger ? 'alertdialog' : 'dialog'} aria-modal="true" aria-label={title}>
        <div className="ig-dlg-h">{title}</div>
        <div className="ig-dlg-b">{a.text}{a.input && <input className="ig-dlg-in" type="text" autoFocus value={txt} onChange={e => setTxt(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); a.resolve(true, txt) } }} />}</div>
        <div className="ig-dlg-f">
          <button type="button" className={'btn ' + (danger ? 'igx-br' : 'igx-bg')} onClick={() => a.resolve(true, txt)} autoFocus={!a.input}>{ok}</button>
          {!a.single && <button type="button" className="btn ghost igx-bn" onClick={() => a.resolve(false)}>{a.cancel || 'إلغاء'}</button>}
        </div>
      </div>
    </div>
  )
}
/** نفس toast القديم: شريط كحلي (أحمر للخطأ)، فوق في الكمبيوتر وتحت في الموبايل */
export function Toast({ t }: { t: { m: string; k: 'ok' | 'err' } | null }) {
  if (!t) return null
  return <div className={'ig-toast ' + t.k} role="status">{t.m}</div>
}

/** أيقونات القديم (نفس الرسم) */
const LI_P: Record<string, string> = {
  save: '<path d="M5 4h12l3 3v13H5z"></path><path d="M8 4v5h7V4M8 20v-6h8v6"></path>',
  search: '<circle cx="11" cy="11" r="6"></circle><path d="M16 16l5 5"></path>',
  print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"></path><rect x="7" y="14" width="10" height="7"></rect>',
  terms: '<rect x="5" y="4" width="14" height="17" rx="2"></rect><path d="M9 4h6v3H9zM8 12h8M8 16h8"></path>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"></rect><path d="M8 11V8a4 4 0 0 1 8 0v3"></path>',
  dl: '<path d="M12 4v12M7 11l5 5 5-5M5 20h14"></path>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"></path><circle cx="12" cy="12" r="3"></circle>',
  cart: '<path d="M3 4h3l2 11h11l2-8H7"></path><circle cx="10" cy="20" r="1.500"></circle><circle cx="17" cy="20" r="1.500"></circle>',
  folder: '<path d="M3 6h7l2 2h9v3H3zM3 11h18l-2 9H5z"></path>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"></path><path d="M9 8h6M9 12h6"></path>',
  appr: '<rect x="4" y="4" width="16" height="16" rx="3"></rect><path d="M8 12l3 3 5-6"></path>',
  box: '<path d="M3 8l9-5 9 5v9l-9 5-9-5z"></path><path d="M3 8l9 5 9-5M12 13v9"></path>',
  calc: '<rect x="4" y="3" width="16" height="18" rx="2"></rect><path d="M8 7h8M8 12h2M12 12h2M8 16h2M12 16h2M16 12v4"></path>',
  cash: '<rect x="3" y="7" width="18" height="10" rx="1"></rect><circle cx="12" cy="12" r="2.500"></circle>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"></path>',
  note: '<path d="M5 4h11l3 3v13H5zM8 10h8M8 14h8M8 18h5"></path>',
  trash2: '<path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14M10 10v7m4-7v7"></path>',
}
export function LI({ n, plain }: { n: keyof typeof LI_P | string; plain?: boolean }) {
  return plain
    ? <svg viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: LI_P[n] || '' }} />
    : <svg className="ig-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: LI_P[n] || '' }} />
}
export const PIPE_IC = ['terms', 'receipt', 'appr', 'box', 'calc', 'cash']

/** قائمة «خيارات الأمر» (igSoMenu في القديم): على الكمبيوتر تحت الزرار، وعلى الموبايل شيت من تحت */
const MN_P: Record<string, string> = { sale: '<path d="M6 2h9l4 4v16H6z"/><path d="M9 11h7M9 15h7M9 7h3"/>', buy: '<path d="M3 4h2l2.5 11h10L20 7H6"/><circle cx="9" cy="19" r="1.5"/><circle cx="16.5" cy="19" r="1.5"/>', conv: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>', terms: '<path d="M5 3h14v18H5z"/><path d="M9 8h6M9 12h6M9 16h4"/>', find: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>', open: '<path d="M3 7h6l2 2h10v10H3z"/>', add: '<path d="M12 5v14M5 12h14"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', del: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>', more: '<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>' }
export interface MnItem { i: string; t: string; s?: string; c?: string; n?: number; f: () => void }
export function OrderMenu({ items, anchor, onClose }: { items: (MnItem | 0)[]; anchor: HTMLElement | null; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<React.CSSProperties>({})
  useLayoutEffect(() => {
    const p = ref.current; if (!p || innerWidth <= 820) return
    const r = anchor ? anchor.getBoundingClientRect() : { left: 20, bottom: 60 } as DOMRect, w = 300
    setPos({ top: Math.max(12, Math.min(r.bottom + 6, innerHeight - p.offsetHeight - 12)), left: Math.max(12, Math.min(r.left, innerWidth - w - 12)) })
    const b = p.querySelector('.mn-i') as HTMLElement | null; if (b) b.focus({ preventScroll: true })
  }, [anchor])
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); onClose() } }; document.addEventListener('keydown', k, true); return () => document.removeEventListener('keydown', k, true) }, [onClose])
  return (
    <div className="ig-so-mn" dir="rtl" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="mn-p" role="menu" aria-label="خيارات الأمر" ref={ref} style={pos}>
        <div className="mn-h"><span>خيارات الأمر</span><button type="button" className="mn-x" aria-label="إغلاق" onClick={onClose}>✕</button></div>
        {items.map((a, k) => a ? (
          <button key={k} type="button" role="menuitem" className={'mn-i ' + (a.c || '')} onClick={() => { onClose(); a.f() }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: MN_P[a.i] || MN_P.more }} />
            <span>{a.t}{a.s && <small>{a.s}</small>}</span>{a.n ? <span className="n">{a.n}</span> : null}
          </button>
        ) : <hr key={k} />)}
      </div>
    </div>
  )
}
