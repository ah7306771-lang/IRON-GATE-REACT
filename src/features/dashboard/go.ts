// اللوحات بتترسم HTML بنفس قوالب البرنامج القديم؛ أي عنصر فيه data-go="مسار" بيتنقل له بالضغط
import type { NavigateFunction } from 'react-router-dom'
export function goFromHtml(e: { target: EventTarget | null }, nav: NavigateFunction) {
  const el = (e.target as HTMLElement | null)?.closest?.('[data-go]') as HTMLElement | null
  if (el && el.dataset.go) nav(el.dataset.go)
}
