import React from 'react'

const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ')

type BtnVariant = 'gold' | 'navy' | 'ghost' | 'plain'
export function Button({ variant = 'ghost', className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant }) {
  const v: Record<BtnVariant, string> = {
    gold: 'bg-gold border-gold-border text-ink hover:brightness-95',
    navy: 'bg-navy border-navy text-white hover:bg-navy-700',
    ghost: 'bg-white border-line text-navy hover:bg-navy-50',
    plain: 'bg-transparent border-transparent text-navy hover:bg-navy-50',
  }
  return <button type="button" {...p} className={cx('inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-card border px-3 text-sm font-semibold transition disabled:opacity-50', v[variant], className)} />
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...p }, ref) {
  return <input ref={ref} {...p} className={cx('h-10 w-full min-w-0 rounded-card border border-line bg-white px-3 text-sm outline-none focus:border-gold-border focus:ring-2 focus:ring-gold/40', className)} />
})
export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, ...p }, ref) {
  return <select ref={ref} {...p} className={cx('h-10 w-full min-w-0 rounded-card border border-line bg-white px-2 text-sm outline-none focus:border-gold-border focus:ring-2 focus:ring-gold/40', className)} />
})
export function Field({ label, children, className }: { label: React.ReactNode; children: React.ReactNode; className?: string }) {
  return <label className={cx('block min-w-0', className)}><span className="mb-1 block text-xs font-semibold text-ink-soft">{label}</span>{children}</label>
}

export function Card({ title, actions, children, className, bodyClass }: { title?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={cx('overflow-hidden rounded-card border border-line bg-white shadow-sm', className)}>
      {title != null && (
        <header className="flex items-center justify-between gap-2 border-b border-line px-3 py-2.5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-navy"><span className="h-4 w-1 rounded bg-gold" aria-hidden />{title}</h2>
          {actions}
        </header>
      )}
      <div className={cx('p-3', bodyClass)}>{children}</div>
    </section>
  )
}

export type Tone = 'ok' | 'warn' | 'bad' | 'muted' | 'navy'
export function Badge({ tone = 'muted', children, className, title }: { tone?: Tone; children: React.ReactNode; className?: string; title?: string }) {
  const t: Record<Tone, string> = { ok: 'bg-ok-bg text-ok', warn: 'bg-warn-bg text-warn', bad: 'bg-bad-bg text-bad', muted: 'bg-page text-ink-mute', navy: 'bg-navy-50 text-navy' }
  return <span title={title} className={cx('inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold', t[tone], className)}>{children}</span>
}

export function Skeleton({ className }: { className?: string }) { return <div className={cx('skel', className)} /> }

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const msg = error instanceof Error ? error.message : typeof error === 'object' && error && 'message' in error ? String((error as any).message) : String(error)
  return (
    <div role="alert" className="rounded-card border border-bad/30 bg-bad-bg p-4 text-sm">
      <div className="mb-1 font-bold text-bad">حصل خطأ أثناء التحميل</div>
      <div className="mb-3 break-words text-ink">{msg}</div>
      {onRetry && <Button variant="navy" onClick={onRetry}>إعادة المحاولة</Button>}
    </div>
  )
}
export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-card border border-dashed border-line bg-white p-8 text-center text-sm text-ink-soft">{children}</div>
}

/** جدول بسيط RTL — بيتلف أفقيًا جوه الكارت بس، الصفحة نفسها مفيهاش تمرير أفقي */
export function Table({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cx('max-w-full overflow-x-auto', className)}><table className="w-full border-collapse text-sm">{children}</table></div>
}
export const Th = (p: React.ThHTMLAttributes<HTMLTableCellElement>) => <th {...p} className={cx('whitespace-nowrap border-b border-line bg-navy-50 px-2 py-2 text-center text-xs font-bold text-navy', p.className)} />
export const Td = (p: React.TdHTMLAttributes<HTMLTableCellElement>) => <td {...p} className={cx('border-b border-line px-2 py-2 text-center align-middle', p.className)} />

export { cx }
