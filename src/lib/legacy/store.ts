// الحالة العامة للبرنامج (بنقرأها من نفس قاعدة البيانات بتاعة البرنامج القديم)
export interface Unit { no: number | string; name: string }
export interface UnitEntry { unitNo: any; factor: number; base?: boolean; used?: boolean }
export interface SoItem {
  id: string; group?: string; diameter: string; qty: any; unitPrice?: any; spec?: string; type?: string; notes?: string
  unitNo?: any; unitQty?: any; unitName?: string; discType?: string; discVal?: any; [k: string]: any
}
export interface Charge { serviceCode?: string; name?: string; amount?: any; vat?: boolean }
export interface ApprLog { act: string; by?: any; name?: string; at?: string; note?: string; level?: number }
export interface SaleOrder {
  id: string; orderNo: string; date: string; customer: string; supplier: string; attention?: string; address?: string
  warehouseId?: string; contactName?: string; contactPhone?: string; rep?: string; repCode?: string; repName?: string; deptCode?: string
  deliveryRepCode?: string; notes?: string; items: SoItem[]; charges?: Charge[]; showPricing?: boolean
  invDiscType?: string; invDiscVal?: any; allowOverDelivery?: boolean; closed?: boolean; closedAt?: string | null; closeReason?: string
  quoteId?: string; termsText?: string; termsValidHours?: any
  terms?: { cashPct: any; installments: any; periodDays: any }; _termsEdited?: boolean
  appr?: { status: string; level: number; log: ApprLog[] }; acct?: any; tracking?: any; createdBy?: string; savedAt?: string
  [k: string]: any
}
export interface Customer { name: string; code?: string; address?: string; phone?: string; contactPerson?: string; applyDiscount1Pct?: boolean; creditLimit?: any }
export interface Supplier { name: string; code?: string }
export interface Diameter { name: string; group: string; code?: string; sort?: number }
export interface ItemGroup { id: string; name: string; sort?: number }
export interface Warehouse { id: string; parentId: string; code: string; name: string }
export interface Rep { code: string; name: string; deptCode: string; phone?: string | null; commissionPct?: number }
export interface Dept { code: string; name: string }
export interface Service { code: string; name: string }
export interface Profile { id: string; no: number; name: string; role: string; active: boolean; perms: any; isConsolidated?: boolean; defaultCompany?: string }
export interface Company { code: string; name: string; address?: string; phone?: string; logo?: string; stamp?: string }
export interface LinkedDoc {
  id: string; posted: boolean; date: string; saleOrderId: string; saleOrderNo: string; returnOf: string; isReturn: boolean; policyNo: string; docKind?: string; extra?: any
  items: { diameter: string; type: string; actualWeight: number }[]
}
export interface Terms { cashPct: any; installments: any; periodDays: any }
export interface OrderTerms extends Terms { updatedAt?: string; updatedBy?: string; history?: any[] }

export const S = {
  co: '' as string,
  company: null as Company | null,
  user: null as Profile | null,
  settings: {} as any,
  customers: [] as Customer[],
  suppliers: [] as Supplier[],
  diameters: [] as Diameter[],
  itemGroups: [] as ItemGroup[],
  types: [] as string[],
  warehouses: [] as Warehouse[],
  reps: [] as Rep[],
  depts: [] as Dept[],
  services: [] as Service[],
  orders: [] as SaleOrder[],
  orderTerms: {} as Record<string, OrderTerms>,
  importedPlans: {} as Record<string, Terms>,
  postMap: {} as Record<string, boolean>,
  collections: [] as { status?: string; allocations?: any[] }[],
  docs: [] as LinkedDoc[],
  docsLoaded: false,
  soNextNum: 1,
}
