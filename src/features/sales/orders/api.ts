import { S } from '../../../lib/legacy/store'
import { loadMasters, loadOrders, loadSideData, loadDocs } from '../../../lib/legacy/data'
import { can } from '../../../lib/legacy/perm'

// كل اللي هنا قراءة بس (select). مفيش insert / update / delete ولا RPC بيكتب.
export class NoAccessError extends Error { }

/** نفس اللي البرنامج القديم بيحمّله عشان شاشة أوامر البيع: البيانات الأساسية + الأوامر + الشروط والتحصيلات + البوالص */
export async function fetchSalesData() {
  await loadMasters()
  // canView('saleOrderList') === can('saleOrder','view')
  if (!can('saleOrder', 'view')) throw new NoAccessError('ليس لديك صلاحية الوصول لهذه الشاشة — راجع المدير لمنحك الصلاحية المناسبة.')
  await Promise.all([loadOrders(), loadSideData(), loadDocs()])
  return { at: Date.now(), count: S.orders.length }
}
