import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { S, SaleOrder, SoItem } from '../../../../lib/legacy/store'
import { can, soPricingAllowed } from '../../../../lib/legacy/perm'
import { soPricingOn, soQtyText, soDiscType, settingsVatPct } from '../../../../lib/legacy/calc'
import { uomEntries, uomLineShown, uomLineName, iuUnitName, uomApplyDefault } from '../../../../lib/legacy/uom'
import { orderHasCollections, supOrderLocked } from '../../../../lib/legacy/data'
import { soApprCfg, soApprStatus } from '../../../../lib/legacy/rules'
import { ed, itemsOfGroup, termsShown } from '../../../../lib/legacy/edit'
import { fmt, soPriceNum } from '../../../../lib/format'
import { acctStatus, solDmy } from '../model'
import { lists, whText, LI, OrderMenu, priceTotals } from './shared'
import { GI } from './g2icons'
import { EdProps } from './types'

// شاشة أمر البيع على الموبايل — نفس شاشة g2 في ملف 26 (نفس العناصر والكلاسات والكلام)، لكن قابلة للتعديل

// الأيقونة بتترسم svg مباشرة (من غير غلاف) عشان قواعد القديم زي .g2-box>svg.chev تشتغل
const SVGC: Record<string, { a: Record<string, string>; h: string }> = {}
function svgOf(n: string) {
  if (SVGC[n]) return SVGC[n]
  const m = /^<svg([^>]*)>([\s\S]*)<\/svg>$/.exec((GI[n] || '').trim()); const a: Record<string, string> = {}
  if (m) m[1].replace(/([\w:-]+)="([^"]*)"/g, (_, k: string, v: string) => { a[k === 'class' ? 'className' : k.replace(/-([a-z])/g, (_x, c: string) => c.toUpperCase())] = v; return '' })
  return (SVGC[n] = { a, h: m ? m[2] : '' })
}
const Ic = ({ n }: { n: string }) => { const s = svgOf(n); return <svg {...(s.a as any)} aria-hidden="true" dangerouslySetInnerHTML={{ __html: s.h }} /> }
const COLS = [['#c2691d', '#7c3f08'], ['#14c08a', '#047857'], ['#3fc0f5', '#0284c7'], ['#b79cff', '#7c5cf0'], ['#4d8df7', '#1d4ed8'], ['#b05cf5', '#7e22ce'], ['#22c98d', '#059669'], ['#5b9cf8', '#2563eb']]
function hue(s: string) { let h = 0; s = String(s || ''); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return COLS[h % COLS.length] }
function letter(s: string) { const t = String(s || '').trim().replace(/^(ال)(?=..)/, ''); const m = t.match(/[\u0621-\u064Aa-zA-Z0-9]/); return m ? m[0].toUpperCase() : '•' }
const Circ = ({ name, txt }: { name: string; txt?: string }) => { const c = hue(name); return <span className="g2-circ" style={{ background: `linear-gradient(145deg,${c[0]},${c[1]})` }}>{txt || letter(name)}</span> }
const nrm = (s: string) => String(s || '').toLowerCase().replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 1632)).replace(/\s+/g, ' ').trim()
const pn = (v: unknown) => { const n = parseFloat(String(v == null ? '' : v).replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 1632)).replace(/,/g, '').replace('٫', '.')); return isFinite(n) ? n : 0 }
const nf = (v: number, d?: number) => { const n = Number(v); if (!isFinite(n)) return '0'; return n.toLocaleString('en-US', { minimumFractionDigits: d == null ? 0 : d, maximumFractionDigits: d == null ? 3 : d }) }
const grpName = (g?: string) => (S.itemGroups.find(x => String(x.id) === String(g || '')) || { name: '' }).name || ''
function partyMeta(kind: 'customers' | 'suppliers', name: string) {
  const p: any = (S as any)[kind].find((x: any) => (typeof x === 'string' ? x : x && x.name) === name); if (!p || typeof p !== 'object') return ''
  const bits: string[] = []; const code = p.code || p.customer_code || p.supplier_code; if (code) bits.push('كود ' + code); if (p.phone) bits.push(p.phone); if (p.area || p.city) bits.push(p.area || p.city); return bits.join(' · ')
}
const realItem = (it: SoItem) => !!(it && (it.diameter || it.group || pn(it.qty) > 0))
const LOCKED = 'الأمر مقفول للتعديل'

interface Row { v: string; label: string; meta?: string }
interface Ch { title: string; sub?: string; rows: Row[]; sel?: string | null; pick: (v: string) => void; back?: boolean; search?: boolean; empty?: string }
interface Fm { i: number; group: string; diameter: string; unitNo: string; unitName: string; type: string; spec: string; qty: string; price: string; disc: string; discType: 'pct' | 'amt'; notes: string }

/** dtCommit — نفس قاعدة القديم للتاريخ يوم/شهر/سنة */
function dtParse(raw: string): { iso?: string; err?: string } {
  const t = String(raw || '').replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 1632)).trim(); if (!t) return {}
  const m = /^(\d{1,2})[/\-.\s](\d{1,2})(?:[/\-.\s](\d{2,4}))?$/.exec(t) || /^(\d{2})(\d{2})(\d{4})$/.exec(t)
  if (!m) return { err: 'اكتب التاريخ يوم/شهر/سنة' }
  const d = +m[1], mo = +m[2]; let y = m[3] ? +m[3] : new Date().getFullYear(); if (y < 100) y += 2000
  const dt = new Date(y, mo - 1, d); if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return { err: 'التاريخ ده مش صحيح' }
  return { iso: y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0') }
}

export default function Mob(p: EdProps) {
  const { d, up, isNew, saved, ro, steps, act } = p
  const [tab, setTab] = useState<'data' | 'items' | 'pay' | 'notes'>('data')
  const [fold, setFold] = useState(false)
  const [menu, setMenu] = useState(false)
  const [ch, setCh] = useState<Ch | null>(null)
  const [q, setQ] = useState('')
  const [fm, setFm] = useState<Fm | null>(null)
  const [dt, setDt] = useState(solDmy(d.date))
  const dtFocus = useRef(false)
  const chList = useRef<HTMLDivElement>(null)
  const itBody = useRef<HTMLDivElement>(null)
  const tabsRef = useRef<HTMLDivElement>(null)
  useEffect(() => { if (!dtFocus.current) setDt(solDmy(d.date)) }, [d.date])
  // على الموبايل الهيكل نفسه محتاج igmx بعد ما نخرج من الأمر (زي القديم)، فمنشيلهاش غير على الشاشات الكبيرة
  useEffect(() => { document.documentElement.classList.add('igmx'); return () => { if (window.innerWidth >= 820) document.documentElement.classList.remove('igmx') } }, [])

  const L = useMemo(() => lists(d), [d])
  const pa = soPricingAllowed(), priced = pa && soPricingOn(d)
  const canPrint = can('saleOrder', 'print')
  const tq = soQtyText(d)
  const items = (d.items || []).map((it, i) => ({ it, i })).filter(x => realItem(x.it))
  const terms = termsShown(d)
  const tLock = orderHasCollections(d.orderNo) ? 'collections' : supOrderLocked(d.orderNo) ? 'posted' : ''
  const sa = saved ? soApprStatus(saved) : ''
  const apprOn = soApprCfg().enabled
  const stTxt = isNew ? 'جديد' : d.closed ? 'مقفول' : 'مفتوح'
  const bad = (k: string) => (p.badKeys.has(k) ? ' so-bad' : '')
  const dis = ro || undefined
  let cur = -1; for (let i = 0; i < steps.length; i++) { if (i === 0 && !steps[0].done && steps[1] && steps[1].done) continue; if (steps[i].blocked || !steps[i].done) { cur = i; break } }

  // الإجماليات — نفس جمع شاشة الكمبيوتر
  const pr = useMemo(() => priceTotals(d), [d])
  const T = pr.T

  const tst = (m: string) => act.toast(m, 'err')
  const guard = () => { if (ro) { tst(LOCKED); return false } return true }
  const goTab = (t: typeof tab) => { setTab(t); const tw = tabsRef.current; if (tw && window.scrollY > tw.offsetTop) window.scrollTo(0, tw.offsetTop) }

  // ———— اختيار من قائمة (g2-ch) ————
  const choose = (o: Ch) => { setQ(''); setCh(o) }
  useEffect(() => { if (ch && chList.current) { chList.current.scrollTop = 0; const s = chList.current.querySelector('.sel'); if (s) try { (s as HTMLElement).scrollIntoView({ block: 'center' }) } catch { } } }, [ch])
  const pickParty = (kind: 'customers' | 'suppliers') => {
    if (!guard()) return
    const isC = kind === 'customers'
    choose({
      title: 'اختر', sub: isC ? 'العميل' : 'المورد', sel: isC ? d.customer : d.supplier, empty: isC ? 'مفيش عملاء متسجلين' : 'مفيش موردين متسجلين',
      rows: (isC ? L.cust : L.sup).map(c => ({ v: c.name, label: c.name, meta: partyMeta(kind, c.name) })),
      pick: v => up(x => { if (isC) ed.pickCustomer(x, v); else x.supplier = v }),
    })
  }
  const repRows = (): Row[] => [{ v: '', label: 'بدون مندوب' }, ...L.repGroups.flatMap(g => g.reps.map(r => ({ v: String(r.code), label: r.code + ' — ' + r.name })))]
  const pickWh = () => { if (!guard()) return; choose({ title: 'اختر', sub: 'المخزن', sel: d.warehouseId || '', empty: 'مفيش المخازن متسجلين', rows: L.wh.map(w => ({ v: String(w.id), label: whText(w) })), pick: v => up(x => { x.warehouseId = v }) }) }
  const pickRep = (k: 'rep' | 'dlv') => { if (!guard()) return; choose({ title: 'اختر', sub: k === 'rep' ? 'مندوب المبيعات' : 'مندوب التسليم', sel: (k === 'rep' ? d.repCode : d.deliveryRepCode) || '', empty: 'مفيش مناديب متسجلين', rows: repRows(), pick: v => up(x => { if (k === 'rep') ed.repPick(x, v); else ed.delivPick(x, v) }) }) }
  const whTxt = (() => { const w = S.warehouses.find(x => String(x.id) === String(d.warehouseId || '')); return w ? whText(w) : '' })()
  const repTxt = (c?: string) => { if (!c) return ''; const r = L.reps.find(x => String(x.code) === String(c)); return r ? r.code + ' — ' + r.name : '' }
  const dlvTxt = repTxt(d.deliveryRepCode) || (d.rep || '')

  const dtCommit = () => {
    const r = dtParse(dt)
    if (!dt.trim()) { setDt(solDmy(d.date)); return }
    if (r.err) { tst(r.err); setDt(solDmy(d.date)); return }
    if (ro) { setDt(solDmy(d.date)); return }
    if (r.iso && r.iso !== d.date) up(x => { x.date = r.iso! })
    setDt(solDmy(r.iso || d.date))
  }

  // ———— البنود ————
  const stepQty = (i: number, k: number) => {
    if (!guard()) return
    const it = d.items[i]; if (!it) return
    const n = Math.max(0, Math.round((pn(uomLineShown(it.diameter, it)) + k) * 1000) / 1000)
    up(x => ed.setQty(x, i, String(n)))
  }
  const delItem = async (i: number) => {
    const it = d.items[i]; if (!it) return
    if (await act.ask('تحذف «' + (it.diameter || 'البند') + '» من الأمر؟')) up(x => ed.delItem(x, i))
  }
  const formOpen = (i: number) => {
    if (!guard()) return
    const it = i >= 0 ? d.items[i] : null
    const f: Fm = it ? { i, group: it.group || '', diameter: it.diameter || '', unitNo: String(it.unitNo ?? ''), unitName: it.unitName || '', type: it.type || '', spec: it.spec == null ? 'B500DWR' : it.spec, qty: String(uomLineShown(it.diameter, it) ?? ''), price: it.unitPrice == null ? '' : String(it.unitPrice), disc: it.discVal == null ? '' : String(it.discVal), discType: soDiscType(it.discType) as 'pct' | 'amt', notes: it.notes || '' }
      : { i: -1, group: '', diameter: '', unitNo: '', unitName: '', type: '', spec: 'B500DWR', qty: '', price: '', disc: '', discType: 'pct', notes: '' }
    if (f.qty === '0') f.qty = ''
    setFm(f)
  }
  useEffect(() => { if (fm && itBody.current) itBody.current.scrollTop = 0 }, [fm?.i, !!fm]) // eslint-disable-line react-hooks/exhaustive-deps
  const units = (f: Fm) => (f.diameter ? uomEntries(f.diameter).map(e => ({ v: String(e.unitNo), label: iuUnitName(e.unitNo) })) : [])
  const fUnit = (f: Fm) => { const u = units(f), c = u.find(x => x.v === String(f.unitNo)); if (c) return c.label; try { return uomLineName(f.diameter, f) || 'طن' } catch { return 'طن' } }
  const vat = Math.max(0, +settingsVatPct() || 0)
  const fCalc = (f: Fm) => {
    const qv = pn(f.qty), pv = pn(f.price), G = Math.round(qv * pv * 100) / 100
    let line: { sub: number; tax: number; gr: number } | null = null
    if (pv > 0 && qv > 0) { const dsc = pn(f.disc), B0 = G / (1 + vat / 100); let td = f.discType === 'amt' ? dsc : B0 * dsc / 100; td = Math.min(Math.max(td, 0), B0); const sub = Math.round((B0 - td) * 100) / 100, tax = Math.round(sub * vat) / 100; line = { sub, tax, gr: Math.round((sub + tax) * 100) / 100 } }
    let msg = '', ok = false
    if (!f.group) msg = 'اختار التصنيف الأول'; else if (!f.diameter) msg = 'اختار الصنف'; else if (!f.type) msg = 'اختار النوع'; else if (!(qv > 0)) msg = 'اكتب الكمية'
    else { ok = true; msg = (f.i >= 0 ? 'حفظ التعديل' : 'إضافة للأمر') + (line && line.gr > 0 ? ' · ' + nf(line.gr, 2) + ' ج.م' : '') }
    return { qv, pv, line, msg, ok }
  }
  const formSave = () => {
    if (!fm) return; const c = fCalc(fm); if (!c.ok) return
    const f = fm
    up(x => {
      let i = f.i
      if (i < 0) { i = x.items.findIndex(it => it && !it.diameter && !it.group && !(pn(it.qty) > 0)); if (i < 0) { ed.addItem(x); i = x.items.length - 1 } }
      let it = x.items[i]; if (!it) return
      if (String(it.group || '') !== String(f.group) || it.diameter !== f.diameter) { ed.pickGroup(x, i, f.group); ed.pickItem(x, i, f.diameter) }
      it = x.items[i]; if (f.unitNo && String(it.unitNo ?? '') !== String(f.unitNo)) ed.setUnit(x, i, f.unitNo)
      it = x.items[i]; it.type = f.type; it.spec = f.spec; it.notes = String(f.notes || '').trim()
      ed.setQty(x, i, f.qty)
      if (pa) {
        const pp = String(f.price || '').trim(); if (pn(pp) > 0 && !soPricingOn(x)) ed.pricing(x, true)
        ed.setPrice(x, i, pp); if (f.disc !== '' || it.discVal) { ed.setItemDisc(x, i, f.disc); ed.setItemDiscType(x, i, f.discType) }
      }
    })
    const was = f.i >= 0; setFm(null); setCh(null); goTab('items'); act.toast(was ? 'اتعدّل البند' : 'اتضاف الصنف للأمر', 'ok')
  }
  const formDel = () => { if (!fm || fm.i < 0) return; const i = fm.i; setFm(null); setCh(null); delItem(i) }
  const setF = (o: Partial<Fm>) => setFm(f => (f ? { ...f, ...o } : f))

  // ———— الشيتات: نفس ترتيب القديم (الاختيار فوق نموذج البند) ————
  const anyOpen = !!(ch || fm)
  const closeTop = () => { if (ch) setCh(null); else if (fm) setFm(null) }
  useEffect(() => {
    if (!anyOpen) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.ig-dlg-bg')) { e.preventDefault(); closeTop() } }
    document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k)
  })
  const chRows = ch ? (() => { const ws = nrm(q) ? nrm(q).split(' ') : []; return ch.rows.map((r, k) => ({ r, k })).filter(({ r }) => !ws.length || ws.every(w => nrm(r.label + ' ' + (r.meta || '')).includes(w))) })() : []
  const fc = fm ? fCalc(fm) : null
  const un = fm ? (fm.diameter ? fUnit(fm) : 'طن') : ''
  const fu = fm ? units(fm) : []

  const sheets = createPortal(
    <div className={'g2sh' + (anyOpen ? ' on' : '')} dir="rtl" style={{ pointerEvents: anyOpen ? 'auto' : 'none' }}>
      <div className="g2-scrim" onClick={closeTop} />
      <div className={'g2-sheet g2-it' + (fm ? ' on' : '')} role="dialog" aria-modal="true" aria-label="بند أمر البيع" style={{ zIndex: 2 }}>
        <div className="g2-grab" />
        <div className="g2-sh-head"><div className="head-tx"><h3>{fm && fm.i >= 0 ? 'تعديل البند' : 'إضافة صنف'}</h3><div className="sub">بنود أمر البيع {d.orderNo || ''}</div></div><button type="button" className="g2-x" aria-label="إغلاق" onClick={() => setFm(null)}><Ic n="x" /></button></div>
        <div className="g2-it-body" ref={itBody}>{fm && fc && <>
          <div className="g2-f"><label>التصنيف <span className="g2-req">*</span></label>
            <button type="button" className="g2-box" onClick={() => choose({ title: 'اختر', sub: 'التصنيف', back: true, rows: S.itemGroups.map(g => ({ v: String(g.id), label: g.name || '' })), sel: fm.group, empty: 'مفيش تصنيفات متسجلة', pick: v => setFm(f => f && (String(v) !== String(f.group) ? { ...f, group: v, diameter: '', unitNo: '', unitName: '' } : f)) })}>
              <span className={'val' + (fm.group ? '' : ' ph')}>{grpName(fm.group) || 'اختر التصنيف'}</span><Ic n="down" /></button></div>
          <div className="g2-f"><label>الصنف <span className="g2-req">*</span></label>
            <button type="button" className="g2-box" disabled={!fm.group} onClick={() => { if (!fm.group) { tst('اختار التصنيف الأول'); return } choose({ title: 'اختر', sub: 'الصنف · ' + grpName(fm.group), back: true, rows: itemsOfGroup(fm.group).map(x => ({ v: x.name, label: x.name })), sel: fm.diameter, empty: 'مفيش أصناف في التصنيف ده', pick: v => setFm(f => { if (!f || v === f.diameter) return f; const t: any = { diameter: v }; try { uomApplyDefault(t, v) } catch { } return { ...f, diameter: v, unitNo: String(t.unitNo ?? ''), unitName: t.unitName || '' } }) }) }}>
              <span className={'val' + (fm.diameter ? '' : ' ph')}>{fm.diameter || (fm.group ? 'اختر الصنف' : 'اختار التصنيف الأول')}</span><Ic n="down" /></button></div>
          <div className="g2-grid2">
            <div className="g2-f"><label>النوع <span className="g2-req">*</span></label>
              <button type="button" className="g2-box" onClick={() => choose({ title: 'اختر', sub: 'النوع', back: true, rows: (S.types || []).map((t: any) => (typeof t === 'string' ? t : (t && t.name) || '')).filter(Boolean).map((n: string) => ({ v: n, label: n })), sel: fm.type, empty: 'مفيش أنواع متسجلة', pick: v => setF({ type: v }) })}>
                <span className={'val' + (fm.type ? '' : ' ph')}>{fm.type || 'اختر النوع'}</span><Ic n="down" /></button></div>
            <div className="g2-f"><label>الوحدة</label>
              <button type="button" className="g2-box" disabled={!fm.diameter || fu.length < 2} onClick={() => { if (fu.length < 2) return; choose({ title: 'اختر', sub: 'الوحدة', back: true, search: false, rows: fu, sel: fm.unitNo || null, pick: v => setF({ unitNo: v, unitName: (fu.find(x => x.v === v) || { label: '' }).label }) }) }}>
                <span className={'val' + (fm.diameter ? '' : ' ph')}>{fm.diameter ? un : 'بعد الصنف'}</span><Ic n="down" /></button></div>
          </div>
          <div className="g2-lbl">الكمية <span className="end">بال{un}</span></div>
          <div className="g2-big">
            <button type="button" aria-label="زيادة الكمية" onClick={() => setF({ qty: String(Math.round((pn(fm.qty) + 1) * 1000) / 1000) })}>+</button>
            <div className="g2-qin"><input inputMode="decimal" placeholder="0" aria-label="الكمية" value={fm.qty} onChange={e => setF({ qty: e.target.value })} /><span className="unit">{un}</span></div>
            <button type="button" aria-label="تقليل الكمية" onClick={() => setF({ qty: String(Math.max(0, Math.round((pn(fm.qty) - 1) * 1000) / 1000)) })}>−</button>
          </div>
          <div className="g2-quick">{[5, 10, 25, 50].map(n => <button key={n} type="button" onClick={() => setF({ qty: String(n) })}>{n}</button>)}</div>
          {pa && <>
            <div className="g2-lbl">سعر ال{un} للبيع <span className="end">شامل الضريبة · اختياري</span></div>
            <div className="g2-pin"><input inputMode="decimal" placeholder="0" aria-label="سعر الوحدة" value={fm.price} onChange={e => setF({ price: e.target.value })} /><span className="cur">ج.م / {un}</span></div>
            <div className="g2-hint">لو كتبت سعر، التسعير بيتفعّل في الأمر لوحده.</div>
            <div className="g2-lbl">خصم الصنف <span className="end">اختياري</span></div>
            <div className="g2-drow"><input inputMode="decimal" placeholder="0" aria-label="خصم الصنف" value={fm.disc} onChange={e => setF({ disc: e.target.value })} />
              <span className="g2-seg">{(['pct', 'amt'] as const).map(v => <button key={v} type="button" className={v === 'amt' ? 'igx-b igx-bg' : undefined} aria-pressed={fm.discType === v} onClick={() => setF({ discType: v })}>{v === 'pct' ? '%' : 'ج'}</button>)}</span></div>
          </>}
          <div className="g2-grid2">
            <div className="g2-f"><label>المواصفة</label><input className="g2-box" value={fm.spec} placeholder="B500DWR" onChange={e => setF({ spec: e.target.value })} /></div>
            <div className="g2-f"><label>ملاحظة <span className="end">اختياري</span></label><input className="g2-box" value={fm.notes} placeholder="ملاحظة على البند" onChange={e => setF({ notes: e.target.value })} /></div>
          </div>
          {pa && <div className="g2-etot" hidden={!fc.line}>{fc.line && <>
            <div className="g2-trow"><span>{nf(fc.qv)} × {nf(fc.pv, 2)}</span><span className="v num">قبل الضريبة {nf(fc.line.sub, 2)}</span></div>
            <div className="g2-trow"><span>الضريبة {nf(vat)}%</span><span className="v num">{nf(fc.line.tax, 2)}</span></div>
            <div className="g2-trow grand"><span className="l">إجمالي البند</span><span className="v"><span className="num">{nf(fc.line.gr, 2)}</span> <small>ج.م</small></span></div>
          </>}</div>}
        </>}</div>
        <div className="g2-foot">
          <button type="button" className="g2-bdel" aria-label="حذف البند من الأمر" hidden={!fm || fm.i < 0} onClick={formDel}><Ic n="trash" /></button>
          <button type="button" className="g2-bsave" disabled={!fc || !fc.ok} onClick={formSave}>{fc && fc.ok && <><Ic n="check" /> </>}{fc ? fc.msg : ''}</button>
        </div>
      </div>
      <div className={'g2-sheet g2-ch' + (ch ? ' on' : '')} role="dialog" aria-modal="true" aria-label="اختر" style={{ zIndex: 3 }}>
        <div className="g2-grab" />
        <div className="g2-ch-head">
          <button type="button" className="g2-back" aria-label="رجوع" hidden={!ch || !ch.back} onClick={() => setCh(null)}><Ic n="back" /></button>
          <div className="head-tx"><h3>{ch ? ch.title : 'اختر'}</h3><div className="sub" hidden={!ch || !ch.sub}>{ch ? ch.sub : ''}</div></div>
          <button type="button" className="g2-x" aria-label="إغلاق" onClick={() => setCh(null)}><Ic n="x" /></button>
        </div>
        <div className="g2-ch-search" hidden={!!ch && ch.search === false}><Ic n="search" />
          <label className="g2-sbox"><input placeholder="ابحث..." autoComplete="off" aria-label="ابحث في القائمة" value={q} onChange={e => setQ(e.target.value)} />
            <button type="button" className="g2-clr" aria-label="مسح البحث" hidden={!q} onClick={() => setQ('')}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg></button></label>
        </div>
        <div className="g2-ch-list" ref={chList}>
          {ch && (chRows.length ? chRows.map(({ r, k }) => {
            const sel = ch.sel != null && String(r.v) === String(ch.sel)
            return <button key={k} type="button" className={'g2-ch-row' + (sel ? ' sel' : '')} onClick={() => { const f = ch.pick; setCh(null); f(r.v) }}>
              <Circ name={r.label} /><span className="nm"><span className="name">{r.label}</span>{r.meta && <span className="meta">{r.meta}</span>}</span>{sel && <span className="check"><Ic n="ok" /></span>}</button>
          }) : <div className="g2-ch-empty">{q.trim() ? 'مفيش نتيجة للبحث ده' : ch.empty || 'القائمة فاضية'}</div>)}
        </div>
      </div>
    </div>,
    document.body,
  )

  const foldS = [d.contactName, d.contactPhone, d.address].filter(Boolean).join(' · ')
  const ItF = ({ l, v, full, onEdit }: { l: string; v: React.ReactNode; full?: boolean; onEdit?: () => void }) => {
    const e = v === '' || v == null
    return <div className={'g2-f' + (full ? ' full' : '')}><label>{l}</label><div className="g2-box ro" onClick={onEdit}><span className={'val' + (e ? ' ph' : '')}>{e ? '—' : v}</span></div></div>
  }

  return (
    <div className={'g2' + (ro ? ' so-locked' : '')} dir="rtl">
      <header className="g2-bar">
        <div className="g2-row">
          <button type="button" className="g2-ib" aria-label="كل أوامر البيع" onClick={act.back}><Ic n="back" /></button>
          <div className="g2-ttl">
            <div className="t"><h2>أمر بيع <span className="num">{d.orderNo || 'جديد'}</span></h2><span className={'g2-st' + (/معتمد|مرحل|مقفول|تم/.test(stTxt) ? ' ok' : '')}>{stTxt}</span></div>
            <div className="s">{S.company?.name || 'أمر بيع'}</div>
          </div>
          <button type="button" className="g2-ib" aria-label="خيارات الأمر" aria-expanded={menu} onClick={() => setMenu(true)}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
        </div>
        {steps.length > 0 && <nav className="g2-steps" aria-label="مراحل الأمر">
          {steps.map((s, i) => { const cl = i === cur ? 'now' : s.done ? 'done' : ''; return <span key={s.k} className={'g2-step ' + cl} title={s.sub || ''}><span className="g2-pip">{cl === 'done' ? <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg> : <i />}</span><b>{s.t}</b></span> })}
        </nav>}
      </header>

      <div className="g2-tabs-wrap" ref={tabsRef}><div className="g2-tabs" role="tablist">
        {([['data', 'بيانات'], ['items', 'أصناف'], ['pay', 'دفع'], ['notes', 'ملاحظات']] as const).map(([k, t]) => (
          <button key={k} type="button" className="g2-tab" role="tab" aria-selected={tab === k} onClick={() => goTab(k)}>{t}{k === 'items' && <> <span className="g2-badge">{items.length}</span></>}</button>
        ))}
      </div></div>

      <div className="g2-scroll">
        <div className="g2-top">
          {p.msg && <div className={'so-status-msg' + (p.msg.err ? ' err' : '')} role={p.msg.err ? 'alert' : 'status'}>{p.msg.t}</div>}
          {!isNew && apprOn && <div className="so-ap-stack">
            <div className="fld so-flag-fld so-appr-fld"><label className="so-switch so-ap-chk"><input type="checkbox" disabled tabIndex={-1} checked={sa === 'approved'} readOnly /><span>اعتماد مبيعات</span><b style={{ color: sa === 'approved' ? 'var(--ok)' : 'var(--warn)' }}>{sa === 'approved' ? '✔' : '✘'}</b></label></div>
            <div className="fld so-flag-fld so-appr-fld"><label className="so-switch so-ap-chk"><input type="checkbox" disabled tabIndex={-1} checked={!!saved && acctStatus(saved) === 'approved' && sa === 'approved'} readOnly /><span>اعتماد حسابات</span><b style={{ color: saved && sa === 'approved' && acctStatus(saved) === 'approved' ? 'var(--ok)' : 'var(--warn)' }}>{saved && sa === 'approved' && acctStatus(saved) === 'approved' ? '✔' : '✘'}</b></label></div>
          </div>}
        </div>

        <section className={'g2-panel' + (tab === 'data' ? ' on' : '')}>
          <div className="g2-card">
            <div className="g2-grid2">
              <div className="g2-f"><label>رقم الأمر <span className="g2-req">*</span></label><div className={'g2-box order-no' + bad('orderNo')}><input className="inp" value={d.orderNo || ''} disabled={dis} inputMode="numeric" aria-label="رقم الأمر" onChange={e => up(x => { x.orderNo = e.target.value })} /></div></div>
              <div className="g2-f"><label>التاريخ</label><div className="g2-box date"><Ic n="cal" /><input className="inp g2-dt" inputMode="numeric" placeholder="يوم/شهر/سنة" aria-label="تاريخ الأمر يوم شهر سنة" autoComplete="off" value={dt} disabled={dis}
                onFocus={() => { dtFocus.current = true }} onChange={e => setDt(e.target.value)} onBlur={() => { dtFocus.current = false; dtCommit() }} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLInputElement).blur() } }} /></div></div>
            </div>
            <div className="g2-f" style={{ marginTop: 9 }}><label>العميل <span className="g2-req">*</span></label>
              <button type="button" className={'g2-party' + bad('customer')} onClick={() => pickParty('customers')}><span className="g2-ava">{d.customer ? letter(d.customer) : '؟'}</span><span className="who"><span className={'name' + (d.customer ? '' : ' ph')}>{d.customer || 'اختر العميل'}</span><span className="meta">{d.customer ? partyMeta('customers', d.customer) || 'اضغط للتغيير' : 'دوس هنا واختار من القائمة'}</span></span><Ic n="left" /></button></div>
            <div className="g2-f" style={{ marginTop: 8 }}><label>المورد <span className="g2-req">*</span></label>
              <button type="button" className={'g2-party' + bad('supplier')} onClick={() => pickParty('suppliers')}><span className="g2-ava gold"><Ic n="fac" /></span><span className="who"><span className={'name' + (d.supplier ? '' : ' ph')}>{d.supplier || 'اختر المورد'}</span><span className="meta">{d.supplier ? partyMeta('suppliers', d.supplier) || 'اضغط للتغيير' : 'دوس هنا واختار من القائمة'}</span></span><Ic n="left" /></button></div>
          </div>

          <div className="g2-card">
            <div className="g2-sec"><span className="ic"><Ic n="truck" /></span><h3>التسليم والمناديب</h3></div>
            <div className="g2-grid2">
              <div className="g2-f"><label>المخزن <span className="g2-req">*</span></label><button type="button" className={'g2-box' + bad('warehouseId') + (ro ? ' is-locked' : '')} onClick={pickWh}><span className={'val' + (whTxt ? '' : ' ph')}>{whTxt || 'اختر المخزن'}</span><Ic n="down" /></button></div>
              <div className="g2-f"><label>مندوب المبيعات</label><button type="button" className={'g2-box' + (ro ? ' is-locked' : '')} onClick={() => pickRep('rep')}><span className="val">{repTxt(d.repCode) || 'بدون مندوب'}</span><Ic n="down" /></button></div>
              <div className="g2-f"><label>مندوب التسليم</label><button type="button" className={'g2-box' + (ro ? ' is-locked' : '')} onClick={() => pickRep('dlv')}><span className="val">{dlvTxt || 'بدون مندوب'}</span><Ic n="down" /></button></div>
              <div className="g2-f"><label>عناية</label><div className="g2-box"><input className="inp" value={d.attention || ''} disabled={dis} placeholder="اسم المسئول (اختياري)" aria-label="عناية" onChange={e => up(x => { x.attention = e.target.value })} /></div></div>
            </div>
            <div className="g2-swrow">
              <div className="tx"><div className="t">زيادة كمية التسليم</div><div className="s">يسمح بتسليم كمية أكبر من اللي في الأمر</div></div>
              <button type="button" className="g2-sw" role="switch" aria-checked={d.allowOverDelivery !== false} aria-label="زيادة كمية التسليم" onClick={() => { if (guard()) up(x => { x.allowOverDelivery = x.allowOverDelivery === false }) }} />
            </div>
          </div>

          <div className={'g2-card g2-fold' + (fold ? ' open' : '')}>
            <button type="button" className="g2-fold-head" aria-expanded={fold} onClick={() => setFold(!fold)}>
              <span className="ic"><Ic n="phone" /></span>
              <span className="tx"><span className="t">التواصل والتوصيل</span><span className="s">{foldS || 'مسئول التواصل والتليفون وعنوان التوصيل'}</span></span>
              <Ic n="down" />
            </button>
            <div className="g2-fold-body">
              <div className="g2-grid2">
                <div className="g2-f"><label>مسئول التواصل</label><div className="g2-box"><input className="inp" value={d.contactName || ''} disabled={dis} placeholder="اسم مسئول التواصل" aria-label="مسئول التواصل" onChange={e => up(x => { x.contactName = e.target.value })} /></div></div>
                <div className="g2-f"><label>رقم التواصل</label><div className="g2-box"><input className="inp" value={d.contactPhone || ''} disabled={dis} placeholder="رقم التليفون" inputMode="tel" dir="ltr" aria-label="رقم التواصل" onChange={e => up(x => { x.contactPhone = e.target.value })} /></div></div>
              </div>
              <div className="g2-f"><label>عنوان التوصيل</label><div className="g2-box"><input className="inp" value={d.address || ''} disabled={dis} placeholder="عنوان التوصيل" aria-label="عنوان التوصيل" onChange={e => up(x => { x.address = e.target.value })} /></div></div>
            </div>
          </div>
        </section>

        <section className={'g2-panel' + (tab === 'items' ? ' on' : '')}>
          <div className="g2-items">
            {items.length ? items.map(({ it, i }, n) => {
              const u = uomLineName(it.diameter, it) || '', gn = grpName(it.group), qv = uomLineShown(it.diameter, it), hasP = soPriceNum(it.unitPrice) > 0
              const c = pr.lines[i]
              const edit = ro ? undefined : () => formOpen(i)
              return (
                <div key={it.id || i} className="g2-card g2-item g2-iv">
                  <div className="g2-iv-head">
                    <Circ name={it.diameter || gn || '?'} />
                    <div className="g2-iv-t"><b>{it.diameter || 'صنف بدون اسم'}</b><small>بند {n + 1}{gn ? ' · ' + gn : ''}</small></div>
                    {ro ? <span className="g2-iv-lk"><Ic n="lock" /></span> : <>
                      <button type="button" className="g2-iv-ic" aria-label="تعديل البند" onClick={() => formOpen(i)}><Ic n="pen" /></button>
                      <button type="button" className="g2-iv-ic del" aria-label="حذف البند" onClick={() => delItem(i)}><Ic n="trash" /></button>
                    </>}
                  </div>
                  <div className="g2-grid2">
                    <ItF l="التصنيف" v={gn} full onEdit={edit} />
                    <ItF l="الصنف" v={it.diameter || ''} full onEdit={edit} />
                    <ItF l="النوع" v={it.type || ''} onEdit={edit} />
                    <ItF l="الوحدة" v={u} onEdit={edit} />
                    <div className="g2-f"><label>الكمية{u ? ' بال' + u : ''}</label><div className="g2-box ro qbx">
                      {!ro && <button type="button" className="g2-qb" aria-label="زيادة" onClick={() => stepQty(i, 1)}>+</button>}
                      <span className="val num">{qv === '' || qv == null ? '0' : qv}{u && <> <small>{u}</small></>}</span>
                      {!ro && <button type="button" className="g2-qb" aria-label="تقليل" onClick={() => stepQty(i, -1)}>−</button>}
                    </div></div>
                    {priced ? <>
                      <ItF l={'سعر ال' + (u || 'وحدة')} v={hasP ? <span className="num">{nf(soPriceNum(it.unitPrice), 2)}</span> : ''} onEdit={edit} />
                      <ItF l="المواصفة" v={it.spec || ''} onEdit={edit} />
                      <ItF l="ملاحظة" v={it.notes || ''} onEdit={edit} />
                    </> : <>
                      <ItF l="المواصفة" v={it.spec || ''} onEdit={edit} />
                      <ItF l="ملاحظة" v={it.notes || ''} full onEdit={edit} />
                    </>}
                  </div>
                  {priced && hasP && c && <div className="g2-iv-tot"><span>إجمالي البند شامل الضريبة</span><b className="num">{fmt(c.c.total)} <small>ج.م</small></b></div>}
                </div>
              )
            }) : <div className="g2-card g2-empty">لسه مفيش أصناف في الأمر.<br />دوس «إضافة صنف» وابدأ.</div>}
          </div>
          {!ro && <button type="button" className="g2-add" onClick={() => formOpen(-1)}><Ic n="plus" /> إضافة صنف</button>}
          {!ro && <div className="g2-tools"><button type="button" className="g2-tool" onClick={() => act.blocked('أصناف من صورة')}><Ic n="cam" /> أصناف من صورة</button></div>}
          {pa && <div className="g2-card"><div className="g2-swrow first"><div className="tx"><div className="t">التسعير</div><div className="s">إظهار سعر البيع وإجمالي الأمر</div></div>
            <button type="button" className="g2-sw" role="switch" aria-checked={priced} aria-label="التسعير" onClick={() => { if (guard()) up(x => ed.pricing(x, !soPricingOn(x))) }} /></div></div>}
          <div className="g2-card">
            <div className="g2-trow"><span>إجمالي الكمية</span><span className="v num">{tq.text || '—'}</span></div>
            {priced && <div>
              <div className="g2-trow"><span>خصم الفاتورة</span><span className="g2-disc"><input inputMode="decimal" placeholder="0" aria-label="خصم الفاتورة" value={d.invDiscVal ?? ''} disabled={dis} onChange={e => up(x => ed.setInvDisc(x, e.target.value))} />
                <span className="g2-seg">{(['pct', 'amt'] as const).map(v => <button key={v} type="button" className={v === 'amt' ? 'igx-b igx-bg' : undefined} aria-pressed={soDiscType(d.invDiscType) === v} disabled={dis} onClick={() => up(x => ed.setInvDiscType(x, v))}>{v === 'pct' ? '%' : 'ج'}</button>)}</span></span></div>
              {T.dis > 0 && <div className="g2-trow"><span>خصم</span><span className="v num">{fmt(T.dis)}</span></div>}
              <div className="g2-trow"><span>الإجمالي قبل الضريبة</span><span className="v num">{fmt(T.sub)}</span></div>
              <div className="g2-trow"><span>الضريبة</span><span className="v num">{fmt(T.tax)}</span></div>
              <div className="g2-trow grand"><span className="l">الإجمالي</span><span className="v"><span className="num">{fmt(T.tot)}</span> <small>ج.م</small></span></div>
            </div>}
            {pr.err && <div className="g2-note">{pr.err}</div>}
          </div>
          {priced && <div className="g2-moved"><div className="so-pr-cell" id="soChargesBox">
            <div className="ig-chg-head"><b>خدمات ومصاريف إضافية (نقل / تحميل …)</b><span className="ig-chg-tot">إجمالي الخدمات قبل الضريبة: <b>{fmt(pr.CH.sub)}</b></span><button className="btn sm ghost igx-b igx-bn igx-mini" disabled={dis} onClick={() => up(x => ed.addCharge(x))}>+ إضافة خدمة</button></div>
            {(d.charges || []).map((c, i) => {
              const cu = String(c.serviceCode || ''), known = S.services.some(s => String(s.code) === cu)
              return (
                <div key={i} className="ig-chg-row">
                  <select className="inp ig-chg-svc" value={cu} disabled={dis} onChange={e => up(x => ed.setCharge(x, i, 'service', e.target.value))} aria-label="الخدمة">
                    {cu && !known ? <option value={cu}>{cu + ' — ' + (c.name || '')} (محذوفة)</option> : !cu && c.name ? <option value="">{c.name} — اختر الخدمة من القائمة</option> : <option value="">اختر الخدمة</option>}
                    {S.services.map(s => <option key={s.code} value={s.code}>{s.code} — {s.name || ''}</option>)}
                  </select>
                  {cu && !known && <span className="ig-chg-acc"><span style={{ color: 'var(--danger)', fontSize: 11 }}>⚠ الخدمة غير موجودة في القائمة</span></span>}
                  <input className="inp num ig-chg-amt" type="number" min="0" step="0.01" inputMode="decimal" placeholder="المبلغ قبل الضريبة" value={c.amount ?? ''} disabled={dis} onChange={e => up(x => ed.setCharge(x, i, 'amount', e.target.value))} />
                  <label className="ig-chg-vat"><input type="checkbox" checked={c.vat !== false} disabled={dis} onChange={e => up(x => ed.setCharge(x, i, 'vat', e.target.checked))} />تخضع للضريبة</label>
                  <button className="rm-btn ig-trash-btn" disabled={dis} onClick={() => up(x => ed.delCharge(x, i))} title="حذف الخدمة" aria-label="حذف الخدمة"><LI n="trash2" plain /></button>
                </div>
              )
            })}
          </div></div>}
        </section>

        <section className={'g2-panel' + (tab === 'pay' ? ' on' : '')}>
          <div className="g2-real"><div className="card"><div className="head"><h3>شروط السداد</h3></div><div className="body">
            <div className="so-grid">
              {([['cashPct', 'نسبة النقدي %', 100, '0.01'], ['installments', 'عدد الأقساط', 60, '1'], ['periodDays', 'فترة القسط (يوم)', 365, '1']] as const).map(([k, l, mx, st]) => (
                <div key={k} className="fld"><label>{l}</label>{tLock
                  ? <div className="inp" aria-readonly="true" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{terms[k] === '' || terms[k] == null ? '—' : String(terms[k])}</div>
                  : <input className="inp num" type="number" min="0" max={mx} step={st} value={terms[k] ?? ''} disabled={dis} onChange={e => up(x => ed.setTerm(x, k, e.target.value))} inputMode="decimal" aria-label={l} />}</div>
              ))}
            </div>
            {tLock === 'collections' ? <p style={{ color: 'var(--danger)' }}>🔒 على هذا الأمر تحصيلات مسجّلة — لا يمكن تعديل الشروط. لتعديلها لازم تلغي/ترجّع التحصيلات المخصّصة عليه أولاً.</p>
              : tLock === 'posted' ? <p style={{ color: 'var(--danger)' }}>🔒 أمر البيع اترحّلت حساباته — لا يمكن تعديل الشروط. ألغِ الترحيل أولًا من بيانات حركات المخزن اليومية.</p>
                : <p>✎ يمكنك تعديل الشروط، وعند الضغط على <b>حفظ</b> تتطبّق على كل بوالص الأمر وتتعاد جدولة الأقساط. لو النسبة 100% يتم تصفير الأقساط تلقائيًا.</p>}
          </div></div></div>
        </section>

        <section className={'g2-panel' + (tab === 'notes' ? ' on' : '')}>
          <div className="g2-real"><div className="card"><div className="head"><h3>ملاحظات أمر البيع</h3></div><div className="body"><div className="so-grid">
            <div className="fld so-notes-fld"><label>ملاحظات</label><textarea className="inp" rows={2} value={d.notes || ''} disabled={dis} onChange={e => up(x => { x.notes = e.target.value })} placeholder="ملاحظات (اختياري)" aria-label="ملاحظات" /></div>
          </div></div></div></div>
        </section>
      </div>

      <footer className="g2-dock">
        <div className="total"><span className="l">{priced ? 'إجمالي الأمر' : 'إجمالي الكمية'}</span><div className="a"><span className="num">{priced ? fmt(T.tot) : tq.text || '0'}</span> {priced && <small>ج.م</small>}</div></div>
        <button type="button" className="g2-icbtn" aria-label="مشاركة أمر البيع" onClick={act.share}><Ic n="share" /></button>
        {canPrint && <button type="button" className="g2-icbtn" aria-label="عرض وطباعة أمر البيع" onClick={act.printSale}><Ic n="print" /></button>}
        <button type="button" className="g2-save" disabled={dis} onClick={act.save}><Ic n="check" /> حفظ الأمر</button>
      </footer>
      {sheets}
      {menu && <OrderMenu items={p.menu} anchor={null} onClose={() => setMenu(false)} />}
    </div>
  )
}
