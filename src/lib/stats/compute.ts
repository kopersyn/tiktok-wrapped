import type { ActivityRecord, Category, Dataset } from '../model/types'
import { CATEGORIES } from '../model/types'
import { videoCreatedAt } from '../parse/video'
import { estimateWatching, type Watching } from './sessions'
import { countHashtags, countSearches, topEmoji, type Counted } from './text'
import { DAY, dayOf, hourOf, makeLocal, monthOf, weekdayOf, yearOf } from './time'

export interface Range { from: number; to: number }

/** When something happened, counted every way the charts need. Days are days since 1970 in the chosen time zone. */
export interface Timeline {
  total: number
  byDay: Map<number, number>
  byHour: number[]
  byWeekday: number[]
  /** Average per calendar day, so a range with one Monday more does not favour Mondays. */
  weekdayAverage: number[]
  /** [weekday][hour] */
  week: number[][]
  months: { month: number; count: number; partial: boolean }[]
  firstDay: number
  lastDay: number
  activeDays: number
  coveredDays: number
  busiest: { day: number; count: number }
  streak: { length: number; from: number; to: number }
}

export interface Creators { items: Counted[]; identified: number; total: number; source: 'watch' | 'like' | 'favorite' }

export interface Stats {
  range: Range
  timeZone: string
  /** `null` means the export has no such section. 0 means it does, and nothing happened. */
  totals: Record<Category, number | null>
  timelines: Partial<Record<Category, Timeline>>
  watching: Watching | null
  videos: { unique: number; rewatched: number; top: { id: string; url?: string; count: number } | null } | null
  age: { known: number; medianMs: number; withinDay: number; oldest: { createdAt: number; watchedAt: number; url?: string } } | null
  creators: Creators | null
  topics: { items: Counted[]; videos: number; source: 'watched' | 'liked' } | null
  searches: { total: number; unique: number; items: Counted[]; longest: string } | null
  comments: { total: number; averageLength: number; longest: string; emoji: Counted[]; withText: number } | null
  shares: { methods: Counted[] } | null
  /** Likes per video, only over days that both lists cover. */
  likeRate: { likes: number; watched: number } | null
  favorites: { first: Dated | null; latest: Dated | null } | null
  night: { count: number; share: number; latest: number | null } | null
}
interface Dated { t: number; url?: string }

/** The span of everything that has a date, as days in the zone. */
export function extentOf(dataset: Dataset, timeZone: string): Range | null {
  const local = makeLocal(timeZone)
  // Followers can date back to the account's first day. They only count when there is nothing else to go by.
  const spans = (only: Category[]) => only.map((c) => dataset.report[c]).filter((r) => r.first !== null)
  let found = spans(['watch', 'like', 'favorite', 'search', 'comment', 'share', 'repost', 'live'])
  if (!found.length) found = spans([...CATEGORIES])
  if (!found.length) return null
  return { from: dayOf(local(Math.min(...found.map((r) => r.first!)))), to: dayOf(local(Math.max(...found.map((r) => r.last!)))) }
}

/** Years with activity, newest first, with how much of it. */
export function yearsOf(dataset: Dataset, timeZone: string): { year: number; count: number }[] {
  const local = makeLocal(timeZone)
  const counts = new Map<number, number>()
  for (const category of ['watch', 'like', 'favorite', 'search', 'comment', 'share'] as const) {
    for (const { t } of dataset.records[category]) {
      if (t === null) continue
      const year = yearOf(dayOf(local(t)))
      counts.set(year, (counts.get(year) ?? 0) + 1)
    }
  }
  return [...counts].map(([year, count]) => ({ year, count })).sort((a, b) => b.year - a.year)
}

/** The newest year, unless it has barely begun: an export made on 2 January is about the year before. */
export function defaultYear(years: { year: number; count: number }[]): number | null {
  const most = Math.max(0, ...years.map((y) => y.count))
  return (years.find((y) => y.count >= most * 0.05) ?? years[0])?.year ?? null
}

export function computeStats(dataset: Dataset, range: Range, timeZone: string): Stats {
  const local = makeLocal(timeZone)
  const inRange = {} as Record<Category, ActivityRecord[]>
  const locals = {} as Record<Category, number[]>
  const totals = {} as Stats['totals']
  const timelines: Stats['timelines'] = {}
  for (const category of CATEGORIES) {
    const kept: ActivityRecord[] = []
    const times: number[] = []
    for (const record of dataset.records[category]) {
      if (record.t === null) continue
      const at = local(record.t)
      const day = dayOf(at)
      if (day < range.from || day > range.to) continue
      kept.push(record)
      times.push(at)
    }
    inRange[category] = kept
    locals[category] = times
    totals[category] = dataset.report[category].state === 'absent' ? null : kept.length
    if (kept.length) timelines[category] = timeline(times)
  }
  const { watch, like, favorite, search, comment, share } = inRange

  return {
    range, timeZone, totals, timelines,
    watching: estimateWatching(watch.map((r) => r.t!)),
    videos: videoStats(watch),
    age: ageStats(watch),
    creators: creatorStats(inRange),
    topics: topicStats(watch, like),
    searches: searchStats(search),
    comments: commentStats(comment),
    shares: share.length ? { methods: tally(share.map((r) => r.method)) } : null,
    likeRate: likeRate(timelines.watch, watch.length, locals.like, dataset.report.like.state !== 'absent'),
    favorites: favorite.length ? { first: dated(favorite[0]), latest: dated(favorite.at(-1)) } : null,
    night: nightStats(locals.watch),
  }
}

function timeline(times: number[]): Timeline {
  const byDay = new Map<number, number>()
  const week = Array.from({ length: 7 }, () => new Array<number>(24).fill(0))
  const perMonth = new Map<number, number>()
  for (const at of times) {
    const day = dayOf(at)
    byDay.set(day, (byDay.get(day) ?? 0) + 1)
    week[weekdayOf(day)]![hourOf(at)]!++
  }
  const days = [...byDay.keys()].sort((a, b) => a - b)
  const firstDay = days[0]!, lastDay = days.at(-1)!
  for (const [day, count] of byDay) perMonth.set(monthOf(day), (perMonth.get(monthOf(day)) ?? 0) + count)

  const covered = new Array<number>(7).fill(0)
  for (let day = firstDay; day <= lastDay; day++) covered[weekdayOf(day)]!++
  const byWeekday = week.map(sum)

  const months: Timeline['months'] = []
  for (let month = monthOf(firstDay); month <= monthOf(lastDay); month++) {
    // Data that starts on the 17th makes a small month, not a quiet one.
    const partial = (month === monthOf(firstDay) && new Date(firstDay * DAY).getUTCDate() > 3) ||
      (month === monthOf(lastDay) && monthOf(lastDay + 3) === month)
    months.push({ month, count: perMonth.get(month) ?? 0, partial })
  }

  let streak = { length: 1, from: firstDay, to: firstDay }
  let start = firstDay
  let busiest = { day: firstDay, count: 0 }
  days.forEach((day, i) => {
    if (i > 0 && day !== days[i - 1]! + 1) start = day
    if (day - start + 1 > streak.length) streak = { length: day - start + 1, from: start, to: day }
    if (byDay.get(day)! > busiest.count) busiest = { day, count: byDay.get(day)! }
  })
  return {
    total: times.length, byDay, week, byWeekday, months, firstDay, lastDay, busiest, streak,
    byHour: Array.from({ length: 24 }, (_, h) => sum(week.map((row) => row[h]!))),
    weekdayAverage: byWeekday.map((n, i) => (covered[i] ? n / covered[i]! : 0)),
    activeDays: days.length,
    coveredDays: lastDay - firstDay + 1,
  }
}

function videoStats(watch: ActivityRecord[]): Stats['videos'] {
  const counts = new Map<string, { count: number; url?: string; last: number }>()
  for (const { videoId, url, t } of watch) {
    if (!videoId) continue
    const seen = counts.get(videoId)
    // The same video again within two minutes is a pause or an app switch, not a return visit.
    if (!seen) counts.set(videoId, { count: 1, url, last: t! })
    else { if (t! - seen.last > 120_000) seen.count++; seen.last = t! }
  }
  if (!counts.size) return null
  let top: NonNullable<Stats['videos']>['top'] = null
  let rewatched = 0
  for (const [id, { count, url }] of counts) {
    if (count < 2) continue
    rewatched++
    if (!top || count > top.count) top = { id, url, count }
  }
  return { unique: counts.size, rewatched, top }
}

function ageStats(watch: ActivityRecord[]): Stats['age'] {
  const ages: number[] = []
  let oldest: NonNullable<Stats['age']>['oldest'] | null = null
  for (const { videoId, t, url } of watch) {
    const createdAt = videoCreatedAt(videoId)
    if (createdAt === null || createdAt > t! + 3_600_000) continue
    ages.push(Math.max(0, t! - createdAt))
    if (!oldest || createdAt < oldest.createdAt) oldest = { createdAt, watchedAt: t!, url }
  }
  if (ages.length < 20) return null
  return { known: ages.length, medianMs: median(ages), withinDay: ages.filter((a) => a < DAY).length, oldest: oldest! }
}

function creatorStats(records: Record<Category, ActivityRecord[]>): Creators | null {
  for (const source of ['watch', 'like', 'favorite'] as const) {
    const names = records[source].map((r) => r.creator)
    const identified = names.filter(Boolean).length
    if (identified >= 10) return { items: tally(names), identified, total: names.length, source }
  }
  return null
}

function topicStats(watch: ActivityRecord[], like: ActivityRecord[]): Stats['topics'] {
  // A like only holds a link, but the watch history may know the caption of the same video.
  const captions = new Map(watch.flatMap((r) => (r.videoId && r.text ? [[r.videoId, r.text] as const] : [])))
  const liked = countHashtags(like.map((r) => ({ id: r.videoId, text: r.text ?? captions.get(r.videoId ?? '') })))
  if (liked.videos >= 20) return { ...liked, source: 'liked' }
  const watched = countHashtags(watch.map((r) => ({ id: r.videoId, text: r.text })))
  return watched.videos >= 20 ? { ...watched, source: 'watched' } : null
}

function searchStats(search: ActivityRecord[]): Stats['searches'] {
  const terms = search.flatMap((r) => (r.text ? [r.text] : []))
  if (!terms.length) return null
  const items = countSearches(terms)
  return { total: terms.length, unique: items.length, items, longest: terms.reduce((a, b) => (b.length > a.length ? b : a)) }
}

function commentStats(comment: ActivityRecord[]): Stats['comments'] {
  if (!comment.length) return null
  const texts = comment.flatMap((r) => (r.text ? [r.text] : []))
  return {
    total: comment.length, withText: texts.length,
    averageLength: texts.length ? sum(texts.map((t) => [...t].length)) / texts.length : 0,
    longest: texts.reduce((a, b) => (b.length > a.length ? b : a), ''),
    emoji: topEmoji(texts),
  }
}

function likeRate(watch: Timeline | undefined, watched: number, likes: number[], hasLikes: boolean): Stats['likeRate'] {
  if (!watch || !hasLikes || watched < 100) return null
  const overlapping = likes.filter((at) => dayOf(at) >= watch.firstDay && dayOf(at) <= watch.lastDay).length
  return { likes: overlapping, watched }
}

function nightStats(times: number[]): Stats['night'] {
  if (!times.length) return null
  const night = times.filter((at) => hourOf(at) < 5)
  const latest = night.reduce<number | null>((a, at) => (a === null || at % DAY > a % DAY ? at : a), null)
  return { count: night.length, share: night.length / times.length, latest }
}

const dated = (r: ActivityRecord | undefined): Dated | null => (r ? { t: r.t!, url: r.url } : null)

export function tally(values: (string | undefined)[]): Counted[] {
  const counts = new Map<string, number>()
  for (const value of values) if (value) counts.set(value, (counts.get(value) ?? 0) + 1)
  return [...counts].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
}
export const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)
export function median(values: number[]): number {
  const sorted = Float64Array.from(values).sort()
  const mid = sorted.length >> 1
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2
}
export const indexOfMax = (values: number[]) => values.reduce((best, v, i) => (v > values[best]! ? i : best), 0)
