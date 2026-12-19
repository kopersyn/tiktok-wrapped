import { generateInsights, type Insight } from '../lib/insights/engine'
import { CATEGORY_LABEL, type Dataset } from '../lib/model/types'
import { indexOfMax, type Stats } from '../lib/stats/compute'

export type SlideKind =
  | 'intro' | 'total' | 'time' | 'month' | 'weekday' | 'hour' | 'streak' | 'creators' | 'topics'
  | 'searches' | 'favorites' | 'interactions' | 'insight' | 'summary'

export interface Slide { id: string; kind: SlideKind; title: string; insight?: Insight }
export interface Skipped { title: string; reason: string }
export interface Story { slides: Slide[]; skipped: Skipped[]; insights: Insight[]; title: string; name?: string; isSample: boolean }

/** Insights that a regular slide already tells in full. */
const TOLD = new Set(['search'])
const MAX_INSIGHTS = 4

/** Only what the data supports becomes a slide. What doesn't is listed with the reason. */
export function buildStory(dataset: Dataset, stats: Stats, period: string): Story {
  const slides: Slide[] = [{ id: 'intro', kind: 'intro', title: 'Intro' }]
  const skipped: Skipped[] = []
  const insights = generateInsights(stats)
  const { watch } = stats.timelines
  const state = (category: keyof Dataset['report']) => dataset.report[category].state
  const missing = (category: keyof Dataset['report']) =>
    state(category) === 'absent' ? `This export has no “${CATEGORY_LABEL[category]}” section.`
      : state(category) === 'empty' ? `The “${CATEGORY_LABEL[category]}” section is empty.`
        : `There’s nothing dated in ${period}.`
  const add = (kind: SlideKind, title: string, ok: unknown, reason: () => string) => {
    if (ok) slides.push({ id: kind, kind, title })
    else skipped.push({ title, reason: reason() })
  }

  add('total', 'Videos watched', watch, () => missing('watch'))
  add('time', 'Estimated watch time', stats.watching, () => (watch ? 'There are too few videos close together to estimate from.' : missing('watch')))
  add('month', 'Top month', watch && watch.months.filter((m) => !m.partial).length >= 2 && watch.total >= 30, () => (watch ? 'It takes two fully covered months to compare them fairly.' : missing('watch')))
  add('weekday', 'Top day of the week', watch && watch.coveredDays >= 14 && watch.total >= 30, () => (watch ? 'It takes at least two weeks of history to compare weekdays.' : missing('watch')))
  add('hour', 'Top hour', watch && watch.total >= 30, () => (watch ? 'There are too few videos to find a pattern.' : missing('watch')))
  add('streak', 'Longest streak', watch && watch.streak.length >= 3, () => (watch ? 'You never watched three days in a row.' : missing('watch')))
  const { creators, topics } = stats
  const videos = watch || stats.timelines.like || stats.timelines.favorite
  add('creators', 'Top creators', creators && creators.items[0]!.count >= 2 && creators.items.length >= 3, () => (videos ? 'TikTok’s links in this export don’t name who made the videos.' : missing('watch')))
  add('topics', 'Top topics', topics && topics.items.length >= 3, () => (videos ? 'This export has no captions or hashtags, so topics can’t be read from it.' : missing('watch')))
  add('searches', 'Searches', stats.searches, () => missing('search'))
  add('favorites', 'Favorites', stats.favorites, () => missing('favorite'))
  const acted = (['like', 'comment', 'share', 'repost'] as const).filter((c) => (stats.totals[c] ?? 0) > 0)
  add('interactions', 'Likes, comments and shares', acted.length >= 1, () => ((['like', 'comment', 'share'] as const).every((c) => state(c) === 'absent') ? 'This export has no likes, comments or shares sections.' : `There are no likes, comments or shares in ${period}.`))

  // Spread out, so the same artwork never comes twice in a row.
  const chosen: Insight[] = []
  for (const insight of insights) {
    if (chosen.length < MAX_INSIGHTS && !TOLD.has(insight.id) && !chosen.some((c) => c.art === insight.art)) chosen.push(insight)
  }
  if (!chosen.length) skipped.push({ title: 'Surprises', reason: 'There’s too little data for a pattern that isn’t a coincidence.' })
  const extra = chosen.map((insight): Slide => ({ id: `insight-${insight.id}`, kind: 'insight', title: insight.headline, insight }))
  // Two of them break up the middle, the others come right before the end.
  const middle = slides.findIndex((s) => s.kind === 'streak' || s.kind === 'searches')
  if (middle > 0 && extra.length >= 3) slides.splice(middle, 0, extra.shift()!)
  slides.push(...extra)
  if (slides.length > 1) slides.push({ id: 'summary', kind: 'summary', title: 'Summary' })
  return { slides, skipped, insights, title: period, name: dataset.profile.username, isSample: dataset.isSample }
}

export const peakMonth = (stats: Stats) => stats.timelines.watch!.months.reduce((a, b) => (b.count > a.count ? b : a))
export const peakWeekday = (stats: Stats) => indexOfMax(stats.timelines.watch!.weekdayAverage)
export const peakHour = (stats: Stats) => indexOfMax(stats.timelines.watch!.byHour)
