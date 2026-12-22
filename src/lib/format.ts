// أدوات عامة منقولة حرفيًا من البرنامج القديم (ملف 26)
export const EPS = Number.EPSILON
/** igR2: تقريب لخانتين بنفس طريقة البرنامج القديم */
export function r2(v: number): number {
  const n = +v; if (!isFinite(n)) return 0
  return Math.round((n + (n < 0 ? -EPS : EPS)) * 100) / 100
}
export const fmt = (n: unknown, d = 2) =>
  Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
export const nf = fmt
export const soPriceNum = (v: unknown) => parseFloat(String(v ?? '').replace(',', '.')) || 0
export const uomRound = (v: number, d: number) => { const m = Math.pow(10, d); return Math.round(v * m) / m }

/** soKey / supOrderNumberKey: مفتاح مقارنة رقم الأمر */
export function soKey(v: unknown): string {
  return String(v ?? '').replace(/[\u200e\u200f\u202a-\u202e]/g, '').trim().replace(/\s+/g, ' ').toLowerCase()
}
export function escapeHtml(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))
}
/** yyyy-mm-dd → dd/mm/yyyy */
export const dmy = (iso: unknown) => (String(iso || '')).slice(0, 10).split('-').reverse().join('/')
/** dd/mm/yyyy (أو d/m/yy) → yyyy-mm-dd ، يرجع "" لو التاريخ غلط */
export function parseDmy(txt: string): string {
  const t = String(txt || '').trim().replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[.\-\s]+/g, '/')
  const m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/)
  if (!m) return ''
  let [_, d, mo, y] = m; let yy = +y; if (y.length === 2) yy = 2000 + yy
  const dd = +d, mm = +mo
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31 || yy < 1900 || yy > 2200) return ''
  const dt = new Date(Date.UTC(yy, mm - 1, dd))
  if (dt.getUTCMonth() !== mm - 1) return ''
  return `${yy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`
}
export const todayIso = () => {
  const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const clone = <T,>(o: T): T => JSON.parse(JSON.stringify(o))
export const rid = (p: string) => p + Math.random().toString(36).slice(2, 8)

/** invArabicWords: المبلغ بالحروف — منقول حرفيًا */
export function invArabicWords(n0: number): string {
  let n = Math.round((+n0 || 0) * 100) / 100; if (n === 0) return 'صفر جنيه'
  const neg = n < 0; if (neg) n = -n
  const egp = Math.floor(n); const pt = Math.round((n - egp) * 100)
  const ones = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر']
  const tens = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون']
  const hund = ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة']
  function below1000(x: number) {
    const out: string[] = []; const h = Math.floor(x / 100), r = x % 100
    if (h) out.push(hund[h])
    if (r < 20) { if (r) out.push(ones[r]) } else { const o = r % 10, t = Math.floor(r / 10); if (o && t) out.push(ones[o] + ' و' + tens[t]); else if (o) out.push(ones[o]); else out.push(tens[t]) }
    return out.join(' و')
  }
  function sayGroups(num: number) {
    if (num === 0) return ''
    const parts: string[] = []; let i = 0
    while (num > 0) {
      const g = num % 1e3
      if (g) {
        let txt = below1000(g)
        if (i === 1 && g === 1) txt = 'ألف'; else if (i === 1 && g === 2) txt = 'ألفان'; else if (i === 1 && g >= 3 && g <= 10) txt = below1000(g) + ' آلاف'; else if (i === 1) txt = txt + ' ألف'
        else if (i === 2 && g === 1) txt = 'مليون'; else if (i === 2 && g === 2) txt = 'مليونان'; else if (i === 2 && g >= 3 && g <= 10) txt = below1000(g) + ' ملايين'; else if (i === 2) txt = txt + ' مليون'
        else if (i === 3 && g === 1) txt = 'مليار'; else if (i === 3 && g === 2) txt = 'ملياران'; else if (i === 3 && g >= 3 && g <= 10) txt = below1000(g) + ' مليارات'; else if (i === 3) txt = txt + ' مليار'
        parts.unshift(txt)
      }
      num = Math.floor(num / 1e3); i++
    }
    return parts.join(' و')
  }
  let out = (neg ? 'سالب ' : '') + 'فقط ' + sayGroups(egp) + ' جنيه مصري'
  if (pt > 0) out += ' و' + below1000(pt) + ' قرشاً'
  out += ' لا غير'
  return out
}
