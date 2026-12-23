import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createHashRouter, RouterProvider } from 'react-router-dom'
import { SessionProvider, useSession } from './session'
import Shell from './shell/Shell'
import { lazy, Suspense } from 'react'
import OrdersList from '../features/sales/orders/list/OrdersList'
import Dashboard from '../features/dashboard/Dashboard'
import Apps from '../features/apps/Apps'
import Placeholder from '../features/placeholder/Placeholder'
import { usePage } from './shell/page'
const OrderEdit = lazy(() => import('../features/sales/orders/edit/OrderEdit'))
const LoginPage = lazy(() => import('../features/auth/LoginPage').then(m => ({ default: m.LoginPage })))
const CompanyPage = lazy(() => import('../features/auth/LoginPage').then(m => ({ default: m.CompanyPage })))
const Spin = () => <div className="grid min-h-[50dvh] place-items-center"><div className="h-10 w-10 animate-spin rounded-full border-4 border-gold border-t-transparent" aria-label="جاري التحميل" /></div>

function ListPage() {
  usePage('أوامر البيع', 'كل أوامر البيع — افتح أمر أو أنشئ أمر جديد')
  return <div className="content" id="content"><OrdersList /></div>
}

const qc = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false } } })

// Hash routes so the app works under /app on static hosting (GitHub Pages) without server rewrites
const router = createHashRouter([
  { path: '/', element: <Shell />, children: [
    { index: true, element: <Dashboard /> },
    { path: 'orders', element: <ListPage /> },
    { path: 'apps', element: <Apps /> },
    { path: 'apps/:app', element: <Apps /> },
    { path: 'apps/:app/:mod', element: <Apps /> },
    { path: 'p/:id', element: <Placeholder /> },
    { path: 'p/:id/:tab', element: <Placeholder /> },
    { path: 'orders/new', element: <Suspense fallback={<Spin />}><OrderEdit /></Suspense> },
    { path: 'orders/:id', element: <Suspense fallback={<Spin />}><OrderEdit /></Suspense> },
    { path: '*', element: <Dashboard /> },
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
