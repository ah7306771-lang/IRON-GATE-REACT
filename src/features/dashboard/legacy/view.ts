// @ts-nocheck
// اللوحة الرئيسية — viewDashboard من البرنامج القديم بنفس القالب حرفيًا + الإضافات اللي كانت ملفوفة عليها
// (ig-dash-tranche1 / ig-dash-gl-kpis / ig-v7-dash-week / ig-v7-dash-suppay). الأوامر (onclick) بتتحوّل بعدين لـ data-go.
import { igIco } from './icons'
import {
  state, custodyCache, trBal, escapeHtml, escapeAttr, soKey, curU, custOk, supOk, entryScopeOk, scopeDocOk, chequeRegisterAll, chequeDays, chequeStatusLabel,
  dashAllowed, canView, can, dxScope, supplyAmounts, igBuyItemNet, igBuyWithholding, dxIsCollectionEntry, salesInstallmentBaseRows, dxPartyNets,
  custodyAccountBalance, policyMissing, b2BankAlerts, soApprCfg, soApprIsApprover, docCustOk, acctCan, acctSkip, soApprAllows, acctStatus,
  igTrackEligibleOrders, igTrackFlags, txOrderKey, itemDocOk, iuOf, iuDefaultEntry, iuUnitName, iuConvertQty, igMap, pdCompute,
} from './engine'

export const DASH_PERIODS = [{ k: 'month', l: 'الشهر الحالي', s: 'الشهر', n: 1, end: 0, cmp: 'الشهر السابق' }, { k: 'prev', l: 'الشهر السابق', s: 'الشهر السابق', n: 1, end: 1, cmp: 'الشهر الأسبق' }, { k: '3m', l: 'آخر 3 شهور', s: '3 شهور', n: 3, end: 0, cmp: 'الفترة السابقة' }, { k: '6m', l: 'آخر 6 شهور', s: '6 شهور', n: 6, end: 0, cmp: 'الفترة السابقة' }, { k: '12m', l: 'آخر 12 شهر', s: '12 شهر', n: 12, end: 0, cmp: 'الفترة السابقة' }]

export interface DashUI { period: string; hidden: Set<string>; cust: boolean; innerWidth: number; contentWidth: number; gl: any | null; glErr?: boolean }

// ———— تسجيل الكروت (إخفاء/تخصيص) ————
let REG: any[] = [], HID: Set<string> = new Set(), CUST = false
function dxReg(k, l, g, show?) { if (show === false) return false; REG.push([k, l, g]); return !HID.has(k) }
function dxPlain(s) { return String(s == null ? '' : s).replace(/<[^>]*>/g, '').trim() }
function dxKpiKey(ic, go_) { const m = String(go_).match(/'([^']+)'/); return ic + '|' + (m ? m[1] : String(go_)) }
function dxX(k) { return `<span class="dx-x" role="button" title="إخفاء هذا الكارت" data-k="${escapeAttr(k)}" onclick="event.stopPropagation();event.preventDefault();dxHide(this.dataset.k)">✕</span>` }
function dxCustPanelBase() {
  if (!CUST) return ''
  const H = HID, R = REG
  const grp = (g, title) => { const a = R.filter((x) => x[2] === g); if (!a.length) return ''; return `<div class="dx-cp-g"><b>${title}</b><div class="dx-cp-l">${a.map((x) => `<label class="dx-cp-i"><input type="checkbox" ${H.has(x[0]) ? '' : 'checked'} data-k="${escapeAttr(x[0])}" onchange="dxToggleCard(this.dataset.k,this.checked)"><span>${escapeHtml(x[1])}</span></label>`).join('')}</div></div>` }
  return `<div class="dx-cp" role="region" aria-label="تخصيص الكروت"><div class="dx-cp-h"><h3>🎛 اختار الكروت اللي عايز تشوفها</h3><span class="dx-cp-n">${H.size ? H.size + ' مخفي' : 'الكل ظاهر'}</span><div class="spacer"></div><button type="button" class="dx-cp-b" onclick="dxShowAll()">إظهار الكل</button><button type="button" class="dx-cp-b pri" onclick="dxToggleCust()">تم</button></div>${grp('kpi', 'المؤشرات')}${grp('card', 'الأقسام والجداول')}<div class="dx-cp-t">تقدر برضه تخفي أي كارت بالضغط على ✕ اللي ظاهرة في ركنه. الاختيار بيتحفظ على الجهاز ده لحسابك.</div></div>`
}
/** dxCustPanel بعد غلاف «مواعيد سداد الموردين» ثم غلاف «الأسبوع الجاي» (نفس ترتيب التسجيل في القديم) */
function dxCustPanel() {
  try { if (!REG.some((x) => x[0] === 'igSupPay') && spPerms().any) REG.push(['igSupPay', 'مواعيد سداد الموردين', 'card']) } catch (e) { }
  try { if (!REG.some((x) => x[0] === 'igWeekMoney') && weekPerms().any) REG.push(['igWeekMoney', 'فلوس الأسبوع الجاي', 'card']); if (!REG.some((x) => x[0] === 'igTons')) REG.push(['igTons', 'الكميات بالطن', 'card']) } catch (e) { }
  return dxCustPanelBase()
}

// ———— الدوال المشتركة ————
function safe(f, d?) { try { return f() } catch (e) { return d } }
function dxTrCell(kind) {
  const c = trBal && trBal.dash && trBal.dash[kind], lbl = kind === 'bank' ? 'بنك' : 'خزينة'
  if (!c) return { val: '<span class="ig-skb" style="display:inline-block;width:80px;height:20px;vertical-align:middle"></span>', sub: 'جاري حساب الرصيد…' }
  if (c.err) return { val: '—', sub: 'تعذّر حساب الرصيد' }
  const neg = c.total < -4e-3
  return { val: (neg ? '<span style="color:#b91c1c">‎' : '<span>') + Number(c.total || 0).toLocaleString('en-US', { maximumFractionDigits: 0 }) + '</span>', sub: c.count + ' ' + lbl + (c.unlinked ? ' · ' + c.unlinked + ' غير مربوط بالأستاذ العام' : ' · الأستاذ العام + غير المرحّل') }
}

function viewDashboardCore(ui: DashUI) {
  const dashPeriod = ui.period
  const _sc = dxScope(), _mine = _sc.mode === 'mine', _ops = _sc.mode === 'ops'
  const _myOrders = _mine ? (Array.isArray(state.saleOrders) ? state.saleOrders : []).filter((o) => String(o.createdBy || '') === _sc.no) : []
  const _myOrdIds = new Set(_myOrders.map((o) => String(o.id))), _myOrdNos = new Set(_myOrders.map((o) => soKey(o.orderNo)))
  const _ownS = (sh) => String(sh.createdBy || '') === _sc.no || _myOrdIds.has(String(sh.saleOrderId)) || _myOrdNos.has(soKey(sh.saleOrderNo))
  const _ownE = (e) => String(e.createdBy || '') === _sc.no
  const _scopeArr = (key, a) => {
    try {
      const u = curU()
      if (!u || u.role === 'admin' || !u.perms || !(u.perms.supScope || u.perms.scopes)) return a
      if (key === 'customers') return a.filter((x) => custOk(typeof x === 'string' ? x : x && x.name))
      if (key === 'suppliers') return a.filter((x) => supOk(typeof x === 'string' ? x : x && x.name))
      if (key === 'treasuryEntries') return a.filter(entryScopeOk)
      if (key === 'saleOrders' || key === 'quotes' || key === 'shipments' || key === 'policies') return a.filter(scopeDocOk)
    } catch (e) { }
    return a
  }
  const _arr0 = (key) => {
    const a = Array.isArray(state[key]) ? state[key] : []
    if (!_mine) return a
    if (key === 'saleOrders') return _myOrders
    if (key === 'shipments' || key === 'policies') return a.filter(_ownS)
    if (key === 'treasuryEntries') return a.filter(_ownE)
    if (key === 'quotes') return a.filter((x) => String(x.createdBy || '') === _sc.no)
    return a
  }
  const arr = (key) => _scopeArr(key, _arr0(key))
  const _chqAll = () => { if (_ops) return []; let a = []; try { a = chequeRegisterAll() } catch (_) { } return _mine ? a.filter(_ownE) : a }
  const cur = state.settings && state.settings.currency || 'ج.م'
  const canMoney = safe(() => dashAllowed('money'), false)
  const canOverdue = safe(() => dashAllowed('overdue'), false), canCheques = safe(() => dashAllowed('cheques'), false)
  const pad = (n) => String(n).padStart(2, '0'), dk = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
  const now = new Date(), todayStr = dk(now)
  const money = (n) => { const v = Number(n || 0), t = v.toLocaleString('en-US', { maximumFractionDigits: 0 }); return v < 0 ? '‎' + t : t }
  const shortAr = (n) => { n = +n || 0; const a = Math.abs(n); return a >= 1e6 ? (n / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace(/\.0+$/, '').replace(/(\.\d)0$/, '$1') + ' مليون' : a >= 1e3 ? (n / 1e3).toFixed(a >= 1e5 ? 0 : 1).replace(/\.0$/, '') + ' ألف' : String(Math.round(n)) }
  const short = (n) => { n = +n || 0; const a = Math.abs(n); return a >= 1e6 ? (n / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace(/\.0+$/, '') + 'M' : a >= 1e3 ? (n / 1e3).toFixed(a >= 1e5 ? 0 : 1).replace(/\.0$/, '') + 'K' : String(Math.round(n)) }
  const orders = arr('saleOrders'), openOrders = orders.filter((x) => !x.closed).length
  const counts = { customers: arr('customers').length, suppliers: arr('suppliers').length, quotes: arr('quotes').length, orders: orders.length, openOrders, shipments: arr('shipments').length }
  const P = DASH_PERIODS.find((p) => p.k === dashPeriod) || DASH_PERIODS[0]
  const mkAt = (off) => { const d = new Date(now.getFullYear(), now.getMonth() - off, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1) }
  const periodKeys = new Set(), prevKeys = new Set()
  for (let i = 0; i < P.n; i++) { periodKeys.add(mkAt(P.end + i)); prevKeys.add(mkAt(P.end + P.n + i)) }
  const _partial = P.end === 0, _cutDay = now.getDate(), _prevNear = mkAt(P.end + P.n)
  const inPrev = (k, dt) => prevKeys.has(k) && (!_partial || k !== _prevNear || (parseInt(String(dt || '').slice(8, 10), 10) || 0) <= _cutDay)
  const cmpLbl = _partial ? P.n === 1 ? 'الشهر السابق حتى يوم ' + _cutDay : 'الفترة السابقة بنفس المدة' : P.cmp
  const _pk = [...periodKeys].sort(), _lastY = +_pk[_pk.length - 1].slice(0, 4), _lastM = +_pk[_pk.length - 1].slice(5, 7)
  const periodFrom = _pk[0] + '-01', periodTo = dk(new Date(_lastY, _lastM, 0))
  const periodGo = (t) => `dxPulseGoto('${t}',{from:'${periodFrom}',to:'${periodTo}'${t === 'receipts' ? ',collected:true' : ''}})`
  const chartN = Math.max(6, P.n), months = []
  for (let i = chartN - 1; i >= 0; i--) { const off = P.end + i, d = new Date(now.getFullYear(), now.getMonth() - off, 1); months.push({ k: mkAt(off), lbl: new Intl.DateTimeFormat('ar-EG-u-nu-latn', { month: 'short' }).format(d), sales: 0, coll: 0 }) }
  const mIdx = Object.fromEntries(months.map((m, i) => [m.k, i]))
  let salesMonth = 0, salesPrev = 0, salesDueMonth = 0, taxMonth = 0, salesWithholdingMonth = 0, buyMonth = 0, buyPrev = 0, buyNetMonth = 0, buyNetPrev = 0, buyTaxMonth = 0, buyWithholdingMonth = 0, salesGrossMonth = 0
  const canBuyK = safe(() => dashAllowed('buy'), false)
  const stamp = 'اليوم، ' + new Intl.DateTimeFormat('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit' }).format(now)
  safe(() => arr('shipments').forEach((sh) => {
    let _shipmentBuyNet = 0
    ;(sh.items || []).forEach((it) => {
      const _a = supplyAmounts(sh, it), t = +_a.subtotal || 0, td = +_a.total || 0
      const k = String(sh.date || '').slice(0, 7)
      const _tx = +_a.tax || 0, _by = +_a.buyTotal || 0
      const _byNet = igBuyItemNet(sh, _by)
      if (periodKeys.has(k)) { salesMonth += t; salesDueMonth += td; taxMonth += _tx; salesWithholdingMonth += +_a.discount || 0; buyMonth += _by; buyNetMonth += _byNet; buyTaxMonth += _by - _byNet; salesGrossMonth += t + _tx - (+_a.discount || 0) }
      if (inPrev(k, sh.date)) { salesPrev += t; buyPrev += _by; buyNetPrev += _byNet }
      if (k in mIdx) months[mIdx[k]].sales += t
      _shipmentBuyNet += _byNet
    })
    if (periodKeys.has(String(sh.date || '').slice(0, 7))) buyWithholdingMonth += igBuyWithholding(sh, _shipmentBuyNet)
  }))
  let collMonth = 0, collPrev = 0, chequeSum = 0, chequeN = 0
  const soon = dk(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7))
  arr('treasuryEntries').forEach((e) => {
    if (!dxIsCollectionEntry(e)) return
    const amt = +e.amount || 0, k = String(e.date || '').slice(0, 7)
    if (periodKeys.has(k)) collMonth += amt
    if (inPrev(k, e.date)) collPrev += amt
    if (k in mIdx) months[mIdx[k]].coll += amt
  })
  try { const _cr = _chqAll(); chequeN = _cr.length; chequeSum = _cr.reduce((a, e) => a + (+e.amount || 0), 0) } catch (_) { }
  const dues = safe(() => salesInstallmentBaseRows().filter((r) => r.remaining > 4e-3 && (!_mine || _myOrdNos.has(soKey(r.orderNo)))).map((r) => ({ ...r, late: r.status === 'متأخر' })), [])
  const dueTotal = dues.reduce((s, r) => s + (+r.remaining || 0), 0)
  const late = dues.filter((r) => r.late), lateTotal = late.reduce((s, r) => s + (+r.remaining || 0), 0)
  const lateTop = late.slice().sort((a, b) => b.days - a.days).slice(0, 6)
  const up7 = dues.filter((r) => !r.late && r.due && r.due <= soon), next7 = up7.length, next7Total = up7.reduce((s, r) => s + (+r.remaining || 0), 0)
  const laterRows = dues.filter((r) => !r.late && !(r.due && r.due <= soon)), laterTotal = laterRows.reduce((s, r) => s + (+r.remaining || 0), 0)
  const delta = (c, p) => p > 0 ? Math.round((c - p) / p * 100) : null
  const chip = (d) => d === null ? '' : `<span class="dx-delta ${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '▲' : '▼'} ${Math.abs(d)}%</span>`
  const mob = ui.innerWidth <= 640, _cw = ui.contentWidth || 0, W = mob ? Math.max(290, ui.innerWidth - 62) : Math.max(560, Math.min(1200, Math.round((_cw ? _cw * 0.6 : 560) - 50))), H = mob ? 190 : Math.max(260, Math.min(360, Math.round(W * 0.26))), pl = mob ? 34 : 72, pb = 26, pt = 10, pr = 6, iw = W - pl - pr, ih = H - pt - pb
  const maxV = Math.max(1, ...months.map((m) => Math.max(m.sales, m.coll)))
  const mag = Math.pow(10, Math.floor(Math.log10(maxV))), top = maxV <= 1 ? 4 : Math.ceil(maxV / mag * 2) / 2 * mag || 1
  const gw = iw / months.length, bw = Math.min(22, gw / 2.9)
  let svg = `<svg viewBox="0 0 ${W} ${H}" class="dx-chart" role="img" aria-label="المبيعات مقابل التحصيل — ${chartN} شهور">`
  for (let i = 0; i <= 4; i++) { const y = pt + ih - ih * i / 4; svg += `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" class="dx-grid"/><text x="${pl - 6}" y="${y + 3}" class="dx-ax" text-anchor="end">${mob ? short(top * i / 4) : shortAr(top * i / 4)}</text>` }
  months.forEach((m, i) => {
    const cx = pl + gw * i + gw / 2, h1 = ih * m.sales / top, h2 = ih * m.coll / top
    svg += `<rect x="${cx - bw - 1.5}" y="${pt + ih - h1}" width="${bw}" height="${Math.max(h1, 0)}" rx="4" class="dx-b1"><title>مبيعات ${m.lbl}: ${money(m.sales)}</title></rect><rect x="${cx + 1.5}" y="${pt + ih - h2}" width="${bw}" height="${Math.max(h2, 0)}" rx="4" class="dx-b2"><title>تحصيل ${m.lbl}: ${money(m.coll)}</title></rect><text x="${cx}" y="${H - 8}" class="dx-ax" text-anchor="middle">${m.lbl}</text>`
  })
  svg += `</svg>`
  const chqRows = (() => { try { return _chqAll().map((e) => ({ e, d: chequeDays(e) })).filter((x) => x.d !== null && x.d <= 7).sort((a, b) => a.d - b.d) } catch (_) { return [] } })()
  const chqLate = chqRows.filter((x) => x.d < 0).length
  const chqFollowTotal = chqRows.reduce((sum, x) => sum + (Number(x.e.amount) || 0), 0)
  const kpi = (cls, ic, lbl, val, sub, go_, tip?) => !dxReg(dxKpiKey(ic, go_), dxPlain(lbl), 'kpi') ? '' : `<button class="dx-kpi ${cls}" onclick="${/\(/.test(go_) ? go_ : `go('${go_}')`}"${tip ? ` title="${escapeAttr(tip)}"` : ''}><span class="dx-kpi-ic">${igIco(ic)}</span><span class="dx-kpi-body"><span class="dx-kpi-lbl">${lbl}</span><strong>${val}</strong><small>${sub}</small></span>${dxX(dxKpiKey(ic, go_))}</button>`
  const _dxPartyBalances = !_mine && !_ops ? safe(() => dxPartyNets(), { c: null, v: null }) : { c: null, v: null }
  const moneyKpis = canMoney ? `
      ${kpi('k-gold', '◈', 'مبيعات ' + P.s + ' (قبل الضريبة)', money(salesMonth) + ' <em>' + cur + '</em>', delta(salesMonth, salesPrev) === null ? 'بدون مقارنة' : chip(delta(salesMonth, salesPrev)) + ' عن ' + cmpLbl, periodGo('salesReport'))}
      ${kpi(taxMonth - salesWithholdingMonth >= 0 ? 'k-slate' : 'k-green', '%', 'صافي ضرائب المبيعات', money(taxMonth - salesWithholdingMonth) + ' <em>' + cur + '</em>', 'القيمة المضافة ' + money(taxMonth) + ' − خصم أ.ت.ص ' + money(salesWithholdingMonth), 'salesReport', 'صافي ضريبة المبيعات = ضريبة القيمة المضافة − خصم أ.ت.ص المستقطع من العملاء')}
      ${kpi('k-blue', 'Σ', 'إجمالي قيمة المبيعات بعد الضرائب', money(salesGrossMonth) + ' <em>' + cur + '</em>', 'المبيعات قبل الضريبة + القيمة المضافة − خصم أ.ت.ص', periodGo('salesReport'))}
      ${canBuyK ? kpi('k-red', '⇩', 'مشتريات ' + P.s + ' (قبل الضريبة)', money(buyNetMonth) + ' <em>' + cur + '</em>', delta(buyNetMonth, buyNetPrev) === null ? 'بدون مقارنة' : chip(delta(buyNetMonth, buyNetPrev)) + ' عن ' + cmpLbl, 'supply') : ''}
      ${canBuyK ? kpi(buyTaxMonth - buyWithholdingMonth >= 0 ? 'k-slate' : 'k-green', '%', 'صافي ضرائب المشتريات', money(buyTaxMonth - buyWithholdingMonth) + ' <em>' + cur + '</em>', 'القيمة المضافة ' + money(buyTaxMonth) + ' − خصم أ.ت.ص ' + money(buyWithholdingMonth), 'supply', 'صافي ضريبة المشتريات = ضريبة المدخلات − خصم أ.ت.ص المستقطع من الموردين المفعّل عليهم الخصم') : ''}
      ${canBuyK ? kpi('k-red', 'Σ', 'إجمالي قيمة المشتريات بعد الضرائب', money(buyMonth - buyWithholdingMonth) + ' <em>' + cur + '</em>', 'المشتريات قبل الضريبة + القيمة المضافة − خصم أ.ت.ص', 'supply') : ''}
      ${canBuyK ? kpi(salesMonth - buyNetMonth >= 0 ? 'k-green' : 'k-red', '★', 'صافي ربح الفترة', money(salesMonth - buyNetMonth) + ' <em>' + cur + '</em>', 'المبيعات قبل الضريبة − المشتريات قبل الضريبة', 'supply', 'هامش تجاري قبل المصروفات العامة: المبيعات قبل الضريبة ناقص صافي تكلفة المشتريات قبل ضريبة المدخلات') : ''}
      ${kpi('k-green', '↓', 'تحصيلات ' + P.s, money(collMonth) + ' <em>' + cur + '</em>', delta(collMonth, collPrev) === null ? 'بدون مقارنة' : chip(delta(collMonth, collPrev)) + ' عن ' + cmpLbl, periodGo('receipts'))}
      ${kpi('k-blue', '▥', 'إجمالي الأقساط غير المسددة', money(dueTotal) + ' <em>' + cur + '</em>', dues.length + ' قسط · منها ' + late.length + ' متأخر · ' + next7 + ' خلال 7 أيام · ' + laterRows.length + ' لاحقًا', "dxPulseGoto('salesInstallments',{status:['متأخر','قادم','بدون تاريخ']})", 'مجموع المتبقي من كل قسط لم يُسدَّد بالكامل:\nمتأخر: ' + money(lateTotal) + ' ' + cur + ' (' + late.length + ' قسط)\nخلال 7 أيام: ' + money(next7Total) + ' ' + cur + ' (' + next7 + ' قسط)\nلاحقًا أو بدون تاريخ: ' + money(laterTotal) + ' ' + cur + ' (' + laterRows.length + ' قسط)')}
      ${kpi(lateTotal > 0 ? 'k-red dx-kpi-late' : 'k-red', '!', 'متأخرات', money(lateTotal) + ' <em>' + cur + '</em>', late.length + ' قسط متأخر من الإجمالي' + (lateTop.length ? ' · أطول تأخير ' + lateTop[0].days + ' يوم' : ''), 'overdueSummary', 'اضغط لفتح تقرير إجمالي المتأخرات')}
      ${kpi('k-slate', '▭', 'شيكات تحت التحصيل', money(chequeSum) + ' <em>' + cur + '</em>', chequeN + ' شيك · ' + chqRows.length + ' مستحق خلال 7 أيام أو فات ميعاده (' + money(chqFollowTotal) + ')', 'chequeRegister')}` : `${kpi('k-gold', '▤', 'أوامر البيع', counts.orders, counts.openOrders + ' أمر مفتوح', 'saleOrder')}${kpi('k-green', '▣', 'البوالص', counts.shipments, 'إجمالي البوالص', 'shipments')}${kpi('k-blue', '♙', 'العملاء', counts.customers, 'عميل مسجل', "currentTab='customers';go('master')")}${kpi('k-slate', '♧', 'الموردون', counts.suppliers, 'مورد مسجل', "currentTab='suppliers';go('master')")}`
  const lateList = lateTop.map((r) => `<tr style="cursor:pointer" title="فتح أقساط ${escapeAttr(r.customer)} المتأخرة" onclick="dxPulseGoto('salesInstallments',{customer:${escapeAttr(JSON.stringify(r.customer))},status:'متأخر'})"><td><b>${escapeHtml(r.customer)}</b><small>${escapeHtml(String(r.orderNo))} · ${escapeHtml(r.label)}</small></td><td class="num">${money(r.remaining)}</td><td><span class="dx-pill red">${r.days} يوم</span></td></tr>`).join('')
  const chqList = chqRows.slice(0, 8).map(({ e, d }) => {
    const txt = d < 0 ? `فات بـ ${-d} يوم` : d === 0 ? 'مستحق اليوم' : `باقي ${d} يوم`
    return `<tr><td><b>${escapeHtml(e.customer || '—')}</b><small>${escapeHtml(chequeStatusLabel(e))} · ${escapeHtml(String(e.refNo || e.no || '—'))}${e.bankDrawn ? ' · ' + escapeHtml(e.bankDrawn) : ''}</small></td><td class="num">${money(e.amount)}</td><td>${escapeHtml(e.dueDate || '')}<small><span class="dx-pill ${d < 0 ? 'red' : 'amber'}">${txt}</span></small></td></tr>`
  }).join('')
  const custodyAllowed = safe(() => canView('custodyLedger') || canView('custodyReport'), false) && (_sc.mode === 'all' || _sc.mode === 'finance')
  const custodyOpenRows = custodyCache.loaded ? custodyCache.accounts.filter((a) => a.is_active !== false).map((a) => ({ a, b: custodyAccountBalance(a.id) })).filter((x) => Math.abs(x.b) > 4e-3).sort((a, b) => Math.abs(b.b) - Math.abs(a.b)) : []
  const custodyOpenTotal = custodyOpenRows.reduce((n, x) => n + x.b, 0)
  const custodyAlertRows = custodyOpenRows.slice(0, 6).map((x) => `<tr><td><b>${escapeHtml(x.a.owner_name || '—')}</b><small>${escapeHtml(x.a.code || '')}</small></td><td class="num">${money(x.b)}</td><td><span class="dx-pill ${x.b < 0 ? 'red' : 'amber'}">${x.b < 0 ? 'رصيد بالسالب' : 'تحتاج تسوية'}</span></td></tr>`).join('')
  const _balCards = [
    _dxPartyBalances.c !== null && safe(() => canView('clientTB'), false) ? kpi(_dxPartyBalances.c < 0 ? 'k-red' : 'k-blue', '👥', 'رصيد العملاء', money(_dxPartyBalances.c) + ' <em>' + cur + '</em>', 'صافي أرصدة جميع العملاء حتى الآن · اضغط لميزان العملاء', 'clientTB', 'الرصيد الصافي للعملاء من ميزان مراجعة العملاء، شامل الأرصدة الافتتاحية والحركات المسجلة') : '',
    _dxPartyBalances.v !== null && safe(() => canView('supplierTB'), false) ? kpi(_dxPartyBalances.v < 0 ? 'k-red' : 'k-green', '🏭', 'رصيد الموردين', money(_dxPartyBalances.v) + ' <em>' + cur + '</em>', 'صافي أرصدة جميع الموردين حتى الآن · اضغط لميزان الموردين', 'supplierTB', 'الرصيد الصافي للموردين من ميزان مراجعة الموردين، شامل الأرصدة الافتتاحية والحركات المسجلة') : '',
    !_mine && !_ops && safe(() => canView('bankStatement'), false) ? kpi('k-blue', '🏦', 'رصيد البنوك', '<span id="dxBankVal">' + dxTrCell('bank').val + '</span> <em>' + cur + '</em>', '<span id="dxBankSub">' + dxTrCell('bank').sub + '</span>', 'bankStatement', 'إجمالي أرصدة كل البنوك الحالية (نفس منطق كشف حساب البنك)') : '',
    !_mine && !_ops && safe(() => canView('safeStatement'), false) ? kpi('k-green', '🗄', 'رصيد الخزن', '<span id="dxSafeVal">' + dxTrCell('safe').val + '</span> <em>' + cur + '</em>', '<span id="dxSafeSub">' + dxTrCell('safe').sub + '</span>', 'safeStatement', 'إجمالي أرصدة كل الخزن الحالية (نفس منطق كشف حساب الخزينة)') : '',
    !_mine && !_ops && custodyAllowed ? kpi(custodyOpenTotal < 0 ? 'k-red' : 'k-slate', '💼', 'رصيد العهد', custodyCache.loaded ? money(custodyOpenTotal) + ' <em>' + cur + '</em>' : '<span class="ig-skb" style="display:inline-block;width:80px;height:20px;vertical-align:middle"></span>', custodyCache.loaded ? custodyOpenRows.length + ' عهدة برصيد غير صفري · اضغط لتقرير العهد' : 'جاري تحميل العهد…', 'custodyReport', 'صافي أرصدة العهد النشطة (الوارد − المنصرف) لكل العهد') : '',
  ].filter(Boolean)
  const _balHtml = canMoney && _balCards.length ? `<div class="dx-kpis dx-bal-row" style="--n:${_balCards.length}">${_balCards.join('')}</div>` : ''
  const _pendPol = safe(() => _sc.mode === 'finance' ? [] : arr('policies'), [])
  const _readyPol = safe(() => _pendPol.filter((r) => !policyMissing(r)).length, 0)
  let _collToday = 0
  arr('treasuryEntries').forEach((e) => { if (e.direction === 'in' && e.status !== 'returned' && e.status !== 'guarantee' && e.entryKind !== 'gl' && String(e.date || '').slice(0, 10) === todayStr) _collToday += +e.amount || 0 })
  const _wkStartD = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() + 1) % 7)
  const _weekStart = dk(_wkStartD)
  let _collWeek = 0
  arr('treasuryEntries').forEach((e) => { const d = String(e.date || '').slice(0, 10); if (e.direction === 'in' && e.status !== 'returned' && e.status !== 'guarantee' && e.entryKind !== 'gl' && d >= _weekStart && d <= todayStr) _collWeek += +e.amount || 0 })
  const _chqToday = chqRows.filter((x) => x.d === 0)
  const _chqOverdueToday = chqRows.filter((x) => x.d < 0)
  const _fmt = (n) => money(n) + ' ' + cur
  const _dueToday = dues.filter((r) => r.due === todayStr)
  const _dueTodayTotal = _dueToday.reduce((n, r) => n + (+r.remaining || 0), 0)
  const _chqTomorrow = chqRows.filter((x) => x.d === 1)
  const _sumChq = (a) => a.reduce((n, x) => n + (+x.e.amount || 0), 0)
  // المخزون والأصول الثابتة بيتحمّلوا لما تفتح شاشتهم بس (زي القديم في أول الجلسة) — فمفيش تنبيه منهم هنا
  const attn = []
  const A = (sev, ic, n, title, sub, go_) => attn.push(`<button type="button" class="dxa-c a-${sev}" onclick="${go_}"><span class="dxa-ic">${igIco(ic)}</span><span class="dxa-b"><span class="dxa-n">${n}</span><span class="dxa-t">${title}</span><span class="dxa-s">${sub}</span></span><span class="dxa-go" aria-hidden="true">‹</span></button>`)
  if (canMoney && late.length) {
    const w = late.slice().sort((a, b) => b.days - a.days)[0], _lateCust = new Set(late.map((r) => r.customer)).size
    A('red', '⏰', late.length, 'قسط متأخر عن التحصيل', `${_lateCust} عميل · ${_fmt(lateTotal)}` + (_dueToday.length ? ` · منها ${_dueToday.length} مستحق النهاردة (${_fmt(_dueTodayTotal)})` : '') + (w ? ` · أقدم تأخير: ${escapeHtml(String(w.customer))} (${w.days} يوم)` : ''), `dxPulseGoto('salesInstallments',{status:'متأخر'})`)
  }
  if (canMoney && _chqOverdueToday.length) A('red', '⚠', _chqOverdueToday.length, 'شيك فات ميعاد استحقاقه', _fmt(_sumChq(_chqOverdueToday)), `dxPulseGoto('chequeRegister',{due:'overdue'})`)
  if (canMoney && _chqToday.length) A('amber', '🔔', _chqToday.length, 'شيك مستحق النهاردة', _fmt(_sumChq(_chqToday)), `dxPulseGoto('chequeRegister',{due:'today'})`)
  if (canMoney && _chqTomorrow.length) A('gold', '📅', _chqTomorrow.length, 'شيك مستحق بكرة', _fmt(_sumChq(_chqTomorrow)), `dxPulseGoto('chequeRegister',{due:'soon'})`)
  try { b2BankAlerts().forEach((a) => { A(a.sev, a.ico, a.n, a.title, a.sub, a.go) }) } catch (_) { }
  if (_pendPol.length) A('gold', '📄', _pendPol.length, 'بوليصة لم تُرحَّل', `${_readyPol} منها جاهزة للترحيل`, `dxPulseGoto('shipments')`)
  const attnHtml = !dxReg('attn', 'محتاج انتباهك النهاردة', 'card') ? '' : `<section class="dxa" aria-label="محتاج انتباهك النهاردة">${dxX('attn')}
      ${canMoney && (_collToday > 0 || _collWeek > 0) ? `<div class="dxa-h"><div class="dxa-done-wrap">${_collToday > 0 ? `<button type="button" class="dxa-done" onclick="dxPulseGoto('receipts',{today:true})">${igIco('💰')} اتحصّل النهاردة: <b>${_fmt(_collToday)}</b></button>` : ''}${_collWeek > 0 ? `<button type="button" class="dxa-done" onclick="dxPulseGoto('receipts',{from:'${_weekStart}',to:'${todayStr}'})" title="من ${_weekStart} إلى ${todayStr}">${igIco('💰')} اتحصّل الأسبوع ده: <b>${_fmt(_collWeek)}</b></button>` : ''}</div></div>` : ''}
      ${attn.length ? `<div class="dxa-g">${attn.join('')}</div>` : `<div class="dxa-ok"><span>✅</span><b>كله تمام</b> — مفيش حاجة عاجلة محتاجة متابعة النهاردة</div>`}
    </section>`
  const quickHtml = ''
  const scopeNote = _mine ? `<div class="dx-note" style="margin-bottom:12px">👤 الأرقام هنا تخص مبيعاتك وتحصيلاتك أنت فقط (الأوامر والسندات اللي سجّلتها باسمك).</div>` : ''
  const _showChart = dxReg('chart', 'المبيعات مقابل التحصيل', 'card', !_ops)
  const _showLate = dxReg('lateTbl', 'أقساط متأخرة تحتاج متابعة', 'card', !_ops) && canOverdue
  const _showFlow = dxReg('flow', 'دورة العمل', 'card')
  const _showChq = dxReg('chqTbl', 'شيكات تحتاج متابعة', 'card', !_ops) && canCheques
  const _showCust = dxReg('custTbl', 'عهد لم تتم تسويتها', 'card', custodyAllowed)
  return `
  <section class="dx${CUST ? ' dx-cust' : ''}" dir="rtl">
    ${quickHtml}${scopeNote}
    ${attnHtml}

    <div class="dx-bar">
      ${canMoney ? `<div class="dx-periods" role="group" aria-label="الفترة">${DASH_PERIODS.map((p) => `<button type="button" class="${p.k === P.k ? 'on' : ''}" onclick="dxSetPeriod('${p.k}')">${p.l}</button>`).join('')}</div>` : ''}
      ${safe(() => canView('managementReports'), false) ? `<button type="button" class="dx-mgmt-btn" onclick="go('managementReports')" title="فتح تقارير الإدارة والرقابة">📈 تقارير الإدارة والرقابة</button>` : ''}
      <div class="dx-stamp"><span>آخر تحديث: <b>${stamp}</b></span><button type="button" class="dx-cust-btn${CUST ? ' on' : ''}" onclick="dxToggleCust()" aria-label="تخصيص الكروت" title="إخفاء / إظهار الكروت">🎛</button><button type="button" class="dx-print-btn" onclick="dxPrint()" aria-label="طباعة لوحة التحكم" title="طباعة لوحة التحكم">🖨</button><button type="button" class="dx-print-btn dx-pdf-txt" onclick="dxPdf()" aria-label="عرض لوحة التحكم PDF" title="عرض لوحة التحكم PDF">👁 عرض PDF</button><button type="button" onclick="dxRefresh()" aria-label="تحديث البيانات" title="تحديث">↻</button></div>
    </div>

    ${dxCustPanel()}
    ${''}
    ${moneyKpis.trim() ? `<div class="dx-kpis dx-two-row-grid">${moneyKpis}</div>` : ''}
    ${_balHtml}
    ${canMoney ? `<div class="dx-note">المبيعات والتحصيلات حسب الفترة المختارة، أما الأقساط المستحقة والمتأخرات والشيكات فتعكس الوضع الحالي.</div>
    ` : ''}

    ${!_showChart ? '' : `<div class="dx-card" style="margin-bottom:14px">${dxX('chart')}
        <div class="dx-card-h"><div><h3>المبيعات مقابل التحصيل</h3><small>${P.end === 0 ? `آخر ${chartN} ${chartN > 10 ? 'شهر' : 'شهور'}` : `${chartN} شهور حتى ${months[months.length - 1].lbl}`}</small></div><div class="dx-legend"><span><i class="l1"></i>مبيعات</span><span><i class="l2"></i>تحصيل</span></div></div>
        ${canMoney ? svg : `<div class="dx-empty">لا تملك صلاحية عرض الأرقام المالية</div>`}
        ${canMoney ? `<div class="dx-sum"><div><small>تحصيلات ${P.l} ÷ صافي مبيعاتها (شامل الضريبة)</small><b>${salesDueMonth > 0 ? Math.round(collMonth / salesDueMonth * 100) : 0}%</b></div><div><small>${salesDueMonth >= collMonth ? 'مبيعات لم تُحصَّل بعد' : 'تحصيل زائد عن المبيعات'}</small><b>${money(Math.abs(salesDueMonth - collMonth))} ${cur}</b></div></div>` : ''}
      </div>`}

    <div class="dx-grid2 dx-grid2b">
      ${!_showLate ? '' : `<div class="dx-card">${dxX('lateTbl')}
        <div class="dx-card-h"><div><h3>أقساط متأخرة تحتاج متابعة</h3><small>مرتبة بالأطول تأخيرًا</small></div><button class="dx-link" onclick="dxPulseGoto('salesInstallments',{status:'متأخر'})">عرض الكل ←</button></div>
        ${!canMoney ? `<div class="dx-empty">لا تملك صلاحية عرض الأرقام المالية</div>` : lateList ? `<table class="dx-tbl"><thead><tr><th>العميل / القسط</th><th>المتبقي (${cur})</th><th>التأخير</th></tr></thead><tbody>${lateList}</tbody></table>` : `<div class="dx-empty ok">✓ لا توجد أقساط متأخرة</div>`}
      </div>`}
      ${!_showFlow ? '' : `<div class="dx-card">${dxX('flow')}
        <div class="dx-card-h"><div><h3>دورة العمل</h3><small>حالة الملفات الآن</small></div></div>
        <div class="dx-flow">
          <button onclick="go('quote')"><b>${counts.quotes}</b><span>عروض أسعار</span></button><i>›</i>
          <button onclick="go('saleOrderList')" title="${counts.openOrders} أمر مفتوح"><b>${counts.orders}</b><span>أوامر بيع (${counts.openOrders} مفتوح)</span></button><i>›</i>
          <button onclick="go('shipments')"><b>${arr('policies').length}</b><span>بوالص لم تُرحَّل</span></button><i>›</i>
          <button onclick="go('supply')"><b>${counts.shipments}</b><span>بوالص مرحّلة (توريد)</span></button>
        </div>
        <div class="dx-mini">
          <button onclick="currentTab='customers';go('master')"><span>العملاء</span><b>${counts.customers}</b></button>
          ${_mine ? '' : `<button onclick="currentTab='suppliers';go('master')"><span>الموردون</span><b>${counts.suppliers}</b></button>`}
        </div>
      </div>`}
    </div>
    ${!_showChq ? '' : `<div class="dx-card dx-chq" style="margin-top:14px">${dxX('chqTbl')}
      <div class="dx-card-h"><div><h3>شيكات تحتاج متابعة</h3><small>${chqRows.length ? `${chqRows.length} شيك لم يُحصَّل بعد · ${chqLate} فات ميعاده` : 'مستحقة خلال 7 أيام أو فات ميعادها ولم تُحصَّل'}</small></div><button class="dx-link" onclick="dxPulseGoto('chequeRegister',{due:'week'})">عرض الكل ←</button></div>
      ${!canMoney ? `<div class="dx-empty">لا تملك صلاحية عرض الأرقام المالية</div>` : chqList ? `<table class="dx-tbl"><thead><tr><th>العميل / الشيك</th><th>المبلغ (${cur})</th><th>الاستحقاق</th></tr></thead><tbody>${chqList}</tbody></table>${chqRows.length > 8 ? `<div class="dx-empty" style="padding:10px">و ${chqRows.length - 8} شيك آخر — اضغط «عرض الكل»</div>` : ''}` : `<div class="dx-empty ok">✓ لا توجد شيكات مستحقة أو متأخرة</div>`}
    </div>`}
    ${_showCust ? `<div class="dx-card dx-chq" style="margin-top:14px">${dxX('custTbl')}
      <div class="dx-card-h"><div><h3>عهد لم تتم تسويتها</h3><small>${custodyCache.loaded ? `${custodyOpenRows.length} عهدة برصيد غير صفري` : 'بيانات العهد لم تُحمّل بعد'}</small></div><button class="dx-link" onclick="${custodyCache.loaded ? "go('custodyReport')" : 'dxLoadCustodyAlerts()'}">${custodyCache.loaded ? 'عرض تقرير العهد ←' : 'تحميل البيانات ↻'}</button></div>
      ${!custodyCache.loaded ? `<div class="dx-empty">اضغط «تحميل البيانات» لعرض العهد التي ما زالت لها أرصدة.</div>` : custodyAlertRows ? `<table class="dx-tbl"><thead><tr><th>صاحب العهدة / الكود</th><th>الرصيد (${cur})</th><th>المتابعة</th></tr></thead><tbody>${custodyAlertRows}</tbody></table>${custodyOpenRows.length > 6 ? `<div class="dx-empty" style="padding:10px">و ${custodyOpenRows.length - 6} عهدة أخرى — اضغط «عرض تقرير العهد»</div>` : ''}` : `<div class="dx-empty ok">✓ لا توجد أرصدة عهد معلقة</div>`}
    </div>` : ''}
  </section>`
}

// ———— ig-dash-tranche1: أسماء أوضح + تنبيهات الاعتماد والشحنات ————
function t1Card(sev, ic, n, title, sub, go) { return '<button type="button" class="dxa-c a-' + sev + '" onclick="' + go + '"><span class="dxa-ic">' + ic + '</span><span class="dxa-b"><span class="dxa-n">' + n + '</span><span class="dxa-t">' + title + '</span><span class="dxa-s">' + sub + '</span></span><span class="dxa-go" aria-hidden="true">‹</span></button>' }
function t1Extras() {
  const out = [], sc = safe(dxScope, { mode: 'all' })
  const sa = safe(() => soApprCfg().enabled && can('salesApproval', 'view') ? (state.saleOrders || []).filter((o) => docCustOk(o) && soApprIsApprover(o)).length : 0, 0)
  if (sa) out.push({ sev: 'gold', html: t1Card('gold', '☑️', sa, 'أمر بيع ينتظر اعتمادك', 'اعتماد المبيعات', "go('salesApproval')") })
  const ac = safe(() => acctCan() && !acctSkip() ? (state.saleOrders || []).filter((o) => docCustOk(o) && soApprAllows(o) && acctStatus(o) === 'pending').length : 0, 0)
  if (ac) out.push({ sev: 'gold', html: t1Card('gold', '✅', ac, 'أمر بيع ينتظر اعتماد الحسابات', 'اعتماد إدارة الحسابات', "go('accountsApproval')") })
  if (sc.mode !== 'finance' && safe(() => can('shipmentTracking', 'view'), false)) {
    const rows = safe(() => { let r = igTrackEligibleOrders(); if (sc.mode === 'mine') r = r.filter((o) => String(o.createdBy || '') === String(sc.no)); return r }, [])
    let late = 0, stuck = 0
    rows.forEach((o) => { const x = safe(() => igTrackFlags(o), null); if (!x) return; if (x.late) late++; if (x.stuck) stuck++ })
    if (late) out.push({ sev: 'red', html: t1Card('red', '🚚', late, 'شحنة متأخرة عن الموعد المتوقع', 'بحسب موعد الوصول المسجّل', "go('shipmentTracking');setTimeout(function(){igTrackKpiFilter('late')},0)") })
    if (stuck) out.push({ sev: 'amber', html: t1Card('amber', '⏳', stuck, 'شحنة بلا تحديث +48 ساعة', 'لم تتغير مرحلتها منذ يومين', "go('shipmentTracking');setTimeout(function(){igTrackKpiFilter('stuck')},0)") })
  }
  return out
}
function patchT1(h) {
  try {
    h = h.replace('صافي ربح الفترة', 'مجمل الربح').replace('المبيعات قبل الضريبة − المشتريات قبل الضريبة', 'المبيعات ناقص المشتريات (قبل الضريبة)').replace('هامش تجاري قبل المصروفات العامة: المبيعات قبل الضريبة ناقص صافي تكلفة المشتريات قبل ضريبة المدخلات', 'المبيعات قبل الضريبة ناقص صافي المشتريات قبل ضريبة المدخلات. ليس مجمل ربح محاسبي لأنه لا يشمل تكلفة البضاعة المباعة')
    const ex = t1Extras()
    if (ex.length) {
      const html = ex.map((x) => x.html).join('')
      if (h.indexOf('<div class="dxa-g">') >= 0) h = h.replace(/(<div class="dxa-g">[\s\S]*?)(<\/div>\s*<\/section>)/, (m, a, b) => a + html + b)
      else if (h.indexOf('class="dxa-ok"') >= 0) h = h.replace(/<div class="dxa-ok">[\s\S]*?<\/div>/, '<div class="dxa-g">' + html + '</div>')
    }
  } catch (e) { console.warn('dash t1', e) }
  return h
}

// ———— ig-dash-gl-kpis: تكلفة البضاعة / المصروفات / الإيرادات / صافي الربح من القيود المُرحّلة ————
export function dashRange(period) {
  const P = DASH_PERIODS.find((x) => x.k === period) || { n: 1, end: 0 }
  const now = new Date(), pad = (n) => String(n).padStart(2, '0')
  const mk = (off) => { const d = new Date(now.getFullYear(), now.getMonth() - off, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1) }
  const keys = []
  for (let i = 0; i < P.n; i++) keys.push(mk(P.end + i))
  keys.sort()
  const last = keys[keys.length - 1] || mk(0), y = +last.slice(0, 4), m = +last.slice(5, 7)
  return { from: (keys[0] || mk(0)) + '-01', to: y + '-' + pad(m) + '-' + pad(new Date(y, m, 0).getDate()) }
}
const glMoney = (n) => (Number(n) || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })
function glCard(icon, label, value, sub, cls) { return '<div class="dx-kpi ' + cls + '" aria-label="' + label + '"><span class="dx-kpi-ic">' + igIco(icon) + '</span><span class="dx-kpi-body"><span class="dx-kpi-lbl">' + label + '</span><strong>' + value + '</strong><small>' + sub + '</small></span></div>' }
function glSkel() { const one = '<div class="dx-kpi dx-skel k-slate" aria-busy="true"><span class="dx-kpi-ic">&nbsp;</span><span class="dx-kpi-body"><span class="sk l"></span><span class="sk v"></span><span class="sk s"></span></span></div>'; return one + one + one + one }
function glPaint(d) {
  const cur = state.settings && state.settings.currency || 'ج.م'
  const net = d.hasRevenue || d.hasExpenses ? d.revenue - d.expenses - (d.cogs || 0) : null
  const ok = (k) => { try { return dashAllowed(k) } catch (e) { return true } }
  const allSub = ok('glrev') && ok('glexp') && (ok('glcogs') || !d.hasCogs)
  return (ok('glcogs') ? glCard('📦', 'تكلفة البضاعة المباعة', d.hasCogs ? glMoney(d.cogs) + ' <em>' + cur + '</em>' : '—', d.hasCogs ? 'حسب مؤشر «حساب تكلفة المبيعات»' : 'حدّد مؤشر «حساب تكلفة المبيعات» من مؤشرات النظام لتظهر هنا', 'k-gold') : '') + (ok('glexp') ? glCard('💸', 'إجمالي مصروفات الفترة', glMoney(d.expenses) + ' <em>' + cur + '</em>', d.hasExpenses ? d.hasCogs ? 'المصروفات التشغيلية (بدون تكلفة البضاعة المباعة)' : 'كل حسابات المصروفات (تكلفة المبيعات غير مفصولة)' : 'لا توجد حسابات مصروفات', 'k-red') : '') + (ok('glrev') ? glCard('💰', 'إجمالي الإيرادات', glMoney(d.revenue) + ' <em>' + cur + '</em>', d.hasRevenue ? 'كل حسابات الإيرادات — نفس قائمة الدخل' : 'مؤشر الإيرادات غير محدد', 'k-green') : '') + (ok('glnet') ? glCard(net == null ? '—' : net >= 0 ? '★' : '!', 'صافي ربح الفترة', net == null ? '—' : glMoney(net) + ' <em>' + cur + '</em>', net == null ? 'مؤشرات الحسابات غير محددة' : !allSub ? 'الإيرادات − المصروفات' + (d.hasCogs ? ' − تكلفة البضاعة' : '') : 'الإيرادات (' + glMoney(d.revenue) + ') − المصروفات (' + glMoney(d.expenses) + ')' + (d.hasCogs ? ' − تكلفة البضاعة (' + glMoney(d.cogs) + ')' : ''), net == null ? 'k-slate' : net >= 0 ? 'k-green' : 'k-red') : '')
}
function patchGL(html, ui: DashUI) {
  try {
    if (html.indexOf('class="dx-kpis dx-two-row-grid"') < 0) return html
    const any = safe(() => ['glcogs', 'glexp', 'glrev', 'glnet'].some((k) => dashAllowed(k)), true)
    let inner = '', attrs = ''
    if (!any) attrs = ' style="display: none;"'
    else if (ui.gl) { inner = glPaint(ui.gl); attrs = ' data-period="من ' + ui.gl.from + ' إلى ' + ui.gl.to + ' · القيود المُرحّلة"' }
    else if (ui.glErr) inner = '<div class="dx-note">تعذر تحميل مؤشرات الحسابات العامة. حدّث الداشبورد أو راجع اتصال قاعدة البيانات.</div>'
    else inner = glSkel()
    return html.replace(/(<div class="dx-kpis dx-two-row-grid">[\s\S]*?<\/div>)/, (m, a) => a + '<div class="dx-kpis dx-two-row-grid" id="igDashGLKpis"' + attrs + '>' + inner + '</div>')
  } catch (e) { console.warn('igDashGLKpis', e); return html }
}

// ———— ig-v7-dash-week: فلوس الأسبوع الجاي + الكميات بالطن ————
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const p2 = (n) => String(n).padStart(2, '0')
const dk2 = (d) => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate())
const dm = (s) => { s = String(s || ''); return s.length >= 10 ? s.slice(8, 10) + '‎/' + s.slice(5, 7) : '—' }
const dmy = (s) => { s = String(s || ''); return s.length >= 10 ? s.slice(8, 10) + '‎/' + s.slice(5, 7) + '‎/' + s.slice(0, 4) : '—' }
const wMoney = (n) => { const v = Math.round(Number(n) || 0), t = Math.abs(v).toLocaleString('en-US'); return v < 0 ? '‎-' + t : t }
const qty = (n) => { const v = Number(n) || 0; return (v < 0 ? '‎-' : '') + Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: Math.abs(v) >= 100 ? 1 : 2 }) }
const wCur = () => state.settings && state.settings.currency || 'ج.م'
const okP = (k) => safe(() => dashAllowed(k), false)
const okey = (v) => safe(() => txOrderKey(v), String(v == null ? '' : v).trim())
function weekPerms() {
  const sc = safe(() => dxScope(), { mode: 'all' })
  if (sc.mode === 'ops') return { any: false }
  const m = okP('money'), c = m && okP('cheques'), o = m && okP('overdue')
  return { any: !!(c || o), chq: !!c, inst: !!o, sc }
}
function myOrderKeys(sc) { const set = new Set(); if (sc.mode !== 'mine') return null; (state.saleOrders || []).forEach((o) => { if (String(o.createdBy || '') === sc.no) set.add(okey(o.orderNo)) }); return set }
const DONE_IN = ['collected', 'returned', 'guarantee', 'endorsed', 'endorsed_out'], DONE_OUT = ['collected', 'returned', 'guarantee', 'endorsed_out']
function pendingBank(e, dir) {
  if (!e || e.method !== 'bank' || e.direction !== dir) return false
  if ((dir === 'in' ? DONE_IN : DONE_OUT).indexOf(String(e.status || '')) >= 0) return false
  if (!(Number(e.amount) > 0)) return false
  return safe(() => entryScopeOk(e), true)
}
function weekData(now?) {
  const pm = weekPerms()
  if (!pm.any) return null
  const sc = pm.sc, mine = sc.mode === 'mine', myKeys = myOrderKeys(sc)
  const t0 = new Date((now || new Date()).getTime()); t0.setHours(0, 0, 0, 0)
  const from = dk2(t0), t1 = new Date(t0.getTime()); t1.setDate(t1.getDate() + 6)
  const to = dk2(t1)
  const r: any = { from, to, chqIn: 0, nIn: 0, chqOut: 0, nOut: 0, inst: 0, nInst: 0, lateInst: 0, lateChq: 0, items: [], pm }
  const cover = new Map()
  ;(state.treasuryEntries || []).forEach((e) => {
    if (pm.chq && (pendingBank(e, 'in') || pendingBank(e, 'out'))) {
      if (mine && String(e.createdBy || '') !== sc.no) return
      const due = String(e.dueDate || '').slice(0, 10), amt = Number(e.amount) || 0, dir = e.direction
      if (due && due >= from && due <= to) {
        if (dir === 'in') { r.chqIn += amt; r.nIn++ } else { r.chqOut += amt; r.nOut++ }
        r.items.push({ due, kind: dir === 'in' ? 'chqIn' : 'chqOut', who: dir === 'in' ? e.customer || '' : e.supplier || '', amt })
      } else if (due && due < from && dir === 'in') r.lateChq += amt
    }
    if (pm.chq && pendingBank(e, 'in')) {
      (e.allocations || []).forEach((a) => {
        const v = Number(a.amount) || 0
        if (!(v > 0)) return
        const k = String(e.customer || '').trim() + '|' + okey(a.orderNo != null ? a.orderNo : a.orderId) + '|' + (+a.installment || 0)
        cover.set(k, (cover.get(k) || 0) + v)
        if (a.orderId != null) { const k2 = String(e.customer || '').trim() + '|id:' + String(a.orderId) + '|' + (+a.installment || 0); cover.set(k2, (cover.get(k2) || 0) + v) }
      })
    }
  })
  if (pm.inst) {
    const rows = safe(() => salesInstallmentBaseRows(), [])
    rows.forEach((x) => {
      const rem = Number(x.remaining) || 0
      if (!(rem > 4e-3)) return
      if (myKeys && !myKeys.has(okey(x.orderNo))) return
      const due = String(x.due || '').slice(0, 10)
      if (!due) return
      const c = String(x.customer || '').trim(), inst = +x.installment || 0
      const k1 = c + '|' + okey(x.orderNo) + '|' + inst, k2 = c + '|id:' + String(x.orderId) + '|' + inst
      const cv = Math.max(cover.get(k1) || 0, cover.get(k2) || 0), use = Math.min(rem, cv), left = rem - use
      if (use > 0) { if (cover.has(k1)) cover.set(k1, cover.get(k1) - use); if (cover.has(k2)) cover.set(k2, cover.get(k2) - use) }
      if (!(left > 4e-3)) return
      if (due < from) { r.lateInst += left; return }
      if (due > to) return
      r.inst += left; r.nInst++
      r.items.push({ due, kind: 'inst', who: c, amt: left, label: x.label || '' })
    })
  }
  r.net = r.chqIn + r.inst - r.chqOut
  r.items.sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : b.amt - a.amt)
  return r
}
function weekCard(r) {
  const c = wCur(), tag = { chqIn: '<span class="igwk-tag">شيك لينا</span>', chqOut: '<span class="igwk-tag out">شيك علينا</span>', inst: '<span class="igwk-tag inst">قسط</span>' }
  const boxes = (r.pm.chq ? '<div class="igwk-box"><span>شيكات هتتحصل</span><b>' + wMoney(r.chqIn) + '</b><small>' + r.nIn + ' شيك</small></div>' : '') + (r.pm.inst ? '<div class="igwk-box"><span>أقساط عملاء مستحقة</span><b>' + wMoney(r.inst) + '</b><small>' + r.nInst + ' قسط بدون شيك</small></div>' : '') + (r.pm.chq ? '<div class="igwk-box"><span>شيكات علينا</span><b>' + wMoney(r.chqOut) + '</b><small>' + r.nOut + ' شيك</small></div>' : '')
  const top = r.items.slice(0, 6).map((x) => '<tr><td class="d">' + dm(x.due) + '</td><td class="t">' + tag[x.kind] + '</td><td>' + esc(x.who || '—') + (x.label ? ' <em style="font-style:normal;opacity:.65;font-size:11.5px">' + esc(x.label) + '</em>' : '') + '</td><td class="n">' + (x.kind === 'chqOut' ? '‎-' : '') + wMoney(x.amt) + '</td></tr>').join('')
  const more = r.items.length > 6 ? '<tr><td colspan="4" style="opacity:.65;font-size:12px">و' + (r.items.length - 6) + ' كمان</td></tr>' : ''
  const late = r.lateInst + r.lateChq > 0.5 ? '<div class="igwk-late">ومتأخر من قبل كده ولسه ما اتحصلش: ' + wMoney(r.lateInst + r.lateChq) + ' ' + esc(c) + '</div>' : ''
  const links = '<div class="igwk-links">' + (r.pm.inst && safe(() => canView('salesInstallments'), false) ? `<button type="button" onclick="go('salesInstallments')">الأقساط</button>` : '') + (r.pm.chq && safe(() => canView('chequeRegister'), false) ? `<button type="button" onclick="go('chequeRegister')">الشيكات</button>` : '') + '</div>'
  return '<div class="dx-card igwk-card" data-igwk="week">' + dxX('igWeekMoney') + '<div class="dx-card-h"><div><h3>فلوس الأسبوع الجاي</h3><small>من النهارده ' + dmy(r.from) + ' لحد ' + dmy(r.to) + '</small></div></div><div class="igwk-sum">' + boxes + '</div><div class="igwk-net ' + (r.net < 0 ? 'neg' : 'pos') + '"><span>الصافي المتوقع</span><b>' + wMoney(r.net) + ' <em style="font-size:12px;font-style:normal">' + esc(c) + '</em></b></div>' + late + (top ? '<table class="igwk-list"><tbody>' + top + more + '</tbody></table>' : '<div class="igwk-empty">مفيش شيكات ولا أقساط مستحقة الأسبوع ده.</div>') + links + '</div>'
}
function periodRange(period) {
  const now = new Date(), P = DASH_PERIODS.find((x) => x.k === period) || DASH_PERIODS[0]
  const mk = (off) => { const d = new Date(now.getFullYear(), now.getMonth() - off, 1); return d.getFullYear() + '-' + p2(d.getMonth() + 1) }
  const keys = []
  for (let i = 0; i < P.n; i++) keys.push(mk(P.end + i))
  keys.sort()
  const last = keys[keys.length - 1], y = +last.slice(0, 4), m = +last.slice(5, 7)
  return { from: keys[0] + '-01', to: last + '-' + p2(new Date(y, m, 0).getDate()), label: P.l || '' }
}
const isTon = (n) => /^\s*(طن|ton|tons|t)\s*$/i.test(String(n || ''))
function toTons(item, q) {
  const a = safe(() => iuOf(item), [])
  if (!a.length) return { q, u: 'طن', ton: true }
  const d = safe(() => iuDefaultEntry(item), null), dn = d ? safe(() => iuUnitName(d.unitNo), '') : ''
  if (isTon(dn)) return { q, u: 'طن', ton: true }
  const t = a.find((e) => isTon(safe(() => iuUnitName(e.unitNo), '')))
  if (t && d) { const v = safe(() => iuConvertQty(item, q, d.unitNo, t.unitNo), null); if (v != null && isFinite(v)) return { q: v, u: 'طن', ton: true } }
  return { q, u: dn || 'وحدة', ton: false }
}
function tonsData(period) {
  const sc = safe(() => dxScope(), { mode: 'all' }), mine = sc.mode === 'mine', myKeys = myOrderKeys(sc), rg = periodRange(period)
  const myIds = new Set()
  if (mine) (state.saleOrders || []).forEach((o) => { if (String(o.createdBy || '') === sc.no) myIds.add(String(o.id)) })
  const gmap = safe(() => igMap(), {}) || {}, groups = state.itemGroups || []
  const rows = new Map(), order = []
  ;(state.shipments || []).forEach((sh) => {
    const d = String(sh.date || '').slice(0, 10)
    if (!d || d < rg.from || d > rg.to) return
    if (!safe(() => scopeDocOk(sh), true)) return
    if (mine && !(String(sh.createdBy || '') === sc.no || myIds.has(String(sh.saleOrderId)) || myKeys && myKeys.has(okey(sh.saleOrderNo)))) return
    const sign = sh.isReturn ? -1 : 1
    ;(sh.items || []).forEach((it) => {
      const item = String(it.diameter || '')
      if (!safe(() => itemDocOk(item), true)) return
      const raw = Number(it.actualWeight) || 0
      if (!raw) return
      const gid = gmap[item], g = gid && groups.find((x) => String(x.id) === String(gid))
      const gname = g ? String(g.name || g.id) : 'بدون تصنيف'
      const tq = toTons(item, raw), key = gname + '|' + tq.u
      let o = rows.get(key)
      if (!o) { o = { g: gname, u: tq.u, ton: tq.ton, q: 0, sales: 0, buy: 0 }; rows.set(key, o); order.push(key) }
      o.q += sign * tq.q
      const a = safe(() => supplyAmounts(sh, it), null)
      if (a) { o.sales += Number(a.subtotal) || 0; const b = Number(a.buyTotal) || 0; o.buy += safe(() => igBuyItemNet(sh, b), b) }
    })
  })
  const gOrd = (n) => { const i = groups.findIndex((x) => String(x.name || x.id) === n); return i < 0 ? 999 : i }
  const list = order.map((k) => rows.get(k)).sort((a, b) => gOrd(a.g) - gOrd(b.g) || b.ton - a.ton || b.q - a.q)
  return { range: rg, rows: list }
}
function tonsCard(t) {
  const c = wCur(), m = okP('money'), b = m && okP('buy')
  const head = '<tr><th>المجموعة</th><th class="n">الكمية</th>' + (m ? '<th class="n">متوسط البيع</th>' : '') + (b ? '<th class="n">هامش الوحدة</th>' : '') + '</tr>'
  let tonQ = 0, tonS = 0, tonB = 0, tonN = 0
  const body = t.rows.map((r) => {
    const per = r.u === 'طن' ? 'للطن' : 'لل' + r.u
    if (r.ton) { tonQ += r.q; tonS += r.sales; tonB += r.buy; tonN++ }
    const avg = Math.abs(r.q) > 1e-9 ? r.sales / r.q : null, mg = Math.abs(r.q) > 1e-9 ? (r.sales - r.buy) / r.q : null
    return '<tr><td>' + esc(r.g) + '</td><td class="n">' + qty(r.q) + '<em>' + esc(r.u) + '</em></td>' + (m ? '<td class="n" title="' + esc(per) + '">' + (avg == null ? '—' : wMoney(avg)) + '</td>' : '') + (b ? '<td class="n" title="' + esc(per) + '"' + (mg != null && mg < 0 ? ' style="color:#b91c1c"' : '') + '>' + (mg == null ? '—' : wMoney(mg)) + '</td>' : '') + '</tr>'
  }).join('')
  const tot = tonN > 1 ? '<tr class="tot"><td>إجمالي الأطنان</td><td class="n">' + qty(tonQ) + '<em>طن</em></td>' + (m ? '<td class="n">' + (Math.abs(tonQ) > 1e-9 ? wMoney(tonS / tonQ) : '—') + '</td>' : '') + (b ? '<td class="n">' + (Math.abs(tonQ) > 1e-9 ? wMoney((tonS - tonB) / tonQ) : '—') + '</td>' : '') + '</tr>' : ''
  const note = m ? '<div class="dx-note" style="margin:8px 0 0">الأسعار بالـ' + esc(c) + ' قبل الضريبة' + (b ? '، والهامش = البيع − الشراء (بدون ضريبة) على الكمية' : '') + '.</div>' : ''
  return '<div class="dx-card igwk-card" data-igwk="tons">' + dxX('igTons') + '<div class="dx-card-h"><div><h3>الكميات بالطن</h3><small>المباع من ' + dmy(t.range.from) + ' لحد ' + dmy(t.range.to) + '</small></div></div>' + (t.rows.length ? '<table class="igwk-tons"><thead>' + head + '</thead><tbody>' + body + tot + '</tbody></table>' + note : '<div class="igwk-empty">مفيش مبيعات في الفترة دي.</div>') + '</div>'
}
function weekSection(period) {
  let parts = []
  if (!HID.has('igWeekMoney')) { const w = safe(() => weekData(), null); if (w) parts.push(safe(() => weekCard(w), '')) }
  if (!HID.has('igTons')) { const t = safe(() => tonsData(period), null); if (t) parts.push(safe(() => tonsCard(t), '')) }
  parts = parts.filter(Boolean)
  if (!parts.length) return ''
  return '<div class="igwk-row' + (parts.length === 1 ? ' one' : '') + '" id="igWeekRow">' + parts.join('') + '</div>'
}
function insertBeforeNote(html, sec) {
  if (!sec) return html
  const marks = ['<div class="dx-note">المبيعات والتحصيلات', '<div class="dx-card" style="margin-bottom:14px">']
  for (let i = 0; i < marks.length; i++) { const p = html.indexOf(marks[i]); if (p >= 0) return html.slice(0, p) + sec + html.slice(p) }
  const e = html.lastIndexOf('</section>')
  return e >= 0 ? html.slice(0, e) + sec + html.slice(e) : html + sec
}

// ———— ig-v7-dash-suppay: مواعيد سداد الموردين ————
function spPerms() {
  const sc = safe(() => dxScope(), { mode: 'all' })
  if (sc.mode === 'ops') return { any: false }
  const m = okP('money'), c = m && okP('cheques'), d = m && okP('buy') && sc.mode !== 'mine' && safe(() => !!canView('supplierTB'), false)
  return { any: !!(c || d), chq: !!c, debt: !!d, sc }
}
const dayDiff = (a, b) => Math.round((+new Date(b + 'T00:00:00') - +new Date(a + 'T00:00:00')) / 864e5)
function spData() {
  const pm = spPerms()
  if (!pm.any) return null
  const t0 = new Date(); t0.setHours(0, 0, 0, 0)
  const today = dk2(t0), w = new Date(t0.getTime()); w.setDate(w.getDate() + 6)
  const wk = dk2(w), m = new Date(t0.getTime()); m.setDate(m.getDate() + 29)
  const mo = dk2(m)
  const r: any = { pm, today, late: 0, nLate: 0, week: 0, nWeek: 0, month: 0, nMonth: 0, later: 0, nLater: 0, noDate: 0, chq: [], debt: 0, old60: 0, nSup: 0, sup: [] }
  if (pm.chq) {
    (state.treasuryEntries || []).forEach((e) => {
      if (!e || e.method !== 'bank' || e.direction !== 'out') return
      if (DONE_OUT.indexOf(String(e.status || '')) >= 0) return
      const amt = Number(e.amount) || 0
      if (!(amt > 0)) return
      if (!safe(() => entryScopeOk(e), true)) return
      if (pm.sc.mode === 'mine' && String(e.createdBy || '') !== String(pm.sc.no)) return
      const due = String(e.dueDate || '').slice(0, 10), who = String(e.supplier || e.party || '').trim() || '—'
      if (!due) { r.noDate += amt; return }
      const it = { due, who, amt, d: dayDiff(today, due) }
      if (due < today) { r.late += amt; r.nLate++; r.chq.push(it) } else if (due <= wk) { r.week += amt; r.nWeek++; r.chq.push(it) } else if (due <= mo) { r.month += amt; r.nMonth++; r.chq.push(it) } else { r.later += amt; r.nLater++ }
    })
    r.chq.sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : b.amt - a.amt)
  }
  if (pm.debt) {
    const pd = safe(() => pdCompute('suppliers'), null)
    if (pd && pd.rows) {
      pd.rows.forEach((x) => {
        const d = Number(x.debt) || 0
        if (!(d > 4e-3)) return
        const age = x.hasOpen ? 9999 : x.oldest == null ? 0 : +x.oldest
        r.debt += d; r.nSup++
        const b = x.b || []
        r.old60 += (+b[2] || 0) + (+b[3] || 0) + (+b[4] || 0)
        r.sup.push({ name: x.name, debt: d, age })
      })
      r.sup.sort((a, b) => b.age - a.age || b.debt - a.debt)
    } else r.debtNA = true
  }
  return r
}
function spChip(age) { if (age >= 9999) return '<span class="igsp-chip r">من أول المدة</span>'; return '<span class="igsp-chip' + (age > 90 ? ' r' : age > 60 ? ' y' : '') + '">' + age + ' يوم</span>' }
function spCard(r) {
  const pm = r.pm
  let boxes = ''
  if (pm.chq) {
    if (r.late > 4e-3) boxes += '<div class="igsp-box late"><span>شيكات علينا فات ميعادها</span><b>' + wMoney(r.late) + '</b><small>' + r.nLate + ' شيك لسه ما اتصرفش</small></div>'
    boxes += '<div class="igsp-box"><span>شيكات علينا الأسبوع ده</span><b>' + wMoney(r.week) + '</b><small>' + r.nWeek + ' شيك</small></div>'
    boxes += '<div class="igsp-box"><span>شيكات علينا بعدها لحد 30 يوم</span><b>' + wMoney(r.month) + '</b><small>' + r.nMonth + ' شيك' + (r.later > 4e-3 ? ' · وبعد كده ' + wMoney(r.later) : '') + '</small></div>'
  }
  if (pm.debt && !r.debtNA) boxes += '<div class="igsp-box"><span>مديونية موردين من غير شيك</span><b>' + wMoney(r.debt) + '</b><small>' + r.nSup + ' مورد' + (r.old60 > 4e-3 ? ' · أكتر من 60 يوم: ' + wMoney(r.old60) : '') + '</small></div>'
  const cols = []
  if (pm.chq) {
    const list = r.chq.slice(0, 6).map((x) => { const when = x.d < 0 ? '<span class="igsp-chip r">متأخر ' + -x.d + ' يوم</span>' : x.d === 0 ? '<span class="igsp-chip y">النهارده</span>' : '<span class="igsp-chip">بعد ' + x.d + ' يوم</span>'; return '<tr><td class="d">' + dm(x.due) + '</td><td>' + esc(x.who) + '</td><td>' + when + '</td><td class="n"><b>' + wMoney(x.amt) + '</b></td></tr>' }).join('')
    cols.push('<div><h4>الشيكات اللي علينا (لحد 30 يوم)</h4>' + (list ? '<table class="igsp-list"><tbody>' + list + '</tbody></table>' : '<div class="igsp-empty">مفيش شيكات علينا في الـ30 يوم الجايين.</div>') + '</div>')
  }
  if (pm.debt && !r.debtNA) {
    const sl = r.sup.slice(0, 5).map((x) => '<tr><td>' + esc(x.name) + '</td><td>' + spChip(x.age) + '</td><td class="n"><b>' + wMoney(x.debt) + '</b></td></tr>').join('')
    cols.push('<div><h4>أقدم مديونيات الموردين</h4>' + (sl ? '<table class="igsp-list"><tbody>' + sl + '</tbody></table>' : '<div class="igsp-empty">مفيش مستحقات للموردين.</div>') + '</div>')
  }
  const view = (p) => safe(() => !!canView(p), false)
  const links = '<div class="igsp-links">' + (pm.debt && view('supplierTB') ? `<button type="button" onclick="go('supplierPay')">جدول سداد الموردين</button>` : '') + (pm.chq && view('chequeRegister') ? `<button type="button" onclick="go('chequeRegister')">الشيكات</button>` : '') + '</div>'
  const nt = (pm.debt && !r.debtNA ? 'عمر الدين محسوب من تاريخ أقدم فاتورة لسه ما اتدفعتش. ' : '') + (r.noDate > 4e-3 ? 'في شيكات علينا من غير تاريخ استحقاق بمبلغ ' + wMoney(r.noDate) + '.' : '')
  const note = nt ? '<div class="dx-note" style="margin:8px 0 0">' + nt + '</div>' : ''
  return '<div class="dx-card igsp-card" data-igsp="1">' + dxX('igSupPay') + '<div class="dx-card-h"><div><h3>مواعيد سداد الموردين</h3><small>الشيكات اللي كتبناها ولسه ما اتصرفتش، والمستحق للموردين بعمر الدين</small></div></div><div class="igsp-boxes">' + boxes + '</div>' + (cols.length ? '<div class="igsp-cols' + (cols.length === 1 ? ' one' : '') + '">' + cols.join('') + '</div>' : '') + note + links + '</div>'
}
function spSection() {
  if (HID.has('igSupPay')) return ''
  const r = safe(() => spData(), null)
  if (!r) return ''
  return safe(() => '<div id="igSupPayRow">' + spCard(r) + '</div>', '')
}

/** اللوحة كاملة بنفس ترتيب الأغلفة في القديم: الأصل ← tranche1 ← GL ← الأسبوع ← الموردين */
export function viewDashboard(ui: DashUI): string {
  REG = []; HID = ui.hidden; CUST = ui.cust
  // تسجيل كارت «متابعة المشاريع» بعد الـreset (ig-dash-proj-reg-v48) — الكارت نفسه مش بيظهر من غير بيانات المشاريع
  try { if (safe(() => canView('conProjects'), false) && safe(() => dxScope().mode, 'all') !== 'mine') REG.push(['projCard', 'متابعة المشاريع', 'card']) } catch (e) { }
  let h = viewDashboardCore(ui)
  h = patchT1(h)
  h = patchGL(h, ui)
  try { if (h.indexOf('id="igWeekRow"') < 0) h = insertBeforeNote(h, weekSection(ui.period)) } catch (e) { console.warn('igWeekRow', e) }
  try { if (h.indexOf('id="igSupPayRow"') < 0) h = insertBeforeNote(h, spSection()) } catch (e) { console.warn('igSupPay', e) }
  return h
}
/** عنوان الصفحة والتاريخ (dxTopGreeting) */
export function dxTopGreeting(): { title: string; crumb: string } {
  const now = new Date(), hr = now.getHours(), greet = hr < 12 ? 'صباح الخير' : hr < 18 ? 'مساء الخير' : 'مساء النور'
  const u = curU() || {}, nm = u.name || ''
  return { title: greet + (nm ? '، ' + nm : ''), crumb: new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' }).format(now) }
}
