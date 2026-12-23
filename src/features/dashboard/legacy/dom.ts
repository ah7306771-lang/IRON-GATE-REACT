// تشطيب الـHTML بنفس السكريبتات العامة في البرنامج القديم: أيقونات الإيموجي (igEmojiSweep)، مقابض الأعمدة (col-rs)،
// tabindex للصفوف القابلة للضغط، وتحويل أوامر onclick لـ data-go / data-dx عشان React يتعامل معاها.
// وبعد الرسم: igSkin (igx-b) على الأزرار بنفس شروط القياس.
import { IG_EMOJI_SVG, igIco } from './icons'
import { pathFor } from '../../../app/shell/nav'

const KEYS = Object.keys(IG_EMOJI_SVG).filter(k => k.length > 0).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
const RE = new RegExp('(' + KEYS.join('|') + ')\uFE0F?', 'u')
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'OPTION', 'SVG', 'TITLE', 'INPUT', 'CODE', 'PRE'])

function sweep(root: Element) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      if (!n.nodeValue || !RE.test(n.nodeValue)) return NodeFilter.FILTER_REJECT
      for (let p = n.parentNode; p && p !== root.parentNode; p = p.parentNode) if (p.nodeType === 1 && SKIP.has((p as Element).tagName.toUpperCase())) return NodeFilter.FILTER_REJECT
      return NodeFilter.FILTER_ACCEPT
    },
  })
  const list: Text[] = []; let n: Node | null
  while ((n = w.nextNode())) list.push(n as Text)
  const G = new RegExp(RE.source, 'gu')
  list.forEach(t => {
    const html = (t.nodeValue || '').split(G).map((part, i) => i % 2 ? igIco(part) : part.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' } as any)[c])).join('')
    const sp = document.createElement('span'); sp.innerHTML = html
    t.replaceWith(...Array.from(sp.childNodes))
  })
}

/** أمر onclick في القالب القديم ← مسار في التطبيق الجديد (أو null لو مش تنقّل) */
export function goPath(js: string): string | null {
  const s = String(js || '')
  let tab = ''
  const tm = s.match(/\b(?:currentTab|inventoryTab|faTab)\s*=\s*'([^']*)'/); if (tm) tab = tm[1]
  let m = s.match(/\btxGo\('([^']+)'(?:\s*,\s*'([^']*)')?/); if (m) return pathFor({ id: m[1], tab: m[2] || '' })
  m = s.match(/\bfaSetTab\('([^']+)'\)/); if (m) return pathFor({ id: 'fixedAssets', tab: m[1] })
  m = s.match(/\bglNavTab\('([^']+)'\)/); if (m) return pathFor({ id: 'gl', tab: m[1] })
  m = s.match(/\b(?:go|dxPulseGoto)\('([^']+)'/); if (m) return pathFor({ id: m[1], tab })
  return null
}
function dxAct(js: string): [string, string?] | null {
  const s = String(js || '')
  let m = s.match(/dxSetPeriod\('([^']+)'\)/); if (m) return ['period', m[1]]
  if (/dxHide\(/.test(s)) return ['hide']
  if (/dxToggleCust\(/.test(s)) return ['cust']
  if (/dxPrint\(/.test(s)) return ['print']
  if (/dxPdf\(/.test(s)) return ['pdf']
  if (/dxRefresh\(|dxLoadCustodyAlerts\(|adTrRefresh\(/.test(s)) return ['refresh']
  if (/dxShowAll\(/.test(s)) return ['showall']
  m = s.match(/dxToggleCard\(/); if (m) return ['toggle']
  return null
}

/** نفس اللي كانت السكريبتات العامة بتعمله في الـDOM بعد الرسم — بيرجع HTML جاهز */
export function decorate(html: string): string {
  const tpl = document.createElement('template'); tpl.innerHTML = html
  const root = document.createElement('div'); root.appendChild(tpl.content)
  // زرار «عرض PDF» بياخد igx-bp قبل تحويل الإيموجي
  root.querySelectorAll('button').forEach(b => { if ((b.textContent || '').trim() === '👁 عرض PDF') b.classList.add('igx-bp') })
  sweep(root)
  // مقابض تغيير عرض الأعمدة (الشكل بس)
  root.querySelectorAll('table').forEach(t => {
    const hr = t.tHead && Array.from(t.tHead.rows).find(r => r.cells.length > 0)
    if (!hr) return
    const ths = Array.from(hr.cells)
    if (ths.length < 2 || ths.some(c => c.colSpan !== 1)) return
    ths.forEach(th => { const h = document.createElement('span'); h.className = 'col-rs'; h.title = 'اسحب لتكبير/تصغير العمود · دبل كليك للرجوع للأصل'; th.appendChild(h) })
  })
  root.querySelectorAll('tr[onclick]').forEach(tr => { if (!tr.hasAttribute('tabindex')) tr.setAttribute('tabindex', '0') })
  root.querySelectorAll('.dx-x').forEach(x => { if (!x.hasAttribute('aria-label')) x.setAttribute('aria-label', x.getAttribute('title') || 'إخفاء هذا الكارت') })
  // onclick / onchange ← data-dx أو data-go
  root.querySelectorAll('[onclick],[onchange]').forEach(el => {
    const js = el.getAttribute('onclick') || el.getAttribute('onchange') || ''
    el.removeAttribute('onclick'); el.removeAttribute('onchange')
    const a = dxAct(js)
    if (a) { el.setAttribute('data-dx', a[0]); if (a[1]) el.setAttribute('data-k', a[1]); return }
    const p = goPath(js)
    if (p) el.setAttribute('data-go', p)
  })
  return root.innerHTML
}

// ———— igSkin: أزرار igx-b (نفس tag()/grp() في القديم) ————
const EXC = '.ap-bar,#mainSidebar,#nav,#mobileTabs,.topbar,.tabs,.pi-nav,[role="tab"],.ig-dp,.ms-dd,.ms-panel,.gl-screen-tabs,.tbf-seg,.gltb-seg,.glra-seg,.trb-chip,.tbf-xl,.tbf-vw,.si-chipbtn,.si-arrow,.th-fbtn,.cf-clear,.icon-btn,.igx-bp,.igx-bx,.igx-b,.sup-qbar,.sup-qchip,.md-acc-pop,.md-acc-item,.igap-res,.igap-item,.br-att,.fah-it'
const L = /[A-Za-z\u0600-\u06FF]/
function tag(b: HTMLButtonElement) {
  if (!L.test(b.textContent || '')) return
  if (b.matches(EXC) || b.closest(EXC)) return
  if (b.getAttribute('aria-pressed') === 'true' || b.classList.contains('on') || b.classList.contains('active') || b.classList.contains('sel')) return
  if (b.closest('th') || b.querySelector('div,p,h1,h2,h3,h4,img,svg:not(.ig-ic)')) return
  if (b.offsetHeight > 60) return
  const c = b.className
  b.classList.add('igx-b', /danger|del|reject/.test(c) ? 'igx-br' : /ghost|secondary|alt/.test(c) ? 'igx-bn' : 'igx-bg')
  if (b.closest('td')) b.classList.add('igx-flat')
  else if (b.classList.contains('sm') || b.closest('.si-bar,.sales-inst-head,.os-head,.vcl-head,.page-head,.modal .mfoot,.ig-dlg-f')) b.classList.add('igx-mini')
}
export function skin(root: HTMLElement) {
  root.querySelectorAll('button').forEach(b => { try { tag(b as HTMLButtonElement) } catch { } })
  const parents = new Set<Element>()
  root.querySelectorAll('button.igx-bg:not(.igx-flat)').forEach(b => { if (b.parentElement) parents.add(b.parentElement) })
  parents.forEach(p => {
    const bs = Array.from(p.children).filter(x => x.tagName === 'BUTTON' && x.classList.contains('igx-bg')) as HTMLElement[]
    if (bs.length < 3) return
    const keep = bs.find(x => x.classList.contains('primary')) || bs[0]
    bs.forEach(x => { if (x !== keep) { x.classList.remove('igx-bg'); x.classList.add('igx-bn') } })
  })
}
