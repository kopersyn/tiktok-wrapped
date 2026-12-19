import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Dataset } from '../lib/model/types'
import { forgetDataset, loadDataset, saveDataset } from '../lib/storage'
import { computeStats, defaultYear, extentOf, yearsOf, type Range, type Stats } from '../lib/stats/compute'
import { browserZone, dayFrom } from '../lib/stats/time'
import { buildStory, type Story } from '../story/buildStory'

export type Period = number | 'all'

interface Store {
  ready: boolean
  dataset: Dataset | null
  years: { year: number; count: number }[]
  extent: Range | null
  period: Period
  setPeriod(period: Period): void
  timeZone: string
  setTimeZone(zone: string): void
  stats: Stats | null
  story: Story | null
  load(dataset: Dataset): void
  loadSample(): Promise<void>
  clear(): Promise<void>
  /** Set after clearing, and `failed` if the browser kept a saved copy. */
  cleared: 'done' | 'failed' | null
  saved: boolean
  setSaved(on: boolean): Promise<void>
}

const Context = createContext<Store | null>(null)
export const useStore = () => useContext(Context)!

export function StoreProvider({ children }: { children: ReactNode }) {
  const [dataset, setDataset] = useState<Dataset | null>(null)
  const [ready, setReady] = useState(false)
  const [saved, setSavedState] = useState(false)
  const [cleared, setCleared] = useState<Store['cleared']>(null)
  const [chosen, setPeriod] = useState<Period | null>(null)
  const [timeZone, setTimeZone] = useState(browserZone)

  useEffect(() => {
    loadDataset()
      .then((found) => { if (found) { setDataset(found); setSavedState(true) } })
      .catch(() => {}) // Private windows can refuse storage. The app works without it.
      .finally(() => setReady(true))
  }, [])

  const years = useMemo(() => (dataset ? yearsOf(dataset, timeZone) : []), [dataset, timeZone])
  const extent = useMemo(() => (dataset ? extentOf(dataset, timeZone) : null), [dataset, timeZone])
  const period: Period = chosen ?? defaultYear(years) ?? 'all'
  const stats = useMemo(() => {
    if (!dataset) return null
    const range = period === 'all' ? (extent ?? { from: 0, to: 0 }) : { from: dayFrom(period, 0, 1), to: dayFrom(period, 11, 31) }
    return computeStats(dataset, range, timeZone)
  }, [dataset, extent, period, timeZone])
  const story = useMemo(() => (dataset && stats ? buildStory(dataset, stats, period === 'all' ? 'All time' : String(period)) : null), [dataset, stats, period])

  const load = useCallback((next: Dataset) => {
    setDataset(next)
    setCleared(null)
    setPeriod(null)
    // A new file does not inherit the consent given for the last one.
    setSavedState(false)
    void forgetDataset().catch(() => {})
  }, [])
  const loadSample = useCallback(async () => {
    const [{ generateExport }, { parseExport }, { buildDataset }] = await Promise.all([import('../fixtures/generate'), import('../lib/parse/parseExport'), import('../lib/model/normalize')])
    load(buildDataset([parseExport(generateExport({ rich: true }))], { sources: ['Sample data'], isSample: true }))
  }, [load])
  const clear = useCallback(async () => {
    setDataset(null)
    setPeriod(null)
    setSavedState(false)
    const gone = await forgetDataset().then(() => true, () => false)
    // A browser that refuses storage has no copy to delete, so only a copy we know of counts as left behind.
    setCleared(gone || !saved ? 'done' : 'failed')
  }, [saved])
  const setSaved = useCallback(async (on: boolean) => {
    if (on && dataset) await saveDataset(dataset)
    else await forgetDataset()
    setSavedState(on)
  }, [dataset])

  const value = useMemo<Store>(
    () => ({ ready, dataset, years, extent, period, setPeriod, timeZone, setTimeZone, stats, story, load, loadSample, clear, cleared, saved, setSaved }),
    [ready, dataset, years, extent, period, timeZone, stats, story, load, loadSample, clear, cleared, saved, setSaved],
  )
  return <Context value={value}>{children}</Context>
}
