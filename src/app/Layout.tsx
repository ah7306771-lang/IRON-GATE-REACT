import { Outlet } from 'react-router-dom'
import { useSession } from './session'
import { S } from '../lib/legacy/store'

/** الشريط العلوي الثابت الوحيد في الصفحة */
export function Layout() {
  const { user, co, signOut } = useSession()
  return (
    <div className="min-h-dvh bg-page">
      <header className="sticky top-0 z-20 flex h-14 items-center gap-2 bg-navy px-3 text-white shadow">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-bold">أوامر البيع</div>
          <div className="truncate text-[11px] text-white/70">{S.company && S.company.name ? S.company.name : 'آيرون جيت'}</div>
        </div>
        <span className="rounded-full border border-gold-border bg-gold px-2 py-0.5 text-xs font-bold text-ink">{co}</span>
        <span className="hidden max-w-[10rem] truncate text-xs sm:inline">{user ? user.name : ''}</span>
        <button type="button" onClick={signOut} className="h-9 rounded-card px-2 text-xs font-semibold text-white/90 hover:bg-white/10">خروج</button>
      </header>
      <main className="mx-auto w-full max-w-[1600px] p-3 pb-10"><Outlet /></main>
    </div>
  )
}
