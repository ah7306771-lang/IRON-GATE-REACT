import { useEffect, useRef, useState } from 'react'
import { Button } from '../../../../ui'

/** طباعة البرنامج القديم نفسها (نفس HTML وCSS) جوه iframe، متصغّرة على عرض الشاشة، وزرار طباعة */
export function PrintOverlay({ html, title, onClose }: { html: string; title: string; onClose: () => void }) {
  const fr = useRef<HTMLIFrameElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const [h, setH] = useState(1123)
  const [sc, setSc] = useState(1)
  useEffect(() => {
    const fit = () => { const w = (body.current?.clientWidth || window.innerWidth) - 16; setSc(Math.min(1, w / 794)) }
    fit(); window.addEventListener('resize', fit)
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', esc)
    return () => { window.removeEventListener('resize', fit); window.removeEventListener('keydown', esc) }
  }, [onClose])
  const measure = () => {
    const d = fr.current?.contentDocument; if (!d) return
    const m = () => setH(Math.max(400, d.documentElement.scrollHeight))
    m(); try { (d as any).fonts?.ready.then(m) } catch { }
    setTimeout(m, 400)
  }
  const doPrint = () => { const w = fr.current?.contentWindow; if (w) { w.focus(); w.print() } }
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-page" role="dialog" aria-modal="true" aria-label={title}>
      <div className="flex h-14 shrink-0 items-center gap-2 bg-navy px-3 text-white">
        <Button variant="plain" className="text-white hover:bg-white/10" onClick={onClose} aria-label="رجوع">→ رجوع</Button>
        <div className="min-w-0 flex-1 truncate text-sm font-bold">{title}</div>
        <Button variant="gold" onClick={doPrint}>🖨 طباعة</Button>
      </div>
      <div className="flex-1 overflow-auto p-2" ref={body}>
        <div className="mx-auto bg-white shadow" style={{ width: 794 * sc, height: h * sc }}>
          <div style={{ width: 794, transform: `scale(${sc})`, transformOrigin: 'top right' }}>
            <iframe ref={fr} title={title} srcDoc={html} className="block w-[794px] border-0" style={{ height: h }} onLoad={measure} />
          </div>
        </div>
      </div>
    </div>
  )
}
