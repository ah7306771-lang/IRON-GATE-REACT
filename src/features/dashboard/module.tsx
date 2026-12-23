// @ts-nocheck
// لوحات الأنظمة — adBuild من البرنامج القديم بنفس القوالب (المبيعات / المشتريات / البنوك / الخزينة / المخزون / العهد / البيانات الأساسية)
import type { DashData } from './data'
import { igIco } from './legacy/icons'
import { decorate } from './legacy/dom'
import './legacy/dash-extra.css'
import {
  setEngine, state, custodyCache, trBal, escapeHtml, dashAllowed, showBuy, showSell, supplyAmounts, salesInstallmentBaseRows, chequeRegisterAll, chequeDays,
  dxIsCollectionEntry, iuDefaultUnitName, iuBaseUnitName,
} from './legacy/engine'

export interface ModK { top?: string; k?: string; ksCls?: string; c?: string; t?: string; t2?: string; rest?: string }

const adK = (ic, l, v, sub, tone, go_?) => `<button class="ad-k ad-${tone || 'n'}" ${go_ ? `onclick="${go_}"` : ''}><span class="ad-ki">${igIco(ic)}</span><span class="ad-kl">${l}</span><strong>${v}</strong><small>${sub || ''}</small></button>`
const adN = (n) => { const v = Math.round(+n || 0); return (v < 0 ? '‎' : '') + v.toLocaleString('en-US') }
const adA = (k) => Array.isArray(state[k]) ? state[k] : []
const adCur = () => state.settings && state.settings.currency || 'ج.م'
const adBadge = (t, c) => `<span class="ad-bd ${c}">${t}</span>`
function adMonths(n, fwd?) {
  const d = new Date(), out = []
  for (let i = 0; i < n; i++) { const x = fwd ? new Date(d.getFullYear(), d.getMonth() + i, 1) : new Date(d.getFullYear(), d.getMonth() - (n - 1 - i), 1); out.push({ k: x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0'), lbl: new Intl.DateTimeFormat('ar-EG-u-nu-latn', { month: 'short' }).format(x) }) }
  return out
}
function adChart(title, M, A, B?, la?, lb?) {
  const mx = Math.max(1, ...A, ...(B || [0]))
  return `<div class="ad-card"><h3>${title}</h3><div class="ad-ch">` + M.map((m, i) => `<div class="ad-col"><div class="ad-bars"><i style="height:${Math.max(2, A[i] / mx * 100)}%" title="${adN(A[i])}"></i>${B ? `<i class="b2" style="height:${Math.max(2, B[i] / mx * 100)}%" title="${adN(B[i])}"></i>` : ''}</div><em>${adN(A[i])}</em><span>${m.lbl}</span></div>`).join('') + `</div>${B ? `<div class="ad-lg"><b></b>${la}<b class="b2"></b>${lb}</div>` : ''}</div>`
}
function adTable(title, cols, rows, go_?) {
  return `<div class="ad-card"><h3>${title}${go_ ? `<a onclick="${go_}">عرض الكل ‹</a>` : ''}</h3>` + (rows.length ? `<div class="ad-tw"><table><thead><tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<div class="ad-empty">لا توجد بيانات حاليًا</div>`) + `</div>`
}
function adNotesData() {
  const E = adA('treasuryEntries').filter((e) => e.entryKind !== 'gl' && e.method === 'bank')
  const due = (a, b) => String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999')), sum = (a) => a.reduce((t, e) => t + (+e.amount || 0), 0)
  const rec = E.filter((e) => e.direction === 'in' && e.status === 'receivable').sort(due), col = E.filter((e) => e.direction === 'in' && ['pending', 'deposited'].includes(e.status)).sort(due), pay = E.filter((e) => e.direction === 'out' && !['collected', 'returned', 'guarantee', 'endorsed_out'].includes(e.status) && e.chqImpact !== 'endorseOut').sort(due)
  return { rec, col, pay, sRec: sum(rec), sCol: sum(col), sPay: sum(pay) }
}
function adBankName(code, fb) { const b = (state.banks || []).find((x) => String(x.code) === String(code)); return b ? b.name : fb || code || '—' }
function adDueBadge(e) { const d = chequeDays(e); return d === null ? '—' : d < 0 ? adBadge('متأخر ' + -d + ' يوم', 'r') : adBadge(d === 0 ? 'اليوم' : 'بعد ' + d + ' يوم', d <= 7 ? 'y' : 'g') }

/** adTrPanel + adTrPaint: الأرصدة محسوبة مسبقًا وقت التحميل، فبتترسم مرة واحدة بقيمها النهائية */
function adTrPanel(gid) {
  const N = adNotesData(), cur = adCur(), val = (v) => adN(v) + ` <em>${cur}</em>`, sk = '<span class="ig-skb" style="display:inline-block;width:90px;height:20px;vertical-align:middle"></span>'
  const c = trBal && trBal.ad
  const fb = (v) => `<span style="${v < -4e-3 ? 'color:#b91c1c;font-weight:800' : ''}">${v < -4e-3 ? '‎' : ''}${adN(v)}</span>`
  const colBy = {}
  N.col.forEach((e) => { const k = e.treasury || ''; colBy[k] = (colBy[k] || 0) + (+e.amount || 0) })
  const tot = (k) => { const list = c && c[k]; return list ? fb(list.reduce((t, x) => t + x.bal, 0)) + ' <em>' + adCur() + '</em>' : sk }
  const sub = (k) => { const list = c && c[k]; return list ? list.length + (k === 'safe' ? ' خزينة' : ' بنك') + (list.some((x) => !x.lk) ? ' · بعضها غير مربوط بالأستاذ العام' : '') : 'جاري حساب الرصيد…' }
  const kp = adK('🗄', 'أرصدة الخزن', `<span id="adTrSafeTot">${tot('safe')}</span>`, `<span id="adTrSafeSub">${sub('safe')}</span>`, 'g') + adK('🏦', 'أرصدة البنوك', `<span id="adTrBankTot">${tot('bank')}</span>`, `<span id="adTrBankSub">${sub('bank')}</span>`, 'b') + adK('📥', 'أوراق القبض', val(N.sRec), N.rec.length + ' ورقة · تحت التحصيل ' + adN(N.sCol), 'g', "go('chequeRegister')") + adK('📤', 'أوراق الدفع', val(N.sPay), N.pay.length + ' ورقة مستحقة السداد', 'r', "txGo('payments','bank')")
  const body = (k, n) => {
    const list = c && c[k]
    if (!list) return `<tr><td colspan="${n}" class="ad-empty">جاري حساب الأرصدة…</td></tr>`
    if (!list.length) return `<tr><td colspan="4" class="ad-empty">لا توجد ${k === 'safe' ? 'خزن' : 'بنوك'} معرّفة</td></tr>`
    const t = list.reduce((s, x) => s + x.bal, 0)
    return list.map((x) => `<tr><td><b>${escapeHtml(x.name || '—')}</b></td><td>${escapeHtml(x.code || '')}</td><td>${x.ok ? fb(x.bal) : '<span title="تعذّر حساب الرصيد">—</span>'}</td>${k === 'bank' ? `<td>${colBy[x.code] ? adN(colBy[x.code]) : '—'}</td>` : ''}</tr>`).join('') + `<tr style="background:#fdf6e3;font-weight:800"><td colspan="2">الإجمالي</td><td>${fb(t)}</td>${k === 'bank' ? `<td>${adN(Object.values(colBy).reduce((a, b) => a + b, 0))}</td>` : ''}</tr>`
  }
  const tbl = (id, title, cols2, k) => `<div class="ad-card"><h3>${title}<a onclick="adTrRefresh()">تحديث ↻</a></h3><div class="ad-tw"><table><thead><tr>${cols2.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody id="${id}">${body(k, cols2.length)}</tbody></table></div></div>`
  const safes = tbl('adTrSafeBody', 'أرصدة الخزن', ['اسم الخزينة', 'الكود', 'الرصيد'], 'safe'), banks = tbl('adTrBankBody', 'أرصدة البنوك', ['اسم البنك', 'الكود', 'الرصيد', 'شيكات تحت التحصيل'], 'bank')
  const noteRows = (l, p) => l.slice(0, 8).map((e) => [String(e.dueDate || '—'), e[p] || e.customer || e.supplier || '—', adBankName(e.treasury, e.bank || e.bankName), adN(e.amount), adDueBadge(e)])
  const cols = ['الاستحقاق', 'الجهة', 'البنك', 'القيمة', 'الموقف']
  return { top: `<div class="ad-ks ad-ks-bal" style="margin-bottom:14px">${kp}</div>`, rest: `<div class="ad-g2" style="margin-top:14px">${gid === 'banking' ? banks + safes : safes + banks}</div><div class="ad-g2" style="margin-top:14px">${adTable('أوراق القبض (شيكات العملاء)', cols, noteRows(N.rec, 'customer'), "go('chequeRegister')")}${adTable('أوراق الدفع (شيكات الموردين)', cols, noteRows(N.pay, 'supplier'), "txGo('payments','bank')")}</div>` }
}

function adItemSalesAgg(mk) {
  const items = {}, cats = {}
  let totV = 0, totQ = 0, docs = 0
  adA('shipments').forEach((sh) => {
    const k = String(sh.date || '').slice(0, 7)
    if (k !== mk) return
    let hit = false
    ;(sh.items || []).forEach((it) => {
      let v = 0
      try { v = +supplyAmounts(sh, it).subtotal || 0 } catch (_) { v = 0 }
      const q = +it.actualWeight || +it.qty || 0, type = it.item_type || it.type || 'بدون تصنيف', dia = it.diameter || '—'
      const ik = type + '||' + dia, r = items[ik] || (items[ik] = { type, dia, q: 0, v: 0 })
      r.q += q; r.v += v
      const c = cats[type] || (cats[type] = { q: 0, v: 0 })
      c.q += q; c.v += v; totV += v; totQ += q; hit = true
    })
    if (hit) docs++
  })
  return { items: Object.values(items).sort((a, b) => b.v - a.v), cats: Object.entries(cats).map(([t, c]) => ({ type: t, q: c.q, v: c.v })).sort((a, b) => b.v - a.v), totV, totQ, docs }
}
function adItemSalesDash(mk) {
  if (!showSell('supply')) return ''
  let A
  try { A = adItemSalesAgg(mk) } catch (_) { return '' }
  const uOf = (d) => { try { return iuDefaultUnitName(d) || iuBaseUnitName(d) || '' } catch (_) { return '' } }
  const t1 = adTable('الأصناف الأكثر مبيعًا — هذا الشهر (بوالص التوريد المرحّلة)', ['التصنيف', 'الصنف', 'الكمية', 'القيمة'], A.items.slice(0, 8).map((r) => [escapeHtml(r.type), escapeHtml(r.dia), adN(r.q) + ' ' + (uOf(r.dia) ? escapeHtml(uOf(r.dia)) : '<span style="color:var(--muted)">(وحدة غير محددة)</span>'), adN(r.v)]), "go('salesReport')")
  const t2 = adTable('المبيعات حسب التصنيف — هذا الشهر', ['التصنيف', 'عدد الأصناف', 'القيمة'], A.cats.map((c) => [escapeHtml(c.type), A.items.filter((i) => i.type === c.type).length, adN(c.v)]), "go('salesReport')")
  return t1 + t2
}
function adItemSalesCards(mk) {
  if (!showSell('supply')) return ''
  try { const A = adItemSalesAgg(mk); return adK('▤', 'أصناف مباعة هذا الشهر', A.items.length, A.docs + ' بوليصة توريد', 'b', "inventoryTab='itemCard';go('inventory')") + adK('⇧', 'قيمة مبيعات الشهر (أصناف)', adN(A.totV) + ' <em>' + adCur() + '</em>', 'قبل الضريبة — بوالص التوريد المرحّلة', 'g', "go('salesReport')") } catch (_) { return '' }
}

function adBuild(gid) {
  const _dashOk = (id) => { try { return dashAllowed(id) } catch (e) { return false } }
  const cur = adCur(), now = new Date(), mk = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0'), td = mk + '-' + String(now.getDate()).padStart(2, '0')
  const M6 = adMonths(6), idx = Object.fromEntries(M6.map((m, i) => [m.k, i])), E = adA('treasuryEntries'), val = (v) => adN(v) + ` <em>${cur}</em>`
  const isPay = (e) => e.direction === 'out' && e.entryKind !== 'gl' && e.status !== 'returned' && e.method !== 'adjustment'
  const party = (e) => e.customer || e.supplier || '—'
  if (gid === 'treasury') {
    const ci = M6.map(() => 0), co = M6.map(() => 0)
    let mi = 0, mo = 0, today = 0
    E.forEach((e) => {
      if (e.method !== 'cash') return
      const k = String(e.date || '').slice(0, 7), a = +e.amount || 0
      if (dxIsCollectionEntry(e)) { if (k in idx) ci[idx[k]] += a; if (k === mk) mi += a } else if (isPay(e)) { if (k in idx) co[idx[k]] += a; if (k === mk) mo += a }
      if (String(e.date || '').slice(0, 10) === td) today++
    })
    const last = E.filter((e) => e.entryKind !== 'gl' && e.method === 'cash').slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 8)
    return { k: adK('↓', 'تحصيلات نقدية الشهر', val(mi), 'نقدي — محصّل فعليًا', 'g', "txGo('receipts','cash')") + adK('↑', 'مدفوعات نقدية الشهر', val(mo), 'نقدي — للموردين وغيرهم', 'r', "txGo('payments','cash')") + adK('⇅', 'صافي حركة الشهر', val(mi - mo), mi - mo >= 0 ? 'فائض' : 'عجز', mi - mo >= 0 ? 'g' : 'r') + adK('▤', 'حركات نقدية اليوم', today, 'تحصيل ومدفوع', 'b'), c: adChart('التحصيلات والمدفوعات النقدية — آخر 6 شهور', M6, ci, co, 'تحصيلات', 'مدفوعات'), t: adTable('آخر الحركات', ['التاريخ', 'النوع', 'الجهة', 'القيمة'], last.map((e) => [String(e.date || '').slice(0, 10), e.direction === 'in' ? adBadge('تحصيل', 'g') : adBadge('دفعة', 'r'), party(e), adN(e.amount)]), "txGo('receipts','cash')") }
  }
  if (gid === 'banking') {
    const ch = chequeRegisterAll(), days = (e) => chequeDays(e)
    let sum = 0, late = 0, lateS = 0, w = 0, wS = 0, dep = 0
    const M = adMonths(6, true), mi = Object.fromEntries(M.map((m, i) => [m.k, i])), cs = M.map(() => 0)
    ch.forEach((e) => {
      const a = +e.amount || 0, d = days(e)
      sum += a
      if (e.status === 'deposited') dep++
      if (d !== null) { if (d < 0) { late++; lateS += a } else if (d <= 7) { w++; wS += a } }
      const k = String(e.dueDate || '').slice(0, 7)
      if (k in mi) cs[mi[k]] += a
    })
    const _chqOk = _dashOk('cheques')
    const lateCh = ch.filter((x) => { const d = days(x); return d !== null && d < 0 }).sort((x, y) => (+days(x) || 0) - (+days(y) || 0)).slice(0, 8)
    const _t2Bank = _chqOk ? adTable('أكبر الشيكات المتأخرة', ['الاستحقاق', 'العميل', 'القيمة', 'التأخير'], lateCh.map((x) => { const d = days(x); return [String(x.dueDate || '—'), x.customer || '—', adN(x.amount), -d + ' يوم'] }), "go('chequeRegister')") : ''
    return { t2: _t2Bank, k: (_chqOk ? adK('▭', 'شيكات تحت التحصيل', val(sum), ch.length + ' شيك', 'b', "go('chequeRegister')") + adK('⏱', 'مستحقة خلال 7 أيام', w, val(wS), 'g', "go('chequeRegister')") + adK('!', 'فات ميعادها', late, val(lateS), late ? 'r' : 'n', "go('chequeRegister')") : '') + adK('🏦', 'مودعة بالبنك', dep, 'في انتظار التحصيل', 'n'), c: adChart('استحقاق الشيكات — الشهور القادمة', M, cs), t: _chqOk ? adTable('أقرب الشيكات استحقاقًا', ['الاستحقاق', 'العميل', 'البنك', 'القيمة', 'الموقف'], ch.slice(0, 10).map((e) => { const d = days(e); return [String(e.dueDate || '—'), e.customer || '—', e.bank || e.bankName || '—', adN(e.amount), d === null ? '—' : d < 0 ? adBadge('متأخر ' + -d + ' يوم', 'r') : adBadge(d === 0 ? 'اليوم' : 'بعد ' + d + ' يوم', d <= 7 ? 'y' : 'g')] }), "go('chequeRegister')") : '' }
  }
  if (gid === 'sales' || gid === 'purchasing') {
    const buy = gid === 'purchasing', ok = (() => { try { return buy ? showBuy('supply') : showSell('supply') } catch (e) { return false } })(), mv = M6.map(() => 0)
    let mm = 0, docs = 0
    if (ok) adA('shipments').forEach((sh) => {
      const k = String(sh.date || '').slice(0, 7)
      ;(sh.items || []).forEach((it) => { const a = supplyAmounts(sh, it), v = buy ? +a.buyTotal || 0 : +a.subtotal || 0; if (k in idx) mv[idx[k]] += v; if (k === mk) mm += v })
      if (k === mk) docs++
    })
    if (!buy) {
      const rows = salesInstallmentBaseRows(), late = rows.filter((r) => r.status === 'متأخر' && r.remaining > 4e-3), by = {}
      late.forEach((r) => { const c = by[r.customer] || (by[r.customer] = { n: 0, s: 0 }); c.n++; c.s += r.remaining })
      const top = Object.entries(by).sort((a, b) => b[1].s - a[1].s).slice(0, 8), ls = late.reduce((t, r) => t + r.remaining, 0), open = adA('saleOrders').filter((x) => !x.closed).length
      const _ovOk = _dashOk('overdue')
      const cBy = {}
      adA('shipments').forEach((sh) => {
        if (String(sh.date || '').slice(0, 7) !== mk) return
        let v = 0
        ;(sh.items || []).forEach((it) => { v += +supplyAmounts(sh, it).subtotal || 0 })
        const c = sh.customer || '—', o = cBy[c] || (cBy[c] = { n: 0, v: 0 })
        o.n++; o.v += v
      })
      const topCust = Object.entries(cBy).sort((a, b) => b[1].v - a[1].v).slice(0, 8)
      const _t2Sales = ok ? adTable('أعلى العملاء مبيعًا — هذا الشهر', ['العميل', 'عدد البوالص', 'القيمة'], topCust.map(([c, o]) => [c, o.n, adN(o.v)]), "go('salesReport')") : ''
      const _kXSales = ok ? adK('÷', 'متوسط الفاتورة', val(docs ? mm / docs : 0), docs + ' بوليصة هذا الشهر', 'n') : ''
      return { t2: _t2Sales, kExtra: _kXSales, k: adK('◈', 'مبيعات الشهر (قبل الضريبة)', ok ? val(mm) : '—', docs + ' بوليصة هذا الشهر', 'g', "go('salesReport')") + (_ovOk ? adK('!', 'أقساط متأخرة', val(ls), late.length + ' قسط', 'r', "dxPulseGoto('salesInstallments',{status:'متأخر'})") : '') + adK('📝', 'أوامر بيع مفتوحة', open, 'من ' + adA('saleOrders').length + ' أمر', 'b', "go('saleOrder')") + adK('💲', 'عروض السعر', adA('quotes').length, 'إجمالي المسجل', 'n', "go('quoteList')"), c: ok ? adChart('المبيعات — آخر 6 شهور', M6, mv) : '', t: _ovOk ? adTable('أكبر العملاء متأخرات', ['العميل', 'عدد الأقساط', 'المتأخر'], top.map(([c, v]) => [c, v.n, adN(v.s)]), "go('overdueSummary')") : '' }
    }
    const sp = {}
    E.filter((e) => isPay(e) && String(e.date || '').slice(0, 7) === mk).forEach((e) => { const n = e.supplier || '—'; sp[n] = (sp[n] || 0) + (+e.amount || 0) })
    const pay = Object.values(sp).reduce((t, v) => t + v, 0)
    const supV = {}
    adA('shipments').forEach((sh) => {
      if (String(sh.date || '').slice(0, 7) !== mk) return
      let v = 0
      ;(sh.items || []).forEach((it) => { v += +supplyAmounts(sh, it).buyTotal || 0 })
      const s0 = sh.supplier || '—', o = supV[s0] || (supV[s0] = { n: 0, v: 0 })
      o.n++; o.v += v
    })
    const _t2Pur = ok ? adTable('أعلى الموردين توريدًا — هذا الشهر', ['المورد', 'عدد البوالص', 'قيمة التوريد'], Object.entries(supV).sort((a, b) => b[1].v - a[1].v).slice(0, 8).map(([s0, o]) => [s0, o.n, adN(o.v)]), "go('purchaseReport')") : ''
    const _kXPur = ok ? adK('÷', 'متوسط فاتورة التوريد', val(docs ? mm / docs : 0), docs + ' بوليصة هذا الشهر', 'n') : ''
    return { t2: _t2Pur, kExtra: _kXPur, k: adK('⇩', 'مشتريات الشهر (قبل الضريبة)', ok ? val(mm) : '—', docs + ' بوليصة هذا الشهر', 'r', "go('supply')") + adK('↑', 'مدفوعات الشهر', val(pay), 'للموردين', 'g', "go('payments')") + adK('♧', 'الموردون', adA('suppliers').length, 'مورد مسجل', 'b', "go('supplierStatement')") + adK('🏭', 'المصانع', adA('factories').length, 'مصنع مسجل', 'n'), c: ok ? adChart('المشتريات — آخر 6 شهور', M6, mv) : '', t: adTable('أعلى الموردين دفعًا هذا الشهر', ['المورد', 'المدفوع'], Object.entries(sp).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([n, v]) => [n, adN(v)]), "go('payments')") }
  }
  if (gid === 'inventory') {
    // حركات المخزن بتتحمّل من شاشة المخزون نفسها (زي القديم في أول الجلسة) — فبيظهر كارت «لم تُحمَّل بعد» + مبيعات الأصناف
    return { k: adK('🏬', 'المخزون', '—', 'بيانات المخزون لم تُحمَّل بعد — افتح أرصدة المخزون من القائمة', 'n'), t: adItemSalesDash(mk), kExtra: adItemSalesCards(mk) }
  }
  if (gid === 'custody') {
    if (!custodyCache.loaded) return { k: adK('💼', 'العهد', '…', 'جاري تحميل بيانات العهد', 'n') }
    const by = {}
    let i = 0, o = 0
    custodyCache.entries.forEach((r) => { const v = Number(r.amount) || 0, sg = r.entry_type === 'in' ? 1 : -1; sg > 0 ? i += v : o += v; by[r.account_id] = (by[r.account_id] || 0) + sg * v })
    const nm = (id) => { const a = custodyCache.accounts.find((x) => String(x.id) === String(id)); return a ? a.name || a.code : '—' }
    return { k: adK('💼', 'حسابات العهد', custodyCache.accounts.length, 'حساب', 'b', "go('custodyLedger')") + adK('↓', 'إجمالي الوارد', val(i), '', 'g') + adK('↑', 'إجمالي المنصرف', val(o), '', 'r') + adK('⚖', 'صافي الرصيد', val(i - o), '', 'n', "go('custodyReport')"), t: adTable('أرصدة العهد', ['الحساب', 'الرصيد'], Object.entries(by).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 10).map(([id, v]) => [nm(id), adN(v)]), "go('custodyReport')"), ksCls: 'ad-ks-cust' }
  }
  if (gid === 'master') return { k: adK('♙', 'العملاء', adA('customers').length, 'عميل', 'b', "currentTab='customers';go('master')") + adK('♧', 'الموردون', adA('suppliers').length, 'مورد', 'g', "currentTab='suppliers';go('master')") + adK('🗄', 'الخزائن', adA('safes').length, 'خزينة', 'n', "currentTab='safes';go('master')") + adK('🔐', 'المستخدمون', adA('users').length, 'حساب', 'n', "go('users')") }
  return null
}

const PORTED = ['sales', 'purchasing', 'banking', 'treasury', 'inventory', 'custody', 'master']

/** مؤشرات لوحة النظام (adBuild) — kExtra مدموج في k؛ الأنظمة اللي ما اتنقلتش بترجع {} */
export function moduleKpis(gid: string, D: DashData): ModK {
  if (!D || PORTED.indexOf(gid) < 0) return {}
  setEngine(D)
  let d
  try { d = adBuild(gid) } catch (e) { console.warn(e); d = { k: adK('!', 'تعذر تحميل اللوحة', '—', '', 'n') } }
  if (!d) return {}
  const out: ModK = {}
  let k = (d.k || '') + (d.kExtra || '')
  // كروت العهد الصغيرة (ad-ks-cust) أقصر من 60px فالقديم كان بيلبّسها igx-b (أول واحد ذهبي والباقي محايد) — لوحة النظام هنا مفيهاش igSkin
  if (d.ksCls === 'ad-ks-cust') { let i = 0; k = k.replace(/class="(ad-k ad-[a-z])"/g, (_m, c) => `class="${c} igx-b ${i++ ? 'igx-bn' : 'igx-bg'}"`) }
  if (k) out.k = decorate(k)
  if (d.ksCls) out.ksCls = d.ksCls
  if (d.c) out.c = decorate(d.c)
  if (d.t) out.t = decorate(d.t)
  if (d.t2) out.t2 = decorate(d.t2)
  if (gid === 'treasury' || gid === 'banking') {
    try { const p = adTrPanel(gid); out.top = decorate(p.top); out.rest = decorate(p.rest) } catch (e) { console.warn(e) }
  }
  return out
}
