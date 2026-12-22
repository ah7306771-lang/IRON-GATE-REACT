import { S, SaleOrder } from '../../../lib/legacy/store'
import { escapeHtml, soPriceNum, r2, invArabicWords, dmy } from '../../../lib/format'
import { soDiscCalc, soLineCalc, soChargesCalc, settingsVatPct, soPricingOn } from '../../../lib/legacy/calc'
import { uomLineShown, uomLineName, soPrintQty, soPrintUnit, iuBaseUnitName, iuDefaultUnitName } from '../../../lib/legacy/uom'
import { soPricingAllowed, srFind } from '../../../lib/legacy/perm'
import { soApprCfg, soApprStatus, soValidate } from '../../../lib/legacy/rules'
import saleCss from './print/sale.css?raw'
import poCss from './print/po.css?raw'
// الطباعة — نفس HTML البرنامج القديم (soSaleHtml_ + تعديل so19 + قالب أمر الشراء) ونفس التنسيقات حرفيًا

export const QT_DEFAULT_TERMS = "1- الأسعار: الأسعار المذكورة شاملة ضريبة القيمة المضافة.\n2- شروط الدفع: تُصدر الشيكات وتُستلم باسم الجهة المتعاقدة وفق بياناتها المعتمدة.\n3- تعديل الأسعار: يتفق الطرفان على تعديل سعر توريد الكميات التي لم يُسدَّد كامل قيمتها ولم تُستلم، وذلك في حالة ارتفاع أو انخفاض أسعار البيع المعلنة من قبل الشركة خلال الفترة ذات الصلة. وفي حالة عدم الاتفاق على سعر التوريد الجديد، يحق لأي من الطرفين فسخ أمر التوريد فيما يخص الكميات غير المسلَّمة. وتنتهي صلاحية التسليمات لأمر التوريد المرسل إلينا بعد 24 ساعة من تاريخ أمر التوريد.\n4- التسليم: أرض الموقع.\n5- أمر التوريد: يُرسل أمر التوريد على البريد الإلكتروني الخاص بالشركة، ويُسلَّم مع الأمر شيك لصالح الجهة المتعاقدة وفق بياناتها المعتمدة.\n6- صلاحية العرض: عرض السعر ساري لمدة (مدة الصلاحية) ساعة.\n7- الكميات والاستلام: جميع الكميات المدرجة في بوليصة الشحن والصادر بها فاتورة رسمية هي الكميات التي يتم توريدها على الطبيعة. وفي حالة وجود اختلاف في الوزن يتم الاحتكام إلى ميزان آخر. وتوقيع المهندس المالك أو من ينوب عنه على البوليصة يُعد استلامًا رسميًا، وفي حالة وجود عجز يُبلَّغ به المورد ويوقِّع عليه."

const coField = (f: 'address' | 'phone') => String((S.company && (S.company as any)[f]) || '').trim()
const logo = () => (S.company && S.company.logo) || ''
const stamp = () => (S.company && S.company.stamp) || ''
const brand = () => (S.company && S.company.name) || ''
const groupName = (gid: string) => { const g = S.itemGroups.find(x => x.id === gid); return g ? g.name || '' : '' }

export function soTermsValue(d: SaleOrder) {
  if (!d) return ''
  if (d.quoteId) { if (d.termsText != null && String(d.termsText).trim()) return String(d.termsText); return String(QT_DEFAULT_TERMS) }
  return String(d.termsText || '')
}
export function soTermsHtml(d: SaleOrder) {
  const raw0 = soTermsValue(d); if (!raw0.trim()) return ''
  const vh = String(d.termsValidHours || 24), raw = raw0.replace(/\(\s*مدة الصلاحية\s*\)/g, vh)
  const parts = raw.split(/\n+/).filter(x => x.trim())
  return '<div class="so-terms"><h3>📋 الشروط والأحكام</h3>' + parts.map(line => {
    const m = line.match(/^\s*(\d+[-.)])\s*(.*)$/); if (!m) return '<p>' + escapeHtml(line) + '</p>'
    const t = m[2].match(/^([^:：.،]{2,28})[:：]\s*(.*)$/)
    return '<p><b><bdi dir="ltr">' + escapeHtml(m[1]) + '</bdi></b> ' + (t ? '<b class="tl">' + escapeHtml(t[1]) + ':</b> ' + escapeHtml(t[2]) : escapeHtml(m[2])) + '</p>'
  }).join('') + '</div>'
}
export function soRepInfo(d: SaleOrder) {
  const code = (d && (d.deliveryRepCode || d.repCode)) || ''
  let r = code ? srFind(code) : null
  if (!r) { const nm = String((d && (d.rep || d.repName)) || '').trim(); if (nm) r = S.reps.find(x => String(x.name || '').trim() === nm) || null }
  return { name: (d && (d.rep || d.repName)) || (r && r.name) || '', phone: (r && r.phone) || coField('phone') || '' }
}
/** soApprStampHtml — الحالة من النسخة المحفوظة */
function stampOk(saved: SaleOrder | null) { return !soApprCfg().enabled ? true : !!saved && soApprStatus(saved) === 'approved' }
export function soApprStampHtml(saved: SaleOrder | null) {
  if (!soApprCfg().enabled) return ''
  const ok = stampOk(saved), c = ok ? '#166534' : '#b91c1c'
  return `<div class="so-appr-stamp" style="text-align:center;margin:0 0 10px;direction:rtl"><span style="display:inline-block;padding:3px 22px;border:2px solid ${c};color:${c};border-radius:6px;font-weight:800;font-size:15px;-webkit-print-color-adjust:exact;print-color-adjust:exact">${ok ? 'معتمد' : 'غير معتمد'}</span></div>`
}
export function igSoApprNameForPrint(o: SaleOrder | null) {
  try { const lg = (o && o.appr && o.appr.log) || []; if (o && o.appr && o.appr.status === 'approved') { for (let i = lg.length - 1; i >= 0; i--) if (lg[i] && lg[i].act === 'approve' && lg[i].name) return String(lg[i].name); for (let i = lg.length - 1; i >= 0; i--) if (lg[i] && lg[i].name) return String(lg[i].name) } } catch { }
  return ''
}

/** soSaleHtml_ — ctx=true يعني طباعة أمر محفوظ من القائمة */
export function soSaleHtml(d: SaleOrder, saved: SaleOrder | null, ctx: boolean): string {
  const nf = (v: any, n = 2) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: n, maximumFractionDigits: n })
  const DC = soDiscCalc(d)
  const rows = d.items.map((it, ix) => ({ it, ix })).filter(({ it }) => it.diameter || it.qty || it.spec || it.type).map(({ it, ix }) => {
    const q = soPriceNum(uomLineShown(it.diameter, it)), p = soPriceNum(it.unitPrice), has = p > 0, c = soLineCalc(d, it, (DC.lines[ix] || ({} as any)).disc)
    return { it, q, p, has, c, unit: uomLineName(it.diameter, it) || '' }
  })
  const T = rows.reduce((t, r) => (r.has ? { sub: t.sub + r.c.subtotal, tax: t.tax + r.c.tax, dis: t.dis + r.c.discount, tot: t.tot + r.c.total, td: t.td + r.c.tradeDiscount, gb: t.gb + r.c.grossBefore } : t), { sub: 0, tax: 0, dis: 0, tot: 0, td: 0, gb: 0 })
  const NP = !!ctx && (!soPricingAllowed() || !rows.some(r => r.has))
  const showDis = !NP && T.dis > 0, showTd = !NP && T.td > 0, vatPct = settingsVatPct()
  const tdPct = T.gb > 0 ? Math.round(T.td / T.gb * 1e3) / 10 : 0
  const cell = (r: any, v: string) => (r.has ? v : '—')
  const qtyTotals = new Map<string, number>(); rows.forEach(r => qtyTotals.set(r.unit, (qtyTotals.get(r.unit) || 0) + r.q))
  const qtyTxt = [...qtyTotals.entries()].filter(([, v]) => v > 0).map(([u, v]) => nf(v, 3).replace(/\.?0+$/, '') + ' ' + u).join('، ') || '0'
  let body = NP
    ? rows.map((r, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(r.it.diameter || '-')}</td><td>${escapeHtml(r.unit || '—')}</td><td>${escapeHtml(r.it.type || '-')}</td><td>${nf(r.q, 3).replace(/\.?0+$/, '')}</td></tr>`).join('')
    : rows.map((r, i) => `<tr>\n    <td>${i + 1}</td><td>${escapeHtml(r.it.diameter || '-')}</td><td>${escapeHtml(r.unit || '—')}</td><td>${escapeHtml(r.it.type || '-')}</td>\n    <td>${nf(r.q, 3).replace(/\.?0+$/, '')}</td>\n    <td>${cell(r, nf(r.p))}</td>${showTd ? `<td>${cell(r, nf(r.c.tradeDiscount))}</td>` : ''}<td>${cell(r, nf(r.c.subtotal))}</td><td>${cell(r, nf(r.c.tax))}</td>\n    ${showDis ? `<td>${cell(r, nf(r.c.discount))}</td>` : ''}<td><strong>${cell(r, nf(r.c.total))}</strong></td></tr>`).join('')
  const dateTxt = (d.date || '').split('-').reverse().join('/')
  const disPct = T.sub > 0 ? Math.round(T.dis / T.sub * 1e3) / 10 : 0
  const CHL = (d.charges || []).filter(c => soPriceNum(c.amount) > 0), CHN = soChargesCalc(d)
  if (!NP && CHL.length && CHN.total > 0) {
    CHL.forEach((c, k) => { const a = r2(soPriceNum(c.amount)), t = c.vat === false ? 0 : r2(a * vatPct / 100); body += `<tr><td>${rows.length + k + 1}</td><td colspan="4">${escapeHtml(c.name || 'خدمة')}</td><td>—</td>${showTd ? '<td>—</td>' : ''}<td>${nf(a)}</td><td>${nf(t)}</td>${showDis ? '<td>—</td>' : ''}<td><strong>${nf(a + t)}</strong></td></tr>` })
    T.sub += CHN.sub; T.tax += CHN.tax
  }
  const net = T.sub + T.tax - T.dis
  const _ri = soRepInfo(d)
  const html = soApprStampHtml(saved) + `<div class="sop">
    <div class="sop-head">${logo() ? `<img class="logo" src="${logo()}" alt="">` : ''}<div class="sop-co">${brand() || 'اسم الشركة'}</div></div>
    <div class="sop-bar"></div>
    <div class="sop-title">أمر بيع</div>
    <div class="sop-ref"><div class="sop-ref-cell"><b>رقم الأمر</b><bdi dir="ltr">${escapeHtml(String(d.orderNo || '-'))}</bdi></div><div class="sop-ref-cell"><b>التاريخ</b><bdi dir="ltr">${escapeHtml(dateTxt || '-')}</bdi></div></div>
    <div class="sop-info">
      <div><b>العميل</b><span>${escapeHtml(d.customer || '-')}</span></div>
      <div><b>عنوان التوصيل</b><span>${escapeHtml(d.address || '—')}</span></div>
      <div><b>مسؤول التواصل</b><span>${escapeHtml([d.contactName, d.contactPhone].filter(Boolean).join(' — ') || '—')}</span></div>
      <div><b>المندوب</b><span>${_ri.name ? escapeHtml(_ri.name) + ' — <bdi dir="ltr">' + escapeHtml(_ri.phone || '—') + '</bdi>' : '—'}</span></div>
      <div><b>إجمالي الكمية</b><span>${escapeHtml(qtyTxt)}</span></div>
    </div>
    <table class="inv-tbl" style="font-size:11.5px">
      <thead><tr><th>م</th><th>الصنف</th><th>الوحدة</th><th>النوع</th><th>الكمية</th>${NP ? '' : '<th>سعر الوحدة (شامل الضريبة)</th>'}${showTd ? '<th>الخصم التجاري</th>' : ''}${NP ? '' : `<th>قبل الضريبة</th><th>الضريبة</th>${showDis ? '<th>الخصم</th>' : ''}<th>الإجمالي</th>`}</tr></thead>
      <tbody>${body}</tbody>
    </table>
    ${NP ? '' : `<div class="inv-totals">
      ${showTd ? `<div class="row sub"><div class="lbl">إجمالي القيمة قبل الخصم (شامل الضريبة)</div><div class="pct"></div><div class="amt">${nf(T.gb)}</div></div><div class="row dis"><div class="lbl">خصم تجاري</div><div class="pct">${tdPct}%</div><div class="amt">(${nf(T.td)})</div></div>` : ''}
      <div class="row sub"><div class="lbl">الإجمالي قبل الضريبة</div><div class="pct"></div><div class="amt">${nf(T.sub)}</div></div>
      <div class="row vat"><div class="lbl">ضريبة القيمة المضافة</div><div class="pct">${vatPct}%</div><div class="amt">${nf(T.tax)}</div></div>
      ${showDis ? `<div class="row dis"><div class="lbl">خصم وإضافة ${disPct || 1}%</div><div class="pct">${disPct || 1}%</div><div class="amt">(${nf(T.dis)})</div></div>` : ''}
      <div class="row net"><div class="lbl">الصافي المستحق</div><div class="pct"></div><div class="amt">${nf(net)}</div></div>
    </div>
    <div class="inv-words">${escapeHtml(invArabicWords(net))}</div>`}
    ${(d.notes || '').trim() ? `<div style="margin-top:12px;font-size:12px;color:#111"><b>ملاحظات:</b> ${escapeHtml(d.notes)}</div>` : ''}
    ${soTermsHtml(d)}
    <div class="inv-stamp"><div class="lbl">الختم</div><img src="${stamp()}" alt=""></div>
    <div class="sop-foot"><div dir="ltr">${escapeHtml(coField('address') || '—')}</div><div dir="ltr">Tel: ${escapeHtml(coField('phone') || '—')}</div></div>
  </div>`
  return fixHtml(html, d)
}
/** so19: عمود التصنيف والمواصفة */
function fixHtml(html: string, d: SaleOrder) {
  try {
    const items = (d.items || []).filter(it => it.diameter || it.qty || it.spec || it.type)
    const t = document.createElement('template'); t.innerHTML = html
    const tb = t.content.querySelector('.sop table.inv-tbl'); if (!tb || tb.getAttribute('data-so19')) return html
    const hr = tb.querySelector('thead tr'); if (!hr || hr.children.length < 5) return html
    tb.setAttribute('data-so19', '1'); const NP = hr.children.length === 5
    const mk = (tag: string, txt: string) => { const e = document.createElement(tag); e.textContent = txt; return e }
    const reorder = (row: Element, g: Element, sp: Element) => { const c = [].slice.call(row.children) as Element[], rest = c.slice(5); const ord = NP ? [c[0], g, c[1], c[2], c[4], sp, c[3]] : [c[0], g, c[1], c[2], sp, c[3], c[4]]; while (row.firstChild) row.removeChild(row.firstChild); ord.concat(rest).forEach(x => row.appendChild(x)) }
    reorder(hr, mk('th', 'التصنيف'), mk('th', 'المواصفة'))
    ;([].slice.call(tb.querySelectorAll('tbody>tr')) as Element[]).forEach((r, i) => {
      const c = r.children
      if (i < items.length && c.length >= 5 && !c[1].hasAttribute('colspan')) { const it = items[i]; reorder(r, mk('td', (it.group ? groupName(it.group) : '') || '—'), mk('td', String(it.spec || '').trim() || '—')) }
      else if (c[1] && c[1].getAttribute('colspan') === '4') c[1].setAttribute('colspan', '6')
    })
    return t.innerHTML
  } catch { return html }
}

/** قالب أمر الشراء (soPaper) بعد soRenderPreview */
export function soPoHtml(d: SaleOrder, saved: SaleOrder | null): string {
  const e = escapeHtml, dash = (v: any) => (v ? e(v) : '—'), date = (d.date || '').split('-').reverse().join('/')
  const has = (v: any) => !!String(v || '').trim()
  const row = (lbl: string, inner: string, v: any) => `<div class="po-row"${has(v) ? '' : ' style="display: none;"'}><b>${lbl}</b>${inner}</div>`
  const g1Vis = has(d.supplier) || has(d.contactName) || has(d.contactPhone), g2Vis = has(d.address)
  const vis = (g1Vis ? 1 : 0) + (g2Vis ? 1 : 0)
  const valid = d.items.filter(it => it.diameter || it.qty || it.spec || it.type)
  const body = valid.length === 0 ? `<tr><td colspan="7" style="color:#999">أضف صنفًا واحدًا على الأقل</td></tr>` : valid.map((it, i) => {
    const noteRow = (it.notes || '').trim() ? `<tr class="so-item-note-row"><td colspan="7" style="text-align:center;font-size:.88em;color:#111;background:#fff8e5;padding:6px 8px"><b style="color:var(--gold-text)">ملاحظة ${i + 1}:</b> ${e(it.notes)}</td></tr>` : ''
    return `
        <tr>
          <td>${i + 1}</td>
          <td>${it.group ? e(groupName(it.group)) : '—'}</td>
          <td>${e(it.diameter) || '—'}</td>
          <td>${e(soPrintUnit(it)) || '—'}</td>
          <td>${e(soPrintQty(it)) || '—'}</td>
          <td>${e(it.spec) || '—'}</td>
          <td>${e(it.type) || '—'}</td>
        </tr>${noteRow}`
  }).join('')
  let totTxt = ''
  { const used = d.items.filter(it => it.diameter || it.qty), names = [...new Set(used.map(it => soPrintUnit(it)))], same = names.length === 1
    let total = 0; used.forEach(it => { const n = parseFloat(String(same ? soPrintQty(it) : it.qty).replace(',', '.')); if (!isNaN(n)) total += n })
    let uTxt = same ? names[0] : ''
    if (!same) { const us = [...new Set(used.map(it => iuBaseUnitName(it.diameter) || iuDefaultUnitName(it.diameter) || 'طن'))]; uTxt = us.length === 1 ? us[0] : 'حسب الوحدة' }
    totTxt = Math.round(total * 1e3) / 1e3 + (uTxt ? ' ' + uTxt : '') }
  let stampSpan = ''
  if (soApprCfg().enabled) { const ok = stampOk(saved), c = ok ? 'rgb(22, 101, 52)' : 'rgb(185, 28, 28)'; stampSpan = `<span style="display: inline-block; border: 2px solid ${c}; color: ${c}; border-radius: 6px; font-weight: 800; -webkit-print-color-adjust: exact; print-color-adjust: exact; margin-inline-start: 14px; padding: 1px 14px; font-size: 0.5em; vertical-align: middle; line-height: 1.6;" class="so-appr-stamp">${ok ? 'معتمد' : 'غير معتمد'}</span>` }
  const rep = soRepInfo(d)
  return `<div id="soPaper">
      <div class="doc-header-lg">
        <img id="pvSoLogo" class="company-logo-lg" alt="شعار الشركة الحالية"${logo() ? ` src="${logo()}"` : ' style="display:none"'}>
        <div class="company-name-lg">${e(brand() || 'اسم الشركة')}</div>
      </div>
      <div class="headbar"></div>

      <div class="po-title">أمر شراء${stampSpan}</div>
      <div class="po-ref">
        <div class="po-ref-cell"><b>رقم الأمر</b><bdi dir="ltr" id="pvSoNum">${dash(d.orderNo)}</bdi></div>
        <div class="po-ref-cell"><b>التاريخ</b><bdi dir="ltr" id="pvSoDate">${dash(date)}</bdi></div>
      </div>

      <div class="po-info${vis === 1 ? ' one' : ''}"${vis ? '' : ' style="display: none;"'}>
        <div class="po-info-group"${g1Vis ? '' : ' style="display: none;"'}>
          <div class="po-info-title">بيانات المورد</div>
          ${row('اسم المورد', `<span id="pvSoSupplier">${dash(d.supplier)}</span>`, d.supplier)}
          ${row('مسؤول التواصل', `<span id="pvSoContactName">${dash(d.contactName)}</span>`, d.contactName)}
          ${row('رقم التواصل', `<bdi dir="ltr"><span id="pvSoContactPhone">${dash(d.contactPhone)}</span></bdi>`, d.contactPhone)}
        </div>
        <div class="po-info-group"${g2Vis ? '' : ' style="display: none;"'}>
          <div class="po-info-title">بيانات التسليم</div>
          ${row('عنوان التوصيل', `<span id="pvSoAddress">${dash(d.address)}</span>`, d.address)}
        </div>
      </div>

      <div class="order-greet">
        <div class="og-row">
          <div class="og-line1">السادة / <span id="pvSoSupplierGreet">${dash(d.supplier)}</span></div>
          <div class="og-line1" id="pvSoAttnWrap"${has(d.attention) ? '' : ' style="display: none;"'}>عناية / <span id="pvSoAttnGreet">${e(d.attention || '')}</span></div>
        </div>
        <div class="og-line2">تحية طيبة، وبعد،</div>
        <div class="og-line3">برجاء التكرم بتوريد الأصناف الموضحة أدناه طبقًا للمواصفات والكميات والأسعار المتفق عليها:</div>
      </div>

      <table class="dtable">
        <colgroup>
          <col class="c-onum"><col class="c-ogrp"><col class="c-odia"><col class="c-ounit"><col class="c-oqty"><col class="c-ospec"><col class="c-otype">
        </colgroup>
        <thead>
          <tr>
            <th>م</th>
            <th>التصنيف</th>
            <th>الصنف</th>
            <th>الوحدة</th>
            <th>الكمية</th>
            <th>المواصفة</th>
            <th>النوع</th>
          </tr>
        </thead>
        <tbody id="pvSoTableBody">${body}</tbody>
        <tfoot>
          <tr>
            <td colspan="4" style="text-align: center;">إجمالي الكمية</td>
            <td id="pvSoTotalQty">${e(totTxt)}</td>
            <td colspan="2"></td>
          </tr>
        </tfoot>
      </table>

      <div class="order-notes" id="pvSoNotesWrap"${has(d.notes) ? '' : ' style="display: none;"'}>
        <b>ملاحظات:</b> <span id="pvSoNotes">${e(d.notes || '')}</span>
      </div>

      <div class="closing">وتفضلوا بقبول وافر الاحترام،،،</div>

      <div class="sign-row">
        <div class="sign-block pos-right">
          <div class="lbl">المندوب</div>
          <div class="val" id="pvSoRep">${dash(d.rep)}</div>
          <div class="order-phone-line">تليفون: <span id="pvSoRepPhone">${e(rep.phone)}</span></div>
        </div>
        <div class="sign-block sign-appr">
          <div class="lbl">اعتماد الإدارة</div>
          <div class="val" id="pvSoApprName">${e(igSoApprNameForPrint(saved))}</div>
          <div class="sign-cap">الاسم / التوقيع</div>
        </div>
        <div class="sign-block pos-left">
          <div class="lbl">الختم</div>
          <img class="stamp" id="pvSoStamp" alt=""${stamp() ? ` src="${stamp()}"` : ''}>
        </div>
      </div>

      <div class="ord-footer">
        <div dir="ltr" id="pvSoCompanyAddress">${dash(coField('address'))}</div>
        <div dir="ltr">Tel: <span id="pvSoCompanyPhone">${dash(coField('phone'))}</span></div>
        <div class="po-docref">أمر شراء رقم <bdi dir="ltr" id="pvSoFootNum">${dash(d.orderNo)}</bdi> — <bdi dir="ltr" id="pvSoFootDate">${dash(date)}</bdi></div>
      </div>
    </div>`
}
/** مستند كامل للـ iframe */
export function printDoc(kind: 'sale' | 'po', inner: string, title: string) {
  const css = kind === 'sale' ? saleCss : poCss
  const wrap = kind === 'sale' ? `<div id="invPaper">${inner}</div>` : inner
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><link rel="stylesheet" href="${new URL('fonts/fonts.css', document.baseURI).href}"><style>${css}</style></head><body>${wrap}</body></html>`
}

// ———— شروط الطباعة (نفس رسائل البرنامج القديم) ————
function sig(o: any) { o = o || {}; return JSON.stringify([String(o.orderNo || '').trim(), o.customer || '', o.supplier || '', o.warehouseId || '', (o.items || []).filter((it: any) => it && (it.diameter || it.qty || it.spec || it.type)).map((it: any) => [it.group || '', it.diameter || '', String(it.qty || ''), it.type || '', it.spec || ''])]) }
/** soSaleValidate_ بعد so19 */
export function soSaleValidate(cur: SaleOrder, ctx: boolean): string {
  const rec = S.orders.find(x => String(x.id) === String(cur && cur.id)) || null
  let err = soValidate(JSON.parse(JSON.stringify(cur)), rec ? rec.id : null)
  if (err && rec && sig(cur) === sig(rec)) err = ''
  if (err) return err
  if (ctx) return ''
  if (!soPricingAllowed()) return 'ليس لديك صلاحية عرض الأسعار'
  if (!soPricingOn(cur)) return 'فعّل «التسعير (اختياري)» وأدخل سعر الوحدة أولًا'
  if (!cur.items.some(it => (it.diameter || it.qty) && soPriceNum(it.unitPrice) > 0)) return 'أدخل سعر الوحدة لصنف واحد على الأقل'
  return ''
}
export { dmy }
import { packSO } from '../../../lib/legacy/data'
function comparable(rec: any) {
  const c = JSON.parse(JSON.stringify(rec || {}))
  ;['appr', 'acct', 'tracking', 'createdBy', 'savedAt', 'updatedBy', '_apprNotify', '_termsEdited', 'terms'].forEach(k => delete c[k])
  const p = packSO(c); delete p.row.updated_at; return JSON.stringify(p)
}
/** igSoPrintStateError — أمر الشراء لازم يكون محفوظ ومن غير تعديلات */
export function igSoPrintStateError(draft: SaleOrder, loadedId: string | null): string {
  if (!draft || !loadedId) return 'احفظ الأمر أولًا من زر «حفظ الأمر» قبل عرض أو طباعة أو مشاركة أمر الشراء.'
  if (draft._termsEdited) return 'فيه تعديلات في شروط السداد لم تُحفظ. احفظ الأمر قبل إخراج أمر الشراء.'
  const rec = S.orders.find(x => String(x.id) === String(loadedId))
  if (!rec) return 'الأمر غير موجود في قائمة الأوامر المحفوظة. احفظه وتأكد من نجاح الحفظ أولًا.'
  if (comparable(draft) !== comparable(rec)) return 'فيه تعديلات لم تُحفظ. احفظ التعديلات وتأكد من نجاح الحفظ قبل إخراج أمر الشراء.'
  return ''
}
