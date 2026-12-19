import { useSyncExternalStore, type AnchorHTMLAttributes } from 'react'

export type Route = '' | 'import' | 'wrapped' | 'stats' | 'share'
const ROUTES: readonly string[] = ['import', 'wrapped', 'stats', 'share']

/** Hash routes, so the built folder runs from any static host without server rules. */
export function useRoute(): Route {
  const hash = useSyncExternalStore((notify) => { addEventListener('hashchange', notify); return () => removeEventListener('hashchange', notify) }, () => location.hash)
  const name = hash.replace(/^#\/?/, '').split('?')[0]!
  return (ROUTES.includes(name) ? name : '') as Route
}
export const go = (route: Route) => { location.hash = `#/${route}` }
export function Link({ to, ...rest }: { to: Route } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a href={`#/${to}`} {...rest} />
}
