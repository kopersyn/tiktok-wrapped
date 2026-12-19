import { describe, expect, it } from 'vitest'
import { generateExport } from '../src/fixtures/generate'
import { generateInsights } from '../src/lib/insights/engine'
import { buildDataset } from '../src/lib/model/normalize'
import { parseExport } from '../src/lib/parse/parseExport'
import { computeStats, defaultYear, extentOf, yearsOf } from '../src/lib/stats/compute'
import { estimateWatching } from '../src/lib/stats/sessions'
import { dayFrom, hourOf, makeLocal, weekdayOf } from '../src/lib/stats/time'
import { buildStory } from '../src/story/buildStory'

const dataset = (data: unknown) => buildDataset([parseExport(data)], { sources: ['t'] })
const watchAt = (dates: string[], extra: object = {}) => dataset({ 'Your Activity': { 'Watch History': { VideoList: dates.map((Date, i) => ({ Date, Link: `https://www.tiktokv.com/share/video/73456789012345${10000 + i}/` })) }, ...extra } })
const all = { from: dayFrom(2000, 0, 1), to: dayFrom(2100, 0, 1) }

describe('time zones', () => {
  it('follows daylight saving changes', () => {
    const local = makeLocal('Europe/Warsaw')
    expect(hourOf(local(Date.UTC(2026, 0, 10, 12)))).toBe(13)
    expect(hourOf(local(Date.UTC(2026, 6, 10, 12)))).toBe(14)
    expect(hourOf(local(Date.UTC(2026, 2, 29, 0, 59)))).toBe(1)
    expect(hourOf(local(Date.UTC(2026, 2, 29, 1, 0)))).toBe(3)
    expect(hourOf(makeLocal('Asia/Kolkata')(Date.UTC(2026, 0, 1, 0, 45)))).toBe(6)
  })
  it('puts a late evening on the right day and year', () => {
    const data = watchAt(['2025-12-31 23:30:00'])
    expect(yearsOf(data, 'UTC')).toEqual([{ year: 2025, count: 1 }])
    expect(yearsOf(data, 'Europe/Warsaw')).toEqual([{ year: 2026, count: 1 }])
  })
  it('knows its weekdays', () => {
    expect(weekdayOf(dayFrom(2026, 11, 14))).toBe(0)
    expect(weekdayOf(dayFrom(2026, 11, 20))).toBe(6)
  })
})

describe('statistics', () => {
  it('counts by month, weekday, hour and streak', () => {
    const s = computeStats(watchAt(['2026-01-01 10:00:00', '2026-01-02 10:00:00', '2026-01-03 10:00:00', '2026-01-03 22:00:00', '2026-02-10 22:00:00']), all, 'UTC')
    const t = s.timelines.watch!
    expect(t.months.map((m) => m.count)).toEqual([4, 1])
    expect(t.byHour[10]).toBe(3)
    expect(t.byWeekday).toEqual([0, 1, 0, 1, 1, 2, 0])
    expect(t.streak).toEqual({ length: 3, from: dayFrom(2026, 0, 1), to: dayFrom(2026, 0, 3) })
    expect(t.activeDays).toBe(4)
    expect(t.coveredDays).toBe(41)
    expect(t.busiest).toEqual({ day: dayFrom(2026, 0, 3), count: 2 })
  })
  it('keeps unknown and zero apart, also inside a range', () => {
    const s = computeStats(watchAt(['2025-05-01 10:00:00'], { Searches: { SearchList: [] } }), { from: dayFrom(2026, 0, 1), to: dayFrom(2026, 11, 31) }, 'UTC')
    expect(s.totals.watch).toBe(0)
    expect(s.totals.search).toBe(0)
    expect(s.totals.like).toBeNull()
    expect(s.timelines.watch).toBeUndefined()
  })
  it('estimates watch time from gaps, and a long break ends a session', () => {
    const at = (s: number) => Date.UTC(2026, 0, 1) + s * 1000
    const first = Array.from({ length: 15 }, (_, i) => at(i * 20)), second = Array.from({ length: 10 }, (_, i) => at(7200 + i * 20))
    const w = estimateWatching([...first, ...second])!
    expect(w.sessions).toBe(2)
    expect(w.estimatedMs).toBe((14 * 20 + 20 + 9 * 20 + 20) * 1000)
    expect(w.most.videos).toBe(15)
    expect(estimateWatching([at(0), at(10)])).toBeNull()
  })
  it('compares likes to videos only where both lists have data', () => {
    const dates = Array.from({ length: 120 }, (_, i) => `2026-06-0${1 + (i % 9)} 10:${String(i % 60).padStart(2, '0')}:00`)
    const data = dataset({ 'Your Activity': { 'Watch History': { VideoList: dates.map((Date) => ({ Date, Link: 'x' })) } }, 'Likes and Favorites': { 'Like List': { ItemFavoriteList: [{ date: '2026-06-02 10:00:00', link: 'a' }, { date: '2020-01-01 10:00:00', link: 'b' }] } } })
    expect(computeStats(data, all, 'UTC').likeRate!.likes).toBe(1)
  })
  it('groups searches whatever their case and spacing', () => {
    const data = dataset({ 'Your Activity': { Searches: { SearchList: ['Pasta', 'pasta ', 'PASTA', 'pasta', 'bike'].map((SearchTerm, i) => ({ Date: `2026-01-0${i + 1} 10:00:00`, SearchTerm })) } } })
    expect(computeStats(data, all, 'UTC').searches!.items).toEqual([{ label: 'pasta', count: 4 }, { label: 'bike', count: 1 }])
  })
  it('picks a year that has really begun', () => {
    expect(defaultYear([{ year: 2027, count: 10 }, { year: 2026, count: 9000 }])).toBe(2026)
    expect(defaultYear([{ year: 2026, count: 3000 }, { year: 2025, count: 9000 }])).toBe(2026)
    expect(defaultYear([])).toBeNull()
  })
})

describe('story', () => {
  const story = (data: ReturnType<typeof dataset>) => { const s = computeStats(data, extentOf(data, 'UTC') ?? all, 'UTC'); return { s, story: buildStory(data, s, '2026') } }
  it('leaves out creators and topics for a normal export, and says why', () => {
    const { story: result } = story(dataset(generateExport()))
    const kinds = result.slides.map((s) => s.kind)
    expect(kinds).toEqual(expect.arrayContaining(['intro', 'total', 'time', 'month', 'weekday', 'hour', 'streak', 'searches', 'favorites', 'interactions', 'insight', 'summary']))
    expect(kinds).not.toContain('creators')
    expect(result.skipped.map((s) => s.title)).toEqual(['Top creators', 'Top topics'])
    expect(result.slides[0]!.kind).toBe('intro')
    expect(result.slides.at(-1)!.kind).toBe('summary')
  })
  it('shows creators and topics when the export names them', () => {
    const { s, story: result } = story(dataset(generateExport({ rich: true })))
    expect(result.skipped).toEqual([])
    expect(s.creators!.items[0]!.label).toBe('sample.kitchen')
    expect(s.topics!.items[0]!.label).toBe('cooking')
    expect(s.topics!.items.some((t) => t.label === 'fyp')).toBe(false)
  })
  it('survives an export with nothing in it', () => {
    const data = dataset({ 'Your Activity': { 'Watch History': { VideoList: null } } })
    expect(extentOf(data, 'UTC')).toBeNull()
    const { story: result } = story(data)
    expect(result.slides.map((s) => s.kind)).toEqual(['intro'])
  })
  it('names no top month for two half months', () => {
    const { story: result } = story(dataset(generateExport({ from: '2026-11-20', to: '2026-12-05' })))
    expect(result.slides.map((s) => s.kind)).not.toContain('month')
    expect(result.slides.map((s) => s.kind)).toContain('total')
  })
  it('claims nothing from a handful of videos', () => {
    expect(generateInsights(computeStats(watchAt(['2026-01-01 10:00:00', '2026-01-02 10:00:00']), all, 'UTC'))).toEqual([])
  })
  it('handles a large history quickly', () => {
    const data = dataset(generateExport({ from: '2024-01-01', videosPerDay: 330 }))
    expect(data.records.watch.length).toBeGreaterThan(300_000)
    const started = performance.now()
    computeStats(data, extentOf(data, 'Europe/Warsaw')!, 'Europe/Warsaw')
    const took = performance.now() - started
    console.log(`${data.records.watch.length} videos: ${Math.round(took)} ms`)
    expect(took).toBeLessThan(4000)
  })
})
