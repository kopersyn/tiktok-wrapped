import { Link, useRoute, type Route } from '../state/router'
import { useStore } from '../state/store'
import { ClearAll } from './ClearAll'
import { Logo } from './Frame'

const ITEMS: [Route, string][] = [['wrapped', 'Wrapped'], ['stats', 'Statistics'], ['share', 'Share'], ['import', 'Your data']]

export function Nav() {
  const route = useRoute()
  const { dataset } = useStore()
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4 sm:px-10">
      <Link to="" className="flex items-center gap-2 no-underline" aria-label="TikTok Wrapped, home"><Logo className="size-10" /><span className="flex flex-col"><span className="regular hidden text-xl sm:block">TikTok Wrapped</span><span className="text-[0.95rem] font-[650]">by kopersyn</span></span></Link>
      {dataset && (
        <nav className="order-3 -mx-2 flex w-full sm:order-2 sm:w-auto">
          {ITEMS.map(([to, label]) => <Link key={to} to={to} aria-current={route === to ? 'page' : undefined} className="rounded-lg px-2 py-2.5 text-[0.95rem] font-[650] no-underline decoration-3 underline-offset-6 hover:underline aria-[current=page]:underline sm:px-3">{label}</Link>)}
        </nav>
      )}
      <ClearAll className="order-2 min-h-11 rounded-xl border-2 border-current px-3.5 text-[0.95rem] font-[650] sm:order-3" />
    </header>
  )
}
export function SampleBar() {
  const { dataset } = useStore()
  if (!dataset?.isSample) return null
  return <p className="bg-butter px-5 py-2.5 text-center text-[0.95rem] font-[650] text-grape">You’re looking at made-up sample data. <Link to="import" className="link">Import your own</Link></p>
}
