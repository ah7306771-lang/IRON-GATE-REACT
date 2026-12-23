import { SaleOrder } from '../../../../lib/legacy/store'
import { PipeStep } from '../model'
import { MnItem } from './shared'

/** اللي الشاشتين (كمبيوتر وموبايل) بياخدوه من الحاوية */
export interface EdProps {
  d: SaleOrder
  up: (f: (d: SaleOrder) => void) => void
  isNew: boolean
  saved: SaleOrder | null
  ro: boolean
  steps: PipeStep[]
  unclosed: number
  msg: { t: string; err: boolean } | null
  badKeys: Set<string>
  menu: (MnItem | 0)[]
  act: {
    save: () => void
    newOrder: () => void
    back: () => void
    printSale: () => void
    printPo: () => void
    share: () => void
    unclosed: () => void
    search: () => void
    terms: () => void
    blocked: (what: string) => void
    toast: (m: string, k?: 'ok' | 'err') => void
    ask: (text: string, o?: { title?: string; ok?: string; cancel?: string; danger?: boolean }) => Promise<boolean>
  }
}
