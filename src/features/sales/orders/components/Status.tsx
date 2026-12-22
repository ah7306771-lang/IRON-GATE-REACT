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
