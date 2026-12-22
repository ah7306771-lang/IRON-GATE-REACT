import { SaleOrder } from '../../../../lib/legacy/store'
import { Badge, cx } from '../../../../ui'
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
const IC: Record<string, string> = { q: '📋', o: '🧾', a: '☑️', s: '📦', i: '🧮', c: '💵' }
export function PipeMini({ steps, sm }: { steps: PipeStep[]; sm?: boolean }) {
  const cur = pipeCur(steps)
  return (
    <span className={cx('inline-flex', sm ? 'gap-px' : 'gap-0.5')} aria-label="دورة الصفقة">
      {steps.map((s, i) => {
        const st = s.blocked ? 'blocked' : s.done ? 'done' : i === cur ? 'current' : ''
        return (
          <span key={s.k} title={s.t + (s.done ? ' ✓' : ' — لم تُنفَّذ بعد')}
            className={cx('grid place-items-center rounded-full border', sm ? 'h-5 w-5 text-[10px]' : 'h-6 w-6 text-[11px]',
              st === 'done' && 'border-ok bg-ok-bg', st === 'current' && 'border-gold-border bg-gold-soft', st === 'blocked' && 'border-bad bg-bad-bg', !st && 'border-line bg-white opacity-50')}>{IC[s.k]}</span>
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
            <span aria-hidden>{IC[s.k]}</span>
            <span className="min-w-0"><span className="block truncate font-semibold">{s.t}</span>{s.sub && <span className="block truncate text-[10px] text-ink-soft">{s.sub}</span>}</span>
          </li>
        )
      })}
    </ol>
  )
}
