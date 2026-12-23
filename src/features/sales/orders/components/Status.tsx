import { SaleOrder } from '../../../../lib/legacy/store'
import { Badge, cx } from '../../../../ui'
import { IQuote, IReceipt, IAppr, ITruck, IInv, ICoin } from '../../../../ui/icons'
import { APPR_L, apprCells, apprTone, listStatus, PipeStep, pipeCur } from '../model'

export function StatusBadge({ o }: { o: SaleOrder }) { return <Badge tone={o.closed ? 'warn' : 'ok'}>{listStatus(o)}</Badge> }

export function ApprBadges({ o, labels }: { o: SaleOrder; labels?: boolean }) {
  const c = apprCells(o)
  const one = (l: string, v?: string) => (
    <span className="inline-flex items-center gap-1">{labels && <span className="text-[11px] text-ink-mute">{l}</span>}{v ? <Badge tone={apprTone(v)}>{APPR_L[v] || v}</Badge> : <span className="text-ink-mute">—</span>}</span>
  )
  return <>{one('اعتماد المبيعات', c?.sales)}{one('اعتماد الحسابات', c?.acct)}</>
}

// gzPipeMini — نفس الخطوات الست ونفس الترتيب
const IC: Record<string, (p: { s?: number }) => JSX.Element> = { q: IQuote, o: IReceipt, a: IAppr, s: ITruck, i: IInv, c: ICoin }
const Ic = ({ k, s }: { k: string; s: number }) => { const C = IC[k]; return C ? <C s={s} /> : null }
export function PipeMini({ steps, sm }: { steps: PipeStep[]; sm?: boolean }) {
  const cur = pipeCur(steps)
  return (
    <span className={cx('inline-flex', sm ? 'gap-px' : 'gap-0.5')} aria-label="دورة الصفقة">
      {steps.map((s, i) => {
        const st = s.blocked ? 'blocked' : s.done ? 'done' : i === cur ? 'current' : ''
        return (
          <span key={s.k} title={s.t + (s.done ? ' ✓' : ' — لم تُنفَّذ بعد')}
            className={cx('grid place-items-center rounded-full border', sm ? 'h-5 w-5' : 'h-6 w-6',
              st === 'done' && 'border-[#1f9d60] bg-[#1f9d60] text-white', st === 'current' && 'border-[#d4a62a] bg-[#f6e3a7] text-[#8a5a00]', st === 'blocked' && 'border-[#e57373] bg-[#fdeceb] text-[#b42318]', !st && 'border-[#d7dde8] bg-[#f4f6fa] text-[#9aa3b2]')}><Ic k={s.k} s={sm ? 11 : 13} /></span>
        )
      })}
    </span>
  )
}

export function PipeFull({ steps }: { steps: PipeStep[] }) {
  const cur = pipeCur(steps)
  return (
    <ol className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
      {steps.map((s, i) => {
        const st = s.blocked ? 'blocked' : s.done ? 'done' : i === cur ? 'current' : ''
        return (
          <li key={s.k} className={cx('flex min-w-0 items-center gap-1.5 rounded-card border px-2 py-1.5 text-xs',
            st === 'done' && 'border-ok/40 bg-ok-bg', st === 'current' && 'border-gold-border bg-gold-soft', st === 'blocked' && 'border-bad/40 bg-bad-bg', !st && 'border-line bg-white text-ink-mute')}>
            <span aria-hidden><Ic k={s.k} s={14} /></span>
            <span className="min-w-0"><span className="block truncate font-semibold">{s.t}</span>{s.sub && <span className="block truncate text-[10px] text-ink-soft">{s.sub}</span>}</span>
          </li>
        )
      })}
    </ol>
  )
}

// gzPipeMini بشكل القديم بالظبط (دواير 17px وأيقونات القديم) — لعمود «الدورة» في قايمة الكمبيوتر
const LP: Record<string, string> = {
  q: '<rect x="5" y="4" width="14" height="17" rx="2"></rect><path d="M9 4h6v3H9zM8 12h8M8 16h8"></path>',
  o: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"></path><path d="M9 8h6M9 12h6"></path>',
  a: '<rect x="4" y="4" width="16" height="16" rx="3"></rect><path d="M8 12l3 3 5-6"></path>',
  s: '<path d="M3 8l9-5 9 5v9l-9 5-9-5z"></path><path d="M3 8l9 5 9-5M12 13v9"></path>',
  i: '<rect x="4" y="3" width="16" height="18" rx="2"></rect><path d="M8 7h8M8 12h2M12 12h2M8 16h2M12 16h2M16 12v4"></path>',
  c: '<rect x="3" y="7" width="18" height="10" rx="1"></rect><circle cx="12" cy="12" r="2.500"></circle>',
}
export function PipeLegacy({ steps }: { steps: PipeStep[] }) {
  const cur = pipeCur(steps)
  return (
    <span className="gz-pipe-mini" aria-label="دورة الصفقة">
      {steps.map((s, i) => (
        <span key={s.k} className={'gz-pm ' + (s.blocked ? 'blocked' : s.done ? 'done' : i === cur ? 'current' : '')} title={s.t + (s.done ? ' ✓' : ' — لم تُنفَّذ بعد')}>
          <svg className="ig-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: LP[s.k] || '' }} />
        </span>
      ))}
    </span>
  )
}
