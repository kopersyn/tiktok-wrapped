import { clock, dayLabel, duration, hourLabel, monthLabel, num, percent, plural } from '../format'
import { indexOfMax, sum, type Stats } from '../stats/compute'
import { DAY, dayOf, makeLocal } from '../stats/time'

/**
 * exact: counted from the export.
 * derived: worked out from something the export holds but TikTok does not document.
 * estimated: rests on an assumption, which `note` names.
 */
export type Basis = 'exact' | 'derived' | 'estimated'
export type InsightArt = 'ladder' | 'tunnel' | 'night' | 'loop' | 'burst' | 'balance'

export interface Insight {
  id: string
  headline: string
  detail: string
  basis: Basis
  note?: string
  /** Higher is more surprising. Decides which insights become slides. */
  score: number
  art: InsightArt
  /** A number the artwork may draw, 0 to 1. */
  level?: number
  /** Names for the two sides of a balance. */
  labels?: [string, string]
}

/** Below this, a "pattern" is a coincidence. */
const ENOUGH = 100
/** The height of one video on a typical phone, for the scroll distance. */
const SWIPE_METRES = 0.14

const LANDMARKS = [
  ['the Statue of Liberty', 93], ['the Eiffel Tower', 330], ['the Burj Khalifa', 828], ['Mount Fuji', 3776],
  ['Mount Everest', 8849], ['a marathon', 42195],
] as const

export function generateInsights(stats: Stats): Insight[] {
  const found: Insight[] = []
  const add = (insight: Insight | null | false | undefined) => { if (insight) found.push(insight) }
  const local = makeLocal(stats.timeZone)
  const watch = stats.timelines.watch
  const { watching, night, age, videos, likeRate, searches, comments } = stats

  if (watch && watch.total >= ENOUGH) {
    const metres = watch.total * SWIPE_METRES
    const passed = LANDMARKS.filter(([, m]) => m <= metres).at(-1)
    if (passed) {
      const times = metres / passed[1]
      const far = metres >= 1000 ? `${(metres / 1000).toFixed(1)} km` : `${num(metres)} metres`
      add({
        id: 'scroll', art: 'ladder', score: 62, basis: 'estimated', level: Math.min(1, times / 4),
        headline: `Your thumb travelled ${far}`,
        detail: passed[0] === 'a marathon'
          ? `That is ${times < 1.95 ? 'more than a marathon' : `${times.toFixed(1)} marathons`}, one swipe at a time.`
          : times >= 1.95 ? `Stack the videos you watched and you get ${passed[0]}, ${times.toFixed(1)} times over.` : `Stack the videos you watched and you clear ${passed[0]}.`,
        note: 'Counts 14 cm of screen for each video watched.',
      })
    }

    const averages = watch.weekdayAverage
    const weekend = (averages[5]! + averages[6]!) / 2, weekdays = sum(averages.slice(0, 5)) / 5
    if (watch.coveredDays >= 28 && weekdays > 0 && weekend > 0) {
      const ratio = weekend / weekdays
      if (ratio >= 1.25) add({ id: 'weekend', art: 'balance', labels: ['Weekend day', 'Weekday'], basis: 'exact', score: 40 + Math.min(30, (ratio - 1) * 40), level: ratio / (1 + ratio), headline: 'You save it for the weekend', detail: `A weekend day averages ${num(weekend)} videos. A weekday gets ${num(weekdays)}.` })
      else if (ratio <= 0.8) add({ id: 'weekday', art: 'balance', labels: ['Weekend day', 'Weekday'], basis: 'exact', score: 40 + Math.min(30, (1 / ratio - 1) * 40), level: ratio / (1 + ratio), headline: 'Your weekends are for something else', detail: `Weekdays average ${num(weekdays)} videos. Weekend days get ${num(weekend)}.` })
    }

    const typical = watch.total / watch.activeDays
    if (watch.activeDays >= 14 && watch.busiest.count >= typical * 2.5) {
      add({ id: 'busiest', art: 'burst', basis: 'exact', score: 45 + Math.min(25, (watch.busiest.count / typical) * 3), level: typical / watch.busiest.count, headline: `${dayLabel(watch.busiest.day)} got away from you`, detail: `You watched ${num(watch.busiest.count)} videos that day. Your usual is ${num(typical)}.` })
    }

    // A season can only win if all four took part.
    if (watch.coveredDays >= 330) {
      const seasons = [0, 0, 0, 0]
      for (const { month, count } of watch.months) seasons[Math.floor(((month % 12) + 1) / 3) % 4]! += count
      const best = indexOfMax(seasons)
      const share = seasons[best]! / watch.total
      if (share >= 0.33) add({ id: 'season', art: 'burst', basis: 'exact', score: 44, level: share, headline: `${['December to February', 'March to May', 'June to August', 'September to November'][best]} was your peak`, detail: `${percent(share)} of the year’s videos fit in those three months.` })
    }
  }

  if (watching && watching.most.videos >= 40) {
    const { from, videos: count, estimatedMs } = watching.most
    add({ id: 'rabbit', art: 'tunnel', basis: 'exact', score: 50 + Math.min(40, count / 10), level: Math.min(1, count / 400), headline: `${num(count)} videos without coming up for air`, detail: `It started at ${clock(local(from))} on ${dayLabel(dayOf(local(from)))} and lasted about ${duration(estimatedMs)}.`, note: 'One sitting, with no more than five minutes between videos.' })
  }

  if (night && watch && watch.total >= ENOUGH) {
    if (night.share >= 0.08 && night.latest !== null) {
      add({ id: 'night', art: 'night', basis: 'exact', score: 45 + night.share * 120, level: night.share, headline: `${percent(night.share)} of your videos came after midnight`, detail: `That is ${num(night.count)} between midnight and 5 AM. The latest was at ${clock(night.latest)} on ${dayLabel(dayOf(night.latest))}.` })
    } else if (night.share <= 0.01 && watch.coveredDays >= 28) {
      add({ id: 'sleep', art: 'night', basis: 'exact', score: 48, level: 0, headline: 'You actually go to sleep', detail: `Only ${plural(night.count, 'video')} out of ${num(watch.total)} came between midnight and 5 AM.` })
    }
  }

  if (age) {
    const created = new Date(age.oldest.createdAt)
    const years = (age.oldest.watchedAt - age.oldest.createdAt) / (365.25 * DAY)
    const note = 'Read from the video’s ID, which holds the time it was created.'
    if (years >= 2) add({ id: 'oldest', art: 'tunnel', basis: 'derived', score: 46 + years * 4, level: 1, headline: `One video waited ${Math.floor(years)} years for you`, detail: `It was made in ${monthLabel(created.getUTCMonth())} ${created.getUTCFullYear()}. You got to it on ${dayLabel(dayOf(local(age.oldest.watchedAt)), true)}.`, note })
    const fresh = age.withinDay / age.known
    if (fresh >= 0.25) add({ id: 'fresh', art: 'burst', basis: 'derived', score: 42 + fresh * 30, level: fresh, headline: 'You see things first', detail: `${percent(fresh)} of your videos were less than a day old when you watched them.`, note })
  }

  if (videos?.top && videos.top.count >= 3) {
    add({ id: 'rewatch', art: 'loop', basis: 'exact', score: 44 + Math.min(40, videos.top.count * 4), level: Math.min(1, videos.top.count / 12), headline: `You went back to one video ${num(videos.top.count)} times`, detail: videos.rewatched > 1 ? `You returned to ${plural(videos.rewatched, 'video')} at least once. This one won.` : 'No other video got a second visit.', note: 'Repeats within two minutes count once.' })
  }

  if (likeRate && likeRate.likes >= 10) {
    const per = likeRate.watched / likeRate.likes
    if (per >= 25) add({ id: 'picky', art: 'balance', labels: ['Liked', 'Not liked'], basis: 'exact', score: 52, level: 1 / per, headline: 'You don’t give likes away', detail: `One in every ${num(per)} videos earned one.` })
    else if (per <= 6) add({ id: 'generous', art: 'balance', labels: ['Liked', 'Not liked'], basis: 'exact', score: 52, level: 1 / Math.max(1, per), headline: 'You like what you see', detail: per < 1.5 ? `You gave ${num(likeRate.likes)} likes across ${num(likeRate.watched)} videos.` : `One in every ${num(per)} videos got your like.` })
  }

  const top = searches?.items[0]
  if (searches && top && top.count >= 3) {
    const hours = stats.timelines.search!.byHour
    add({ id: 'search', art: 'loop', basis: 'exact', score: 34, headline: `You kept asking about “${top.label}”`, detail: `You searched for it ${num(top.count)} times. Most of your searches, for anything, come around ${hourLabel(indexOfMax(hours))}.` })
  }
  const emoji = comments?.emoji[0]
  if (emoji && emoji.count >= 5) add({ id: 'emoji', art: 'loop', basis: 'exact', score: 40, headline: `${emoji.label} does your talking`, detail: `You used it ${num(emoji.count)} times in ${plural(comments!.total, 'comment')}.` })

  return found.sort((a, b) => b.score - a.score)
}
