/**
 * نقل حرفي لتظبيطات الموبايل (≤700px) اللي البرنامج القديم بيعملها وقت العرض على الهيدر:
 *  - fixTopbar  (ig-mob-fix55-js): ارتفاع الهيدر 48 وحشوه 4/10 وزرار القائمة 36
 *  - tbNew      (ig-merge66): زرار "+" ذهبي 36×36 جنب زرار الحساب
 *  - fitName    (ig-merge66): اسم الشركة كامل في القائمة — يصغّر الخط خطوة خطوة قبل ما يتقص
 * القديم بيكتبها inline بـ !important، فبنعمل نفس الحاجة بالظبط علشان الشكل يطابق.
 */
const isMob = () => window.innerWidth <= 700
function igSet(e: HTMLElement | null, p: string, v: string) {
  if (!e || !e.style) return
  const s = e.style
  if (s.getPropertyValue(p) === v && s.getPropertyPriority(p) === 'important') return
  s.setProperty(p, v, 'important')
}
const all = (sel: string, root: ParentNode = document) => Array.prototype.slice.call(root.querySelectorAll(sel)) as HTMLElement[]

function fixTopbar() {
  all('.topbar').forEach(t => { igSet(t, 'box-sizing', 'border-box'); igSet(t, 'height', '48px'); igSet(t, 'min-height', '48px'); igSet(t, 'padding', '4px 10px') })
  all('.topbar .sidebar-toggle').forEach(b => { igSet(b, 'width', '36px'); igSet(b, 'height', '36px') })
}
function tbNew() {
  const b = document.getElementById('tbNew'); if (!b) return
  const u = document.querySelector('main .topbar .user') || document.querySelector('.topbar .user')
  if (u && u.parentElement === b.parentElement && b.nextElementSibling !== u) u.parentElement!.insertBefore(b, u)
  const S = (p: string, v: string) => igSet(b, p, v)
  S('display', 'inline-flex'); S('align-items', 'center'); S('justify-content', 'center'); S('width', '36px'); S('height', '36px'); S('min-width', '0'); S('min-height', '0'); S('max-width', '36px'); S('padding', '0'); S('border', '0'); S('border-radius', '10px'); S('background', '#E6B325'); S('color', '#1a1200'); S('flex', 'none')
  const sp = b.querySelector('span') as HTMLElement | null; if (sp) igSet(sp, 'display', 'none')
  const bd = b.querySelector('b') as HTMLElement | null; if (bd) { igSet(bd, 'font-size', '22px'); igSet(bd, 'line-height', '1'); igSet(bd, 'font-weight', '700') }
}
let cv: HTMLCanvasElement | null = null
function tw(el: HTMLElement, txt: string, fs: number) {
  const cs = getComputedStyle(el); cv = cv || document.createElement('canvas')
  const x = cv.getContext('2d')!; x.font = (cs.fontWeight || '400') + ' ' + fs + 'px ' + (cs.fontFamily || 'sans-serif')
  return x.measureText(txt || '').width
}
function fitName() {
  const tb = (document.querySelector('main .topbar') || document.querySelector('.topbar')) as HTMLElement | null; if (!tb) return
  const sel = tb.querySelector('select') as HTMLSelectElement | null; if (!sel) return
  const txt = (sel.options[sel.selectedIndex] || { text: '' }).text || ''; if (!txt) return
  tb.classList.remove('ig-fit34'); igSet(tb, 'gap', '4px')
  igSet(sel, 'max-width', 'none'); igSet(sel, 'width', '100%'); igSet(sel, 'flex', '1 1 auto'); igSet(sel, 'min-width', '0'); igSet(sel, 'padding-left', '26px'); igSet(sel, 'padding-right', '6px')
  const base = 11; igSet(sel, 'font-size', base + 'px')
  const usable = () => { const c = getComputedStyle(sel); return sel.clientWidth - parseFloat(c.paddingLeft || '0') - parseFloat(c.paddingRight || '0') }
  const box = usable(); if (tw(sel, txt, base) <= box) return
  const steps = [base - 0.5, base - 1, base - 1.5, base - 2]
  for (const s of steps) { igSet(sel, 'font-size', s + 'px'); if (tw(sel, txt, s) <= box) return }
  tb.classList.add('ig-fit34'); igSet(tb, 'gap', '3px')
  const box2 = usable()
  for (const s of steps) { igSet(sel, 'font-size', s + 'px'); if (tw(sel, txt, s) <= box2) return }
}
/** الكتابة بتاعة القديم بتبقى في الموبايل بس؛ لما الشاشة تكبر بنشيل اللي كتبناه */
const TOUCHED = ['.topbar', '.topbar .sidebar-toggle', '#tbNew', '#tbNew span', '#tbNew b', '.topbar select']
function clear() {
  TOUCHED.forEach(sel => all(sel).forEach(e => { if (e.dataset.igrMob) { e.removeAttribute('style'); delete e.dataset.igrMob } }))
}
export function runMobileShell() {
  if (!isMob()) { clear(); return }
  try { tbNew() } catch { /* ignore */ }
  try { fitName() } catch { /* ignore */ }
  TOUCHED.forEach(sel => all(sel).forEach(e => { e.dataset.igrMob = '1' }))
}
/** نفس جدولة القديم: بعد أي تغيير في الصفحة، ومع تغيير المقاس، وبعد الضغط */
export function bootMobileShell() {
  let t = 0
  const sched = () => { clearTimeout(t); t = window.setTimeout(runMobileShell, 120) }
  const mo = new MutationObserver(sched); mo.observe(document.body, { childList: true, subtree: true })
  const ck = () => { [120, 400, 900].forEach(d => setTimeout(runMobileShell, d)) }
  window.addEventListener('resize', sched); document.addEventListener('click', ck, true)
  runMobileShell(); const t1 = setTimeout(runMobileShell, 500), t2 = setTimeout(runMobileShell, 1500)
  return () => { mo.disconnect(); window.removeEventListener('resize', sched); document.removeEventListener('click', ck, true); clearTimeout(t); clearTimeout(t1); clearTimeout(t2) }
}
