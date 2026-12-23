import { useEffect, useMemo, useRef, useState } from 'react'
import { S } from '../../../../lib/legacy/store'
import { can, soPricingAllowed } from '../../../../lib/legacy/perm'
import { soPricingOn, soQtyText, soDiscType, soComputeRemaining, soUnitSummary } from '../../../../lib/legacy/calc'
import { uomEntries, uomLineShown, uomLineName, iuUnitName, uomResolve } from '../../../../lib/legacy/uom'
import { orderHasCollections, supOrderLocked, orderDocs } from '../../../../lib/legacy/data'
import { soApprCfg, soApprStatus } from '../../../../lib/legacy/rules'
import { ed, itemsOfGroup, termsShown } from '../../../../lib/legacy/edit'
import { fmt, soPriceNum } from '../../../../lib/format'
import { acctStatus } from '../model'
import { priceTotals, lists, DateText, LI, PIPE_IC, OrderMenu } from './shared'
import { EdProps } from './types'

// شاشة أمر البيع على الكمبيوتر — نفس عناصر وكلاسات ملف 26، والستايل منقول منه في legacy-so-desk.css

const SO_COLS: [string, string, number][] = [['grp', 'التصنيف', 100], ['itm', 'الصنف', 104], ['unit', 'الوحدة', 68], ['type', 'النوع', 68], ['spec', 'المواصفة', 78], ['qty', 'الكمية', 78], ['pr-price', 'سعر الوحدة للبيع', 88], ['pr-dinp', 'خصم الصنف', 92], ['pr-sub', 'قبل الضريبة', 78], ['pr-tax', 'الضريبة', 78], ['pr-tot', 'الإجمالي', 88]]
const COL_KEY = 'ig_so_item_columns_v1'
function colUi(): { hidden: string[]; widths: Record<string, number> } {
  let v: any = { hidden: [], widths: {} }; try { const x = JSON.parse(localStorage.getItem(COL_KEY) || '{}'); if (x && typeof x === 'object') v = { ...v, ...x } } catch { }
  if (!Array.isArray(v.hidden)) v.hidden = []; if (!v.widths || typeof v.widths !== 'object') v.widths = {}; return v
}
const RS = ({ k }: { k: string }) => <span className="so-col-rs" title="اسحب لتكبير أو تصغير العمود" data-col={k} />
const APPR_L: Record<string, string> = { submit: 'إرسال للاعتماد', approve: 'اعتماد', reject: 'رفض', reset: 'إعادة للاعتماد', edit: 'تعديل' }

export default function Desk(p: EdProps) {
  const { d, up, isNew, saved, ro, steps, act } = p
  const [more, setMore] = useState(false)
  const moreBtn = useRef<HTMLButtonElement>(null)
  const [cols, setCols] = useState(colUi)
  const [colDlg, setColDlg] = useState(false)
  const [note, setNote] = useState<{ i: number; v: string } | null>(null)
  useEffect(() => {
    const h = document.documentElement, b = document.body
    h.classList.add('igmx'); b.classList.add('page-saleOrder')
    return () => { h.classList.remove('igmx'); b.classList.remove('page-saleOrder') }
  }, [])
  const L = useMemo(() => lists(d), [d])
  const pr = useMemo(() => priceTotals(d), [d])
  const ex = useMemo(() => (saved ? soComputeRemaining(saved) : null), [saved])
  const pa = soPricingAllowed(), priced = pa && soPricingOn(d)
  const canPrint = can('saleOrder', 'print')
  const tracks = SO_COLS.filter(([k]) => !cols.hidden.includes(k) && (!k.startsWith('pr-') || priced || k === 'pr-dinp')).map(([k, , def]) => Math.max(70, Math.min(420, Number(cols.widths[k]) || def)) + 'px')
  const tpl = `34px ${tracks.join(' ')} 32px 32px minmax(0,1fr)`
  const cv = { ['--so-cols' as any]: tpl } as React.CSSProperties
  const terms = termsShown(d)
  const tLock = orderHasCollections(d.orderNo) ? 'collections' : supOrderLocked(d.orderNo) ? 'posted' : ''
  const tq = soQtyText(d)
  const sa = saved ? soApprStatus(saved) : ''
  const apprOn = soApprCfg().enabled
  const bad = (k: string) => (p.badKeys.has(k) ? ' so-bad' : '')
  const pols = saved ? orderDocs(saved.orderNo).filter(x => !x.isReturn) : []
  let cur = -1; for (let i = 0; i < steps.length; i++) { if (i === 0 && !steps[0].done && steps[1] && steps[1].done) continue; if (steps[i].blocked || !steps[i].done) { cur = i; break } }
  const dis = ro || undefined
  const stTxt = isNew ? 'جديد' : d.closed ? 'مقفول' : 'مفتوح'

  const moreBox = (
    <span className="so-more-box" id="soMoreBox">
      {canPrint && <button className="btn ghost so-dl igx-b igx-bn igx-mini" onClick={act.printSale} title="أمر بيع بالأسعار — PDF"><LI n="dl" /> PDF أمر بيع</button>}
      <button className="btn ghost so-sale-btn so-dl igx-b igx-bn igx-mini" onClick={act.share}>↗ مشاركة أمر بيع</button>
      {canPrint && <button className="btn ghost so-dl igx-b igx-bn igx-mini" onClick={act.printPo} title="أمر شراء للمورد — بدون اسم العميل وبدون أسعار"><LI n="eye" /> عرض أمر شراء</button>}
      {canPrint && <button className="btn ghost so-dl igx-b igx-bn igx-mini" onClick={act.printPo} title="أمر شراء للمورد — PDF"><LI n="dl" /> PDF أمر شراء</button>}
      <button className="btn ghost so-dl igx-b igx-bn igx-mini" onClick={act.share}>↗ مشاركة أمر شراء</button>
    </span>
  )

  return (
    <div className="so-dk-root" id="app" dir="rtl" style={{ display: 'block', height: 'auto', overflow: 'visible' }}>
      <div className={'content igs-so' + (ro ? ' so-locked' : '')} id="content" style={cv}>
        <div className="page-head">
          <button className="btn ghost sm so-back-mob igx-b igx-bn igx-mini" onClick={act.back} title="كل أوامر البيع" aria-label="كل أوامر البيع">← <span className="ig-lbl">كل أوامر البيع</span></button>
          <button type="button" className="btn ghost sm igx-b igx-bn igx-mini" onClick={act.back} title="خروج للرئيسية" aria-label="خروج للرئيسية">✕ <span className="ig-lbl">خروج</span></button>
          <h2>{isNew ? 'أمر بيع جديد' : 'أمر بيع رقم ' + d.orderNo}</h2>
          <span className={'chip' + (isNew ? '' : d.closed ? '' : ' ok')}>{stTxt}</span>
          <div className="spacer" />
          <button className="btn so-ic igx-b igx-bg igx-mini" onClick={act.save} disabled={dis} style={{ background: 'var(--gold)', color: '#1a1a1a', fontWeight: 800 }} title="حفظ الأمر" aria-label="حفظ الأمر"><LI n="save" /><span className="so-bt"> حفظ الأمر</span></button>
          <button ref={moreBtn} className="btn ghost so-ic igx-b igx-bn igx-mini" onClick={() => setMore(m => !m)} title="خيارات الأمر" aria-label="خيارات الأمر" aria-haspopup="menu" aria-expanded={more}>
            <svg className="ig-ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg><span className="so-bt"> خيارات</span>
          </button>
          <span className="ph-break" />
          <div className="so-head-acts">
            <button className="btn ghost so-search-btn so-ic so-mob-hide igx-b igx-bn igx-mini" onClick={act.search} title="البحث عن أمر بيع سابق" aria-label="البحث عن أمر بيع سابق"><LI n="search" /><span className="so-bt"> بحث</span></button>
            {canPrint && <button className="btn so-viewbtn igx-b igx-bg igx-mini" onClick={act.printSale} title="عرض وطباعة أمر البيع بالأسعار"><LI n="print" /><span className="so-bt"> عرض وطباعة</span><span className="so-bt-m"> عرض</span></button>}
            <button className="btn ghost so-sharebtn igx-b igx-bn igx-mini" onClick={act.share} title="مشاركة أمر بيع" aria-label="مشاركة أمر بيع">↗<span className="so-bt"> مشاركة</span></button>
            <button className="btn ghost so-terms-btn so-ic so-mob-hide igx-b igx-bn igx-mini" onClick={act.terms} title="شروط عرض السعر المرتبطة" aria-label="شروط عرض السعر"><LI n="terms" /><span className="so-bt"> الشروط</span></button>
            {moreBox}
          </div>
          {!isNew && !d.closed && <button className="btn ghost sm igx-b igx-bn igx-mini" style={{ color: 'var(--warn)', borderColor: 'var(--warn)' }} onClick={() => act.blocked('إقفال الأمر')}><LI n="lock" /> <span className="so-bt">إقفال</span></button>}
          {!isNew && <button className="btn ghost sm so-conv-btn igx-b igx-bn igx-mini" onClick={() => act.blocked('تحويل الأمر لأمر شراء')}><LI n="cart" /> <span className="so-bt">تحويل لأمر شراء</span></button>}
          <button className="btn ghost sm so-mob-hide igx-b igx-bn igx-mini" onClick={act.newOrder}>+ <span className="ig-lbl">جديد</span></button>
          <button className="btn ghost sm so-unc-btn so-mob-hide igx-b igx-bn igx-mini" onClick={act.unclosed} title="أوامر البيع غير المقفولة — وإقفالها من هنا"><LI n="folder" /> <span className="ig-lbl">غير المقفولة</span> <span className="chip warn" style={{ marginInlineStart: 4 }}>{p.unclosed}</span></button>
        </div>
        {more && <OrderMenu items={p.menu} anchor={moreBtn.current} onClose={() => setMore(false)} />}
        <div className="so-terms-status" id="soTermsStatus">{d.termsText ? 'شروط عرض سعر مرتبطة' : 'لا توجد شروط عرض سعر مرتبطة'}</div>
        <div className={'so-status-msg' + (p.msg && p.msg.err ? ' err' : '')} id="soStatusMsg" role={p.msg && p.msg.err ? 'alert' : 'status'}>{p.msg ? p.msg.t : ''}</div>

        {!isNew && apprOn && saved && saved.appr && (saved.appr.log || []).length > 0 && (
          <details className="card" style={{ marginBottom: 12 }}>
            <summary style={{ padding: '10px 16px', cursor: 'pointer', fontWeight: 800 }}><LI n="receipt" /> سجل الاعتماد ({saved.appr.log.length})</summary>
            <div className="body" style={{ fontSize: 12, lineHeight: 2 }}>
              {saved.appr.log.map((x: any, i: number) => <div key={i}>• {APPR_L[x.act] || x.act}{x.lv ? ' (مستوى ' + x.lv + ')' : ''} — {x.name || x.by || ''} — {x.at ? new Date(x.at).toLocaleString('en-GB', { hour12: false }).slice(0, 17) : ''}{x.note ? ' — ' + x.note : ''}</div>)}
            </div>
          </details>
        )}

        <div id="gzSoPipe"><div className="gz-pipe">
          {steps.map((s, i) => [
            i > 0 && <div key={'s' + i} className="gz-pipe-sep" />,
            <div key={s.k} className={'gz-pipe-step ' + (s.done ? 'done' : i === cur ? 'current' : '') + (s.blocked ? ' blocked' : '')}>
              <div className="gz-pipe-ic"><LI n={PIPE_IC[i]} /></div>
              <div className="gz-pipe-lbl"><div className="gz-pipe-t">{s.t}</div>{s.sub && <div className="gz-pipe-sub">{s.sub}</div>}</div>
            </div>,
          ])}
        </div></div>

        <div className="gz-so-panels">
          <div className="gz-so-panel gz-on" data-tab="data">
            {ex && saved && (ex.linkedCount > 0 || pols.length > 0) && (
              <div className="card so-exec" style={{ borderColor: 'var(--gold)' }}><div className="so-exec-row">
                <b className="so-ex-t">حالة التنفيذ</b>
                <span className="so-ex-i"><i>المخطط</i><b style={{ direction: 'ltr' }}>{soUnitSummary(ex, 'planned')}</b></span>
                <span className="so-ex-i"><i>المسحوب</i><b style={{ direction: 'ltr', color: 'var(--warn)' }}>{soUnitSummary(ex, 'used')}</b>{ex.linkedCount > 0 && <small>({ex.linkedCount} بوليصة)</small>}</span>
                <span className="so-ex-i"><i>المتبقي</i><b style={{ direction: 'ltr', color: 'var(--gold-text)' }}>{soUnitSummary(ex, 'remaining')}</b></span>
                {pols.length > 0 && <span className="so-ex-i"><i>البوالص</i>{pols.map(x => <span key={x.id} className="pchip so-ex-p" title={x.date + (x.posted ? ' · مرحّلة' : '')}><b>{x.policyNo}</b></span>)}</span>}
              </div></div>
            )}
            {!isNew && (
              <div className="so-loaded-actions">
                <button className="btn danger igx-b igx-br" onClick={() => act.blocked('حذف الأمر')} disabled={dis}><LI n="trash" /> حذف الأمر</button>
                {apprOn && sa === 'approved' && <button type="button" className="btn ghost igx-b igx-bn" style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }} onClick={() => act.blocked('إلغاء الاعتماد')} title="إلغاء اعتماد المبيعات والحسابات وإرجاع الأمر للاعتماد من الأول">↩ إلغاء الاعتماد</button>}
                <button className="btn ghost igx-b igx-bn" onClick={act.newOrder}>+ أمر جديد</button>
              </div>
            )}
            <div className="card"><div className="head"><h3>بيانات أمر البيع</h3></div><div className="body">
              <div className="so-grid so-2rows" style={{ gridTemplateColumns: 'repeat(6, minmax(0px, 1fr))' }}>
                <div className={'fld req' + (String(d.orderNo || '').trim() ? ' filled' : '')} style={{ gridColumn: 'span 3' }}><label>رقم الأمر</label>
                  <input className={'inp' + bad('orderNo')} id="soOrderNo" value={d.orderNo || ''} disabled={dis} onChange={e => up(x => { x.orderNo = e.target.value })} placeholder="0001" aria-label="رقم الأمر" />
                </div>
                <div className="fld" style={{ gridColumn: 'span 3' }}><label>التاريخ</label>
                  <DateText className="inp" id="soDate" label="التاريخ" value={d.date || ''} disabled={dis} onChange={v => up(x => { x.date = v })} />
                </div>
                <div className={'fld req' + (d.customer ? ' filled' : '')} style={{ gridColumn: 'span 3' }}><label>اسم العميل</label>
                  <select className={'inp' + bad('customer')} id="soCustomer" value={d.customer || ''} disabled={dis} onChange={e => up(x => ed.pickCustomer(x, e.target.value))} aria-label="اسم العميل">
                    <option value="" />{L.cust.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                  </select>
                </div>
                <div className={'fld req' + (d.supplier ? ' filled' : '')} style={{ gridColumn: 'span 3' }}><label>اسم المورد</label>
                  <select className={'inp' + bad('supplier')} id="soSupplier" value={d.supplier || ''} disabled={dis} onChange={e => up(x => { x.supplier = e.target.value })} aria-label="اسم المورد">
                    <option value="" />{L.sup.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                  </select>
                </div>
                <div className="fld"><label>المخزن (للترحيل المحاسبي) *</label>
                  <select className={'inp' + bad('warehouseId')} id="soWarehouse" value={d.warehouseId || ''} disabled={dis} onChange={e => up(x => { x.warehouseId = e.target.value })} aria-label="المخزن (للترحيل المحاسبي) *">
                    <option value="">— اختر المخزن —</option>{L.wh.map(w => <option key={w.id} value={w.id}>{w.code} — {w.name}</option>)}
                  </select>
                </div>
                <div className="fld"><label>مندوب المبيعات</label>
                  <select className="inp" id="soSalesRep" value={d.repCode || ''} disabled={dis} onChange={e => up(x => ed.repPick(x, e.target.value))} aria-label="مندوب المبيعات">
                    <option value="">— بدون مندوب —</option>{L.repGroups.map(g => <optgroup key={g.label} label={g.label}>{g.reps.map(r => <option key={r.code} value={r.code}>{r.code} — {r.name}</option>)}</optgroup>)}
                  </select>
                </div>
                <div className="fld"><label>عناية</label><input className="inp" id="soAttention" value={d.attention || ''} disabled={dis} onChange={e => up(x => { x.attention = e.target.value })} placeholder="اسم المسئول (اختياري)" aria-label="عناية" /></div>
                <div className="fld"><label>مسئول التواصل</label><input className="inp" id="soContactName" value={d.contactName || ''} disabled={dis} onChange={e => up(x => { x.contactName = e.target.value })} placeholder="اسم مسئول التواصل" aria-label="مسئول التواصل" /></div>
                <div className="fld"><label>رقم التواصل</label><input className="inp" id="soContactPhone" value={d.contactPhone || ''} disabled={dis} onChange={e => up(x => { x.contactPhone = e.target.value })} placeholder="رقم التليفون" aria-label="رقم التواصل" /></div>
                <div className="fld"><label>عنوان التوصيل</label><input className="inp" id="soAddress" value={d.address || ''} disabled={dis} onChange={e => up(x => { x.address = e.target.value })} placeholder="عنوان التوصيل" aria-label="عنوان التوصيل" /></div>
                <div className="fld"><label>مندوب التسليم <span style={{ color: 'var(--text-dim)', fontWeight: 400, fontSize: 11 }}>(يظهر في طباعة أمر البيع)</span></label>
                  <select className="inp" id="soRep" value={d.deliveryRepCode || ''} disabled={dis} onChange={e => up(x => ed.delivPick(x, e.target.value))} aria-label="مندوب التسليم (يظهر في طباعة أمر البيع)">
                    <option value="">— بدون مندوب —</option>
                    {!d.deliveryRepCode && d.rep && <option value="" disabled>{d.rep}</option>}
                    {L.repGroups.map(g => <optgroup key={g.label} label={g.label}>{g.reps.map(r => <option key={r.code} value={r.code}>{r.code} — {r.name}</option>)}</optgroup>)}
                  </select>
                </div>
                <div className="fld so-flag-fld"><label>زيادة كمية التسليم</label>
                  <label className="so-switch" htmlFor="soAllowOverDelivery" title="السماح بزيادة كمية التسليم عن أمر البيع"><input type="checkbox" id="soAllowOverDelivery" checked={d.allowOverDelivery !== false} disabled={dis} onChange={e => up(x => { x.allowOverDelivery = e.target.checked })} /><span className="so-switch-track" /><span className="so-switch-txt">السماح بالزيادة عن أمر البيع</span></label>
                </div>
                {apprOn && <div className="so-ap-stack">
                  <div className="fld so-flag-fld so-appr-fld so-ap-s" title={isNew ? 'احفظ الأمر أولًا ليُرسل للاعتماد' : ''}><label className="so-switch so-ap-chk"><input type="checkbox" disabled tabIndex={-1} checked={sa === 'approved'} readOnly /><span>اعتماد مبيعات</span><b style={{ color: sa === 'approved' ? 'var(--ok)' : 'var(--warn)' }}>{sa === 'approved' ? '✔' : '✘'}</b></label></div>
                  {!isNew && <div className="fld so-flag-fld so-appr-fld so-ap-c"><label className="so-switch so-ap-chk"><input type="checkbox" disabled tabIndex={-1} checked={!!d.closed} readOnly /><span>مقفول</span><b style={{ color: d.closed ? 'var(--ok)' : 'var(--warn)' }}>{d.closed ? '✔' : '✘'}</b></label></div>}
                  <div className="fld so-flag-fld so-appr-fld so-ap-a" title="بعد اعتماد المبيعات"><label className="so-switch so-ap-chk"><input type="checkbox" disabled tabIndex={-1} checked={!!saved && acctStatus(saved) === 'approved' && sa === 'approved'} readOnly /><span>اعتماد حسابات</span><b style={{ color: saved && sa === 'approved' && acctStatus(saved) === 'approved' ? 'var(--ok)' : 'var(--warn)' }}>{saved && sa === 'approved' && acctStatus(saved) === 'approved' ? '✔' : '✘'}</b></label></div>
                </div>}
              </div>
            </div></div>
          </div>

          <div className="gz-so-panel gz-on" data-tab="items">
            <div className="card" style={{ marginTop: 16 }}><div className="head"><h3>تفاصيل الطلب (الأصناف)</h3>
              <div style={{ marginRight: 'auto', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                {pa && <div className="so-flag-fld"><label className="so-switch" htmlFor="soPricingSw" title="إظهار سعر الوحدة للبيع وبيانات التسعير لكل صنف وإجمالي الأمر (اختياري)"><input type="checkbox" id="soPricingSw" checked={priced} onChange={e => up(x => ed.pricing(x, e.target.checked))} /><span className="so-switch-track" /><span className="so-switch-txt">التسعير (اختياري)</span></label></div>}
                <button className="btn ghost sm so-cols-control igx-b igx-bn igx-mini" type="button" onClick={() => setColDlg(true)} title="إظهار وإخفاء أعمدة الأصناف وضبط عرضها">▥ ضبط الأعمدة</button>
                <button className="btn ghost sm so-ocr-btn" type="button" onClick={() => act.blocked('استيراد الأصناف من صورة')} title="استيراد الأصناف من صورة ورقة (مطبوعة أو بخط اليد)" aria-label="استيراد صورة">📷</button>
                <button className="btn sm igx-b igx-bg igx-mini" disabled={dis} onClick={() => up(x => ed.addItem(x))}>+ إضافة صنف</button>
              </div>
            </div>
              <div className={'body so-pr-wrap so-dm-item' + (priced ? ' so-pr-on' : '')} id="soPrWrap">
                <div className="so-disc-bar so-pr-cell"><span className="so-disc-msg" id="soDiscMsg">{pr.err || ''}</span></div>
                <div className="so-pr-scroll">
                  <div className={'so-items-wrap ' + cols.hidden.map(k => 'so-hide-' + k).join(' ')} id="soItemsWrap">
                    <div className="so-item-head" style={cv}>
                      <div className="srn">#</div>
                      {SO_COLS.map(([k, t]) => <div key={k} className={'mini ' + (k.startsWith('pr-') ? 'so-pr-cell ' : '') + k}><span>{k === 'pr-price' ? 'سعر الوحدة' : t}</span><RS k={k} /></div>)}
                      <div className="hd-ico">ملاحظة</div><div className="hd-ico">حذف</div><div className="so-stk-hd" />
                    </div>
                    {d.items.map((it, i) => {
                      const grpItems = itemsOfGroup(it.group || ''), ents = it.diameter ? uomEntries(it.diameter) : [], dt = soDiscType(it.discType)
                      const lu = it.diameter ? uomResolve(it.diameter, it) : null, un = uomLineName(it.diameter, it) || ''
                      const c = pr.lines[i], f = (v: number) => (c && c.has ? fmt(v) : '—')
                      const has = (k: string) => p.badKeys.has('it' + i + ':' + k) ? ' so-bad' : ''
                      return (
                        <div key={it.id || i} className="so-item-row" style={cv}>
                          <div className="srn">{i + 1}</div>
                          <div className="mini grp"><label>التصنيف <span style={{ color: '#c0392b' }}>*</span></label>
                            <select className={'inp' + has('group')} required value={it.group || ''} disabled={dis} onChange={e => up(x => ed.pickGroup(x, i, e.target.value))}>
                              <option value="">— اختر التصنيف —</option>{S.itemGroups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                            </select><RS k="grp" /></div>
                          <div className={'mini itm req' + (it.diameter ? ' filled' : '')}><label>الصنف</label>
                            <select className={'inp' + has('diameter')} value={it.diameter || ''} disabled={dis} onChange={e => up(x => ed.pickItem(x, i, e.target.value))}>
                              <option value="">اختر الصنف</option>{grpItems.map(g => <option key={g.name} value={g.name}>{g.name}</option>)}
                              {it.diameter && !grpItems.some(g => g.name === it.diameter) && <option value={it.diameter}>{it.diameter}</option>}
                            </select><RS k="itm" /></div>
                          <div className="mini unit"><label>الوحدة</label>
                            {ents.length ? <select className="inp" value={lu ? String(lu.unitNo) : ''} disabled={dis} onChange={e => up(x => ed.setUnit(x, i, e.target.value))}>{ents.map(e => <option key={String(e.unitNo)} value={String(e.unitNo)}>{iuUnitName(e.unitNo)}</option>)}</select>
                              : <select className="inp" disabled title="اختر الصنف أولًا" aria-label="اختر الصنف أولًا">{un ? <option>{un}</option> : <><option>طن</option><option>كيلو</option></>}</select>}
                            <RS k="unit" /></div>
                          <div className={'mini type req' + (it.type ? ' filled' : '')}><label>النوع</label>
                            <select className={'inp' + has('type')} value={it.type || ''} disabled={dis} onChange={e => up(x => ed.setItem(x, i, 'type', e.target.value))}>
                              <option value="">اختر</option>{S.types.map(t => <option key={t} value={t}>{t}</option>)}
                              {it.type && !S.types.includes(it.type) && <option value={it.type}>{it.type}</option>}
                            </select><RS k="type" /></div>
                          <div className="mini spec"><label>المواصفة</label><input className="inp" value={it.spec || ''} disabled={dis} onChange={e => up(x => ed.setItem(x, i, 'spec', e.target.value))} placeholder="B500DWR" aria-label="B500DWR" /><RS k="spec" /></div>
                          <div className={'mini qty req' + (it.qty ? ' filled' : '')}><label>الكمية ({un}) <span className="uom-hint" /></label>
                            <input className={'inp num' + has('qty')} type="number" min="0" step="0.001" value={uomLineShown(it.diameter, it) ?? ''} disabled={dis} onChange={e => up(x => ed.setQty(x, i, e.target.value))} inputMode="decimal" /><RS k="qty" /></div>
                          <div className="mini so-pr-cell pr-price"><label title="سعر الوحدة للبيع شامل الضريبة (اختياري)">سعر الوحدة للبيع</label><input className="inp num" type="number" min="0" step="0.01" inputMode="decimal" placeholder="اختياري" value={it.unitPrice ?? ''} disabled={dis} onChange={e => up(x => ed.setPrice(x, i, e.target.value))} aria-label="اختياري" /><RS k="pr-price" /></div>
                          <div className="mini so-pr-cell pr-dinp"><label title="خصم على هذا الصنف: نسبة % أو مبلغ ثابت (على القيمة قبل الضريبة)">خصم الصنف</label><div className="so-dinp"><input className="inp num" type="number" min="0" step="0.01" inputMode="decimal" placeholder="0" value={it.discVal ?? ''} disabled={dis} onChange={e => up(x => ed.setItemDisc(x, i, e.target.value))} aria-label="0" /><select className="inp" value={dt} disabled={dis} onChange={e => up(x => ed.setItemDiscType(x, i, e.target.value))} aria-label="نوع الخصم"><option value="pct">%</option><option value="amt">ج</option></select></div><RS k="pr-dinp" /></div>
                          <div className="mini so-pr-cell pr-sub"><label>قبل الضريبة</label><div className="inp so-pr-calc">{c ? f(c.c.subtotal) : '—'}</div><RS k="pr-sub" /></div>
                          <div className="mini so-pr-cell pr-tax"><label>الضريبة</label><div className="inp so-pr-calc">{c ? f(c.c.tax) : '—'}</div><RS k="pr-tax" /></div>
                          <div className="mini so-pr-cell pr-tot"><label>الإجمالي</label><div className="inp so-pr-calc so-pr-tot">{c ? f(c.c.total) : '—'}</div><RS k="pr-tot" /></div>
                          <button className={'note-icon-btn so-note-btn ' + (it.notes ? 'has-note' : '')} onClick={() => setNote({ i, v: it.notes || '' })} title={it.notes ? it.notes : 'إضافة ملاحظة'} aria-label="ملاحظة الصنف"><LI n="note" plain /></button>
                          <button className="rm-btn so-trash-btn" onClick={() => up(x => ed.delItem(x, i))} title="حذف الصنف" aria-label="حذف الصنف" disabled={dis}><LI n="trash2" plain /></button>
                          <div className="so-stk" />
                        </div>
                      )
                    })}
                    <div className="so-item-row so-tot-row" style={cv}>
                      <div className="so-tot-lblcell"><span className="so-tot-lbl">الإجماليات</span>
                        <span className="so-inv-disc-wrap"><label htmlFor="soInvDiscVal">خصم الفاتورة</label><input className="inp num" type="number" min="0" step="0.01" inputMode="decimal" placeholder="0" id="soInvDiscVal" value={d.invDiscVal ?? ''} disabled={dis} onChange={e => up(x => ed.setInvDisc(x, e.target.value))} aria-label="خصم الفاتورة" /><select className="inp" id="soInvDiscType" value={soDiscType(d.invDiscType)} disabled={dis} onChange={e => up(x => ed.setInvDiscType(x, e.target.value))} aria-label="نوع الخصم"><option value="pct">%</option><option value="amt">ج</option></select></span>
                      </div>
                      <div className="mini qty req"><b id="soTotalQty">{tq.text}</b><span id="soTotalUnit" /><RS k="qty" /></div>
                      <div className="mini so-pr-cell pr-price"><RS k="pr-price" /></div>
                      <div className="mini so-pr-cell pr-dinp"><b id="soTDis">{fmt(pr.T.dis)}</b><RS k="pr-dinp" /></div>
                      <div className="mini so-pr-cell pr-sub"><b id="soTSub">{fmt(pr.T.sub)}</b><RS k="pr-sub" /></div>
                      <div className="mini so-pr-cell pr-tax"><b id="soTTax">{fmt(pr.T.tax)}</b><RS k="pr-tax" /></div>
                      <div className="mini so-pr-cell pr-tot"><b id="soTTot">{fmt(pr.T.tot)}</b><RS k="pr-tot" /></div>
                      <div className="so-tot-empty" /><div className="so-tot-empty" /><div className="so-tot-empty" />
                    </div>
                    <div className="so-add-bottom"><button type="button" className="btn sm igx-b igx-bg igx-mini" disabled={dis} onClick={() => up(x => ed.addItem(x))}>+ إضافة صنف</button></div>
                  </div>
                  <div className="so-pr-cell" id="soChargesBox">
                    <div className="ig-chg-head"><b>خدمات ومصاريف إضافية (نقل / تحميل …)</b><span className="ig-chg-tot">إجمالي الخدمات قبل الضريبة: <b id="soTChg">{fmt(pr.CH.sub)}</b></span><button className="btn sm ghost igx-b igx-bn igx-mini" disabled={dis} onClick={() => up(x => ed.addCharge(x))}>+ إضافة خدمة</button></div>
                    {(d.charges || []).map((c, i) => {
                      const cur = String(c.serviceCode || ''), known = S.services.some(s => String(s.code) === cur)
                      return (
                        <div key={i} className="ig-chg-row">
                          <select className="inp ig-chg-svc" value={cur} disabled={dis} onChange={e => up(x => ed.setCharge(x, i, 'service', e.target.value))} aria-label="الخدمة">
                            {cur && !known ? <option value={cur}>{cur + ' — ' + (c.name || '')} (محذوفة)</option> : !cur && c.name ? <option value="">{c.name} — اختر الخدمة من القائمة</option> : <option value="">اختر الخدمة</option>}
                            {S.services.map(s => <option key={s.code} value={s.code}>{s.code} — {s.name || ''}</option>)}
                          </select>
                          <span className="ig-chg-acc">{cur && !known ? <span style={{ color: 'var(--danger)', fontSize: 11 }}>⚠ الخدمة غير موجودة في القائمة</span> : null}</span>
                          <input className="inp num ig-chg-amt" type="number" min="0" step="0.01" inputMode="decimal" placeholder="المبلغ قبل الضريبة" value={c.amount ?? ''} disabled={dis} onChange={e => up(x => ed.setCharge(x, i, 'amount', e.target.value))} />
                          <label className="ig-chg-vat"><input type="checkbox" checked={c.vat !== false} disabled={dis} onChange={e => up(x => ed.setCharge(x, i, 'vat', e.target.checked))} />تخضع للضريبة</label>
                          <button className="rm-btn ig-trash-btn" disabled={dis} onClick={() => up(x => ed.delCharge(x, i))} title="حذف الخدمة" aria-label="حذف الخدمة"><LI n="trash2" plain /></button>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="gz-so-panel gz-on" data-tab="pay">
            <div className="card" style={{ marginTop: 16 }}><div className="head"><h3>شروط السداد <span style={{ color: 'var(--text-dim)', fontWeight: 400, fontSize: 12 }}>— المصدر الوحيد لكل بوالص الأمر</span></h3></div><div className="body">
              <div className="so-grid">
                {([['cashPct', 'نسبة النقدي %', 100, '0.01'], ['installments', 'عدد الأقساط', 60, '1'], ['periodDays', 'فترة القسط (يوم)', 365, '1']] as const).map(([k, l, mx, st]) => (
                  <div key={k} className="fld"><label>{l}</label>{tLock
                    ? <div className="inp" aria-readonly="true">{terms[k] === '' || terms[k] == null ? '—' : String(terms[k])}</div>
                    : <input className="inp num" type="number" min="0" max={mx} step={st} value={terms[k] ?? ''} disabled={dis} onChange={e => up(x => ed.setTerm(x, k, e.target.value))} inputMode="decimal" aria-label={l} />}</div>
                ))}
              </div>
              {tLock === 'collections' ? <p style={{ marginTop: 10, color: 'var(--danger)', fontSize: 12 }}>🔒 على هذا الأمر تحصيلات مسجّلة — لا يمكن تعديل الشروط. لتعديلها لازم تلغي/ترجّع التحصيلات المخصّصة عليه أولاً.</p>
                : tLock === 'posted' ? <p style={{ marginTop: 10, color: 'var(--danger)', fontSize: 12 }}>🔒 أمر البيع اترحّلت حساباته — لا يمكن تعديل الشروط. ألغِ الترحيل أولًا من بيانات حركات المخزن اليومية.</p>
                  : <p style={{ marginTop: 10, color: 'var(--text-dim)', fontSize: 12 }}>✎ يمكنك تعديل الشروط، وعند الضغط على <b>حفظ</b> تتطبّق على كل بوالص الأمر وتتعاد جدولة الأقساط. لو النسبة 100% يتم تصفير الأقساط تلقائيًا.</p>}
            </div></div>
          </div>

          <div className="gz-so-panel gz-on" data-tab="notes"><div className="card"><div className="head"><h3>ملاحظات أمر البيع</h3></div><div className="body"><div className="so-grid">
            <div className="fld so-notes-fld"><label>ملاحظات</label><textarea className="inp" id="soNotes" rows={2} value={d.notes || ''} disabled={dis} onChange={e => up(x => { x.notes = e.target.value })} placeholder="ملاحظات (اختياري)" aria-label="ملاحظات" /></div>
          </div></div></div></div>
        </div>
        <div className="so-save-bottom"><button className="btn igx-b igx-bg" onClick={act.save} disabled={dis}><LI n="save" /> حفظ أمر البيع</button></div>
      </div>

      {colDlg && <ColsDlg cols={cols} onClose={() => setColDlg(false)} onSave={v => { try { localStorage.setItem(COL_KEY, JSON.stringify(v)) } catch { } setCols(v); setColDlg(false) }} />}
      {note && (
        <div className="ig-dlg-bg" onClick={() => setNote(null)}>
          <div className="ig-dlg" role="dialog" aria-modal="true" onClick={e => e.stopPropagation()} dir="rtl">
            <h3>ملاحظة الصنف #{note.i + 1}{d.items[note.i] && d.items[note.i].diameter ? ' — ' + d.items[note.i].diameter : ''}</h3>
            <div className="fld"><label>الملاحظة</label><textarea className="inp" rows={4} placeholder="اكتب الملاحظة هنا..." value={note.v} disabled={dis} autoFocus onChange={e => setNote({ ...note, v: e.target.value })} /></div>
            <p className="hint">هذه الملاحظة خاصة بهذا الصنف فقط.</p>
            <div className="acts">
              {!ro && <button type="button" className="ok" onClick={() => { const v = note.v.trim(), i = note.i; up(x => ed.setItem(x, i, 'notes', v)); setNote(null); act.toast(v ? 'تم حفظ الملاحظة' : 'تم مسح الملاحظة') }}>حفظ</button>}
              <button type="button" className="no" onClick={() => setNote(null)}>إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function ColsDlg({ cols, onClose, onSave }: { cols: { hidden: string[]; widths: Record<string, number> }; onClose: () => void; onSave: (v: { hidden: string[]; widths: Record<string, number> }) => void }) {
  const [h, setH] = useState<string[]>(cols.hidden)
  return (
    <div className="ig-dlg-bg" onClick={onClose}>
      <div className="ig-dlg" role="dialog" aria-modal="true" onClick={e => e.stopPropagation()} dir="rtl">
        <h3>إعداد أعمدة أصناف أمر البيع</h3>
        <p className="hint" style={{ marginBottom: 8 }}>فعّل العمود لإظهاره، وألغِ التفعيل لإخفائه.</p>
        {SO_COLS.map(([k, l]) => (
          <label key={k} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '8px 4px', borderBottom: '1px solid #E8D9B8' }}>
            <span>{l}</span><input type="checkbox" checked={!h.includes(k)} onChange={e => setH(e.target.checked ? h.filter(x => x !== k) : [...h, k])} style={{ width: 17, height: 17, accentColor: '#D4A017' }} />
          </label>
        ))}
        <div className="acts">
          <button type="button" className="ok" onClick={() => onSave({ hidden: h, widths: cols.widths })}>حفظ</button>
          <button type="button" className="no" onClick={() => onSave({ hidden: [], widths: {} })}>رجوع للأصل</button>
          <button type="button" className="no" onClick={onClose}>إلغاء</button>
        </div>
      </div>
    </div>
  )
}
