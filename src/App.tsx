import { Suspense, lazy, useEffect } from 'react'
import { Import } from './pages/Import'
import { Landing } from './pages/Landing'
import { Link, useRoute } from './state/router'
import { StoreProvider, useStore } from './state/store'

const pages = { wrapped: () => import('./pages/Wrapped'), stats: () => import('./pages/Statistics'), share: () => import('./pages/Share') }
const Wrapped = lazy(pages.wrapped)
const Statistics = lazy(pages.stats)
const Share = lazy(pages.share)

/** With data open, the rest of the app is fetched at once. From then on it works without a connection. */
const fetchRest = () => Promise.all([pages.wrapped(), pages.stats(), pages.share(), import('jszip'), import('./lib/export/capture').then((m) => m.loadFonts())]).catch(() => {})

export const App = () => <StoreProvider><Pages /></StoreProvider>

function Pages() {
  const route = useRoute()
  const { ready, dataset } = useStore()
  useEffect(() => { scrollTo(0, 0) }, [route])
  const open = !!dataset
  useEffect(() => { if (open) void fetchRest() }, [open])
  if (route === '') return <Landing />
  if (route === 'import') return <Import />
  if (!ready) return null
  if (!dataset) return <Nothing />
  return <Suspense fallback={null}>{route === 'wrapped' ? <Wrapped /> : route === 'stats' ? <Statistics /> : <Share />}</Suspense>
}

/** Data lives in memory, so reloading this page lands here unless the import was saved. */
function Nothing() {
  return (
    <main className="flex min-h-dvh flex-col items-start justify-center gap-6 bg-blue p-8 text-white sm:p-16">
      <h1 className="narrow max-w-[14ch] text-6xl sm:text-8xl">There’s no data open right now</h1>
      <p className="max-w-[52ch] text-lg">Your import is forgotten when the page closes or reloads, unless you choose to keep it on this device.</p>
      <Link to="import" className="btn bg-butter text-grape">Import your TikTok data</Link>
    </main>
  )
}
