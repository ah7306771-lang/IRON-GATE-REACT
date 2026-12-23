import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createHashRouter, RouterProvider } from 'react-router-dom'
import { SessionProvider, useSession } from './session'
import { Layout } from './Layout'
import { lazy, Suspense } from 'react'
import OrdersList from '../features/sales/orders/list/OrdersList'
const OrderEdit = lazy(() => import('../features/sales/orders/edit/OrderEdit'))
const LoginPage = lazy(() => import('../features/auth/LoginPage').then(m => ({ default: m.LoginPage })))
const CompanyPage = lazy(() => import('../features/auth/LoginPage').then(m => ({ default: m.CompanyPage })))
const Spin = () => <div className="grid min-h-[50dvh] place-items-center"><div className="h-10 w-10 animate-spin rounded-full border-4 border-gold border-t-transparent" aria-label="جاري التحميل" /></div>

const qc = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false } } })

// Hash routes so the app works under /app on static hosting (GitHub Pages) without server rewrites
const router = createHashRouter([
  { path: '/', element: <Layout />, children: [
    { index: true, element: <OrdersList /> },
    { path: 'orders/new', element: <Suspense fallback={<Spin />}><OrderEdit /></Suspense> },
    { path: 'orders/:id', element: <Suspense fallback={<Spin />}><OrderEdit /></Suspense> },
    { path: '*', element: <OrdersList /> },
  ] },
], { future: { v7_relativeSplatPath: true, v7_fetcherPersist: true, v7_normalizeFormMethod: true, v7_partialHydration: true, v7_skipActionErrorRevalidation: true } } as any)

function Gate() {
  const { phase } = useSession()
  if (phase === 'boot') return <div className="grid min-h-dvh place-items-center bg-[#07122b]"><div className="h-10 w-10 animate-spin rounded-full border-4 border-gold border-t-transparent" aria-label="جاري التحميل" /></div>
  if (phase === 'login') return <Suspense fallback={<Spin />}><LoginPage /></Suspense>
  if (phase === 'company') return <Suspense fallback={<Spin />}><CompanyPage /></Suspense>
  return <RouterProvider router={router} future={{ v7_startTransition: true }} />
}

export default function App() {
  return <QueryClientProvider client={qc}><SessionProvider><Gate /></SessionProvider></QueryClientProvider>
}
