import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { fetchSalesData } from './api'
import { buildMaps } from './model'
import { S } from '../../../lib/legacy/store'
import { useSession } from '../../../app/session'

export function useSalesData() {
  const { co, user } = useSession()
  return useQuery({ queryKey: ['sales-orders', co, user && user.id], queryFn: fetchSalesData, enabled: !!co && !!user, staleTime: 60_000, retry: 1 })
}
/** خرائط البوالص والتحصيلات (بتتحسب مرة لكل تحميل) */
export function useListMaps(at: number | undefined) {
  return useMemo(() => (at ? buildMaps() : null), [at])
}
export function useOrder(id: string | undefined, at: number | undefined) {
  return useMemo(() => (at && id ? S.orders.find(o => String(o.id) === String(id)) || null : null), [id, at])
}
