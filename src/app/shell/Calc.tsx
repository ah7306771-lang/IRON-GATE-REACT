import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import './calc.css'
import { SVG } from './nav'

/** الآلة الحاسبة العائمة — نفس منطق وشكل حاسبة البرنامج القديم */
const SYM: Record<string, string> = { '+': '+', '-': '−', '*': '×', '/': '÷' }
const AR = '٠١٢٣٤٥٦٧٨٩'
const SK = 'igr_calc'
const ns = (n: number) => { if (!isFinite(n)) return null; const t = parseFloat(Number(n).toPrecision(15)); let s = String(t); if (/e/i.test(s)) s = t.toExponential(); return s }
const show = (s0: string) => { let s = String(s0); if (/e/i.test(s)) return s.replace(/\d/g, d => AR[+d]); const neg = s[0] === '-'; if (neg) s = s.slice(1); let [i, f] = s.split('.'); i = i.replace(/\B(?=(\d{3})+(?!\d))/g, ','); return (neg ? '-' : '') + (i + (f !== undefined ? '٫' + f : '')).replace(/\d/g, d => AR[+d]) }
const calc = (a: number, b: number, o: string) => (o === '+' ? a + b : o === '-' ? a - b : o === '*' ? a * b : b === 0 ? NaN : a / b)

interface St { cur: string; acc: number | null; op: string | null; expr: string; fresh: boolean; mem: number; err: string }
const init = (): St => { try { const o = JSON.parse(sessionStorage.getItem(SK) || 'null'); if (o) return { ...o, err: '' } } catch { /* */ } return { cur: '0', acc: null, op: null, expr: '', fresh: false, mem: 0, err: '' } }

function step(s0: St, a: string): St {
  const s = { ...s0 }
  const setErr = (m: string) => { s.err = m; s.cur = '0'; s.acc = null; s.op = null; s.expr = ''; s.fresh = true }
  if (s.err && !['c', 'ce'].includes(a)) s.err = ''
  if (a[0] === 'd' || a === '.') {
    if (s.fresh) { s.cur = '0'; s.fresh = false }
    if (a === '.') { if (!s.cur.includes('.')) s.cur += '.' } else if (s.cur === '0') s.cur = a.slice(1); else if (s.cur.replace(/[-.]/g, '').length < 16) s.cur += a.slice(1)
  } else if (['+', '-', '*', '/'].includes(a)) {
    if (s.op && !s.fresh) { const r = calc(s.acc as number, parseFloat(s.cur), s.op); if (!isFinite(r)) { setErr('لا يمكن القسمة على صفر'); return s } s.acc = r; s.cur = ns(r)! } else s.acc = parseFloat(s.cur)
    s.op = a; s.expr = ns(s.acc as number) + ' ' + SYM[a]; s.fresh = true
  } else if (a === 'eq') {
    if (s.op) { const b = parseFloat(s.cur), r = calc(s.acc as number, b, s.op); s.expr = ns(s.acc as number) + ' ' + SYM[s.op] + ' ' + ns(b) + ' ='; if (!isFinite(r)) { setErr('لا يمكن القسمة على صفر'); return s } s.cur = ns(r)!; s.op = null; s.acc = null } else s.expr = ns(parseFloat(s.cur)) + ' ='
    s.fresh = true
  } else if (a === 'pct') { s.cur = s.op ? ns((s.acc as number) * parseFloat(s.cur) / 100)! : '0'; s.fresh = true }
  else if (a === 'inv') { const v = parseFloat(s.cur); if (v === 0) setErr('لا يمكن القسمة على صفر'); else { s.expr = '1/(' + ns(v) + ')'; s.cur = ns(1 / v)!; s.fresh = true } }
  else if (a === 'sq') { const v = parseFloat(s.cur); s.expr = 'sqr(' + ns(v) + ')'; s.cur = ns(v * v) || '0'; s.fresh = true }
  else if (a === 'rt') { const v = parseFloat(s.cur); if (v < 0) setErr('إدخال غير صالح'); else { s.expr = '√(' + ns(v) + ')'; s.cur = ns(Math.sqrt(v))!; s.fresh = true } }
  else if (a === 'neg') { if (s.cur !== '0') s.cur = s.cur[0] === '-' ? s.cur.slice(1) : '-' + s.cur }
  else if (a === 'bk') { if (!s.fresh) { s.cur = s.cur.slice(0, -1); if (s.cur === '' || s.cur === '-') s.cur = '0' } }
  else if (a === 'ce') { s.err = ''; s.cur = '0'; s.fresh = false }
  else if (a === 'c') { s.err = ''; s.cur = '0'; s.acc = null; s.op = null; s.expr = ''; s.fresh = false }
  else if (a === 'mc') s.mem = 0
  else if (a === 'mr') { s.cur = ns(s.mem)!; s.fresh = true }
  else if (a === 'm+') { s.mem += parseFloat(s.cur) || 0; s.fresh = true }
  else if (a === 'm-') { s.mem -= parseFloat(s.cur) || 0; s.fresh = true }
  else if (a === 'ms') { s.mem = parseFloat(s.cur) || 0; s.fresh = true }
  if (s.cur === null || s.cur === 'NaN') setErr('إدخال غير صالح')
  return s
}

const KEYS: [string, string, string?][] = [['%', 'pct'], ['CE', 'ce'], ['C', 'c'], ['⌫', 'bk'], ['¹⁄ₓ', 'inv'], ['x²', 'sq'], ['²√x', 'rt'], ['÷', '/'], [AR[7], 'd7', 'n'], [AR[8], 'd8', 'n'], [AR[9], 'd9', 'n'], ['×', '*'], [AR[4], 'd4', 'n'], [AR[5], 'd5', 'n'], [AR[6], 'd6', 'n'], ['−', '-'], [AR[1], 'd1', 'n'], [AR[2], 'd2', 'n'], [AR[3], 'd3', 'n'], ['+', '+'], ['+/−', 'neg', 'n'], [AR[0], 'd0', 'n'], ['٫', '.', 'n'], ['=', 'eq', 'eq']]

export function Calc({ onClose }: { onClose: () => void }) {
  const [s, setS] = useState<St>(init)
  const [note, setNote] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const act = (a: string) => { if (a === 'close') { onClose(); return } setS(p => step(p, a)) }
  useEffect(() => { try { const { err, ...rest } = s; sessionStorage.setItem(SK, JSON.stringify(rest)) } catch { /* */ } }, [s])
  useLayoutEffect(() => {
    const r = root.current!; const w = r.offsetWidth || 320, h = r.offsetHeight || 500
    r.style.left = Math.max(8, Math.min(86, innerWidth - w - 8)) + 'px'; r.style.top = Math.max(8, innerHeight - h - 130) + 'px'; r.focus()
  }, [])
  const drag = useRef<{ dx: number; dy: number } | null>(null)
  const t = s.err || show(s.cur)
  const fs = s.err ? 20 : t.length > 16 ? 24 : t.length > 12 ? 32 : t.length > 9 ? 38 : 44
  return (
    <div id="igCalc" className="on" ref={root} tabIndex={-1} role="dialog" aria-label="الآلة الحاسبة"
      onKeyDown={e => {
        e.stopPropagation(); const k = e.key; let a: string | null = null
        if (/^[0-9]$/.test(k)) a = 'd' + k; else if (k === '.' || k === ',' || k === '٫') a = '.'; else if (['+', '-', '*', '/'].includes(k)) a = k; else if (k === 'Enter' || k === '=') a = 'eq'; else if (k === 'Backspace') a = 'bk'; else if (k === 'Escape') a = 'close'; else if (k === 'Delete') a = 'ce'; else if (k === '%') a = 'pct'; else if (/^[٠-٩]$/.test(k)) a = 'd' + AR.indexOf(k)
        if (a) { e.preventDefault(); act(a) }
      }}>
      <div className="cl-bar" id="igCalcBar"
        onPointerDown={e => { if ((e.target as HTMLElement).closest('.cl-x')) return; const r = root.current!.getBoundingClientRect(); drag.current = { dx: e.clientX - r.left, dy: e.clientY - r.top }; e.currentTarget.setPointerCapture(e.pointerId) }}
        onPointerMove={e => { const d = drag.current, r = root.current!; if (!d) return; r.style.left = Math.min(Math.max(0, e.clientX - d.dx), innerWidth - r.offsetWidth) + 'px'; r.style.top = Math.min(Math.max(0, e.clientY - d.dy), innerHeight - 60) + 'px' }}
        onPointerUp={() => { drag.current = null }}>
        <b><span style={{ display: 'inline-flex', width: 16, height: 16 }} dangerouslySetInnerHTML={{ __html: SVG.calc }} /><span>الحاسبة</span></b>
        <button type="button" className="cl-x" onClick={onClose} aria-label="إغلاق">✕</button>
      </div>
      <div className="cl-head">قياسي</div>
      <div className="cl-expr" id="igClExpr">{s.expr.replace(/[\d.]+/g, m => show(m))}</div>
      <div className="cl-disp" id="igClDisp" title="اضغط لنسخ النتيجة" style={{ fontSize: fs }} onClick={() => { try { navigator.clipboard.writeText(s.cur); setNote('تم نسخ ' + show(s.cur)); setTimeout(() => setNote(''), 1400) } catch { /* */ } }}>{t}</div>
      <div className="cl-mem">
        <button type="button" disabled={!s.mem} onClick={() => act('mc')}>MC</button><button type="button" disabled={!s.mem} onClick={() => act('mr')}>MR</button>
        <button type="button" onClick={() => act('m+')}>M+</button><button type="button" onClick={() => act('m-')}>M−</button><button type="button" onClick={() => act('ms')}>MS</button>
        <button type="button" disabled id="igClMv" style={{ visibility: s.mem ? 'visible' : 'hidden' }}>M</button>
      </div>
      <div className="cl-keys">{KEYS.map(([l, a, c]) => <button key={a} type="button" data-a={a} className={c} onClick={() => act(a)}>{l}</button>)}</div>
      <div className="cl-note" id="igClNote">{note}</div>
    </div>
  )
}
