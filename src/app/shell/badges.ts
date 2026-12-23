// عدادات القائمة الجانبية — نفس navBadges في البرنامج القديم (الأقساط المتأخرة، الشيكات، الاعتمادات)
import { useSyncExternalStore } from 'react'
export interface Badges { late: number; chq: number; acct: number; sappr: number; trash: number }
let cur: Badges = { late: 0, chq: 0, acct: 0, sappr: 0, trash: 0 }
const subs = new Set<() => void>()
export function setBadges(b: Partial<Badges>) { cur = { ...cur, ...b }; subs.forEach(f => f()) }
export const badgeTotal = (b: Badges) => b.late + b.chq + b.acct + b.sappr
export function useBadges() { return useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f) } }, () => cur) }
