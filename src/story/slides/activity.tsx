import { Fragment } from 'react'
import { dayLabel, duration, hourLabel, monthLabel, monthShort, num, percent } from '../../lib/format'
import { WEEKDAYS } from '../../lib/stats/time'
import { mulberry } from '../../lib/random'
import { Frame, Gradient, Tunnel, useGradientId } from '../../ui/Frame'
import { Stretch } from '../../ui/Stretch'
import { Enter, EnterG, snappy, spring } from '../../ui/motion'
import { peakHour, peakMonth, peakWeekday } from '../buildStory'
import { Big, Body, CountBig, Lead, Note, pad, type SlideProps } from './parts'

export function Intro({ story, theme, stats }: SlideProps) {
  const all = story.title === 'All time'
  return (
    <div className={pad}>
      <Tunnel colors={[theme.art[0]!, theme.art[1]!, theme.art[2]!, theme.art[3]!, 'var(--color-violet)']} count={9} className="absolute right-[-13%] top-[-18%] h-[135%] tall:right-[-40%] tall:top-[-10%] tall:h-[62%]" />
      <div className="relative mt-auto">
        <Lead className="mb-2 tall:mb-3">{story.name ? <>@{story.name}, this is<br />your TikTok</> : <>This is your<br />TikTok</>}</Lead>
        <Big text="Wrapped" className="h-15 w-56 tall:h-24 tall:w-84" />
        <Big text={story.title} delay={0.4} className={`mt-2 h-11 tall:mt-3 tall:h-22 ${all ? 'w-40 tall:w-70' : 'w-32 tall:w-56'}`} />
        <Body className="mt-3 tall:mt-5">{coverage(stats) ?? 'There’s no dated activity in this export.'}</Body>
      </div>
    </div>
  )
}
function coverage(stats: SlideProps['stats']) {
  const lines = Object.values(stats.timelines)
  if (!lines.length) return null
  const watch = stats.timelines.watch
  const from = watch?.firstDay ?? Math.min(...lines.map((t) => t.firstDay)), to = watch?.lastDay ?? Math.max(...lines.map((t) => t.lastDay))
  return `${watch ? 'Your watch history here runs' : 'Your activity here runs'} from ${dayLabel(from, true)} to ${dayLabel(to, true)}.`
}

export function Total({ stats, story, theme }: SlideProps) {
  const watch = stats.timelines.watch!
  const each = [1, 2, 5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000].find((n) => watch.total / n <= 60) ?? Math.ceil(watch.total / 60)
  const count = Math.max(1, Math.round(watch.total / each))
  return (
    <div className={pad}>
      <Pile className="tall:hidden" w={300} columns={30} />
      <Pile className="hidden tall:block" w={176} columns={14} />
      <Lead>You watched</Lead>
      <CountBig value={watch.total} format={num} className="mt-2 h-18 w-84 tall:mt-4 tall:h-38 tall:w-86" />
      <Lead delay={0.3} className="mt-2 tall:mt-4">{watch.total === 1 ? 'video' : 'videos'} {story.title === 'All time' ? 'in this export' : `in ${story.title}`}</Lead>
      <div className="mt-2 flex gap-x-8 tall:mt-5 tall:flex-col tall:gap-y-2">
        <Body className="max-w-50 tall:max-w-none">
          You opened TikTok on {num(watch.activeDays)} of {num(watch.coveredDays)} days. That makes {num(watch.total / watch.activeDays)} videos on a day with TikTok.
        </Body>
        <Note className="tall:mt-1">{each === 1 ? 'Every frame below is one video.' : `Every frame below is ${num(each)} videos.`}</Note>
      </div>
    </div>
  )

  /** Every frame stays inside the picture, because the caption says what one is worth. */
  function Pile({ className, w, columns: most }: { className: string; w: number; columns: number }) {
    const random = mulberry(41), columns = Math.min(count, most), rows = Math.ceil(count / columns), rise = 16, h = 30 + (rows - 1) * rise
    return (
      <svg viewBox={`0 0 ${w} ${h}`} className={`absolute inset-x-0 bottom-0 w-full ${className}`} aria-hidden="true" style={{ overflow: 'visible' }}>
        {Array.from({ length: count }, (_, i) => {
          const row = Math.floor(i / columns), x = 9 + ((i % columns) + 0.5) * ((w - 18) / columns) + (random() - 0.5) * 5, y = h - 12 - row * rise + random() * 5, turn = (random() - 0.5) * 64
          return (
            <EnterG key={i} from={{ y: -260 }} delay={0.3 + random() * 0.9} transition={{ type: 'spring', stiffness: 90, damping: 13 }}>
              <Frame x={x} y={y} w={14} rotate={turn} fill={theme.art[Math.floor(random() * theme.art.length)]!} />
            </EnterG>
          )
        })}
      </svg>
    )
  }
}

export function WatchTime({ stats, theme }: SlideProps) {
  const ms = stats.watching!.estimatedMs
  const hours = ms / 3_600_000
  const inDays = hours >= 48
  const units = inDays ? hours / 24 : Math.max(hours, 1)
  const shown = inDays && units < 10 ? Math.round(units * 10) / 10 : Math.round(units)
  const cells = Math.min(Math.ceil(units), 60)
  const columns = Math.ceil(Math.sqrt(cells * 1.5)), rows = Math.ceil(cells / columns)
  const weeks = hours / 40
  return (
    <div className={pad}>
      <svg viewBox={`0 0 ${columns * 10} ${rows * 17.4}`} preserveAspectRatio="xMaxYMid meet" className="absolute right-6 top-[12%] h-[74%] w-40 tall:right-7 tall:top-auto tall:bottom-[8%] tall:h-[30%] tall:w-86" aria-hidden="true">
        {Array.from({ length: cells }, (_, i) => {
          const fill = Math.min(1, units - i), x = (i % columns) * 10 + 5, y = Math.floor(i / columns) * 17.4 + 8.7
          return (
            <EnterG key={i} from={{ scale: 0 }} delay={0.25 + i * 0.02} transition={snappy}>
              <Frame x={x} y={y} w={9} fill={theme.soft} />
              <clipPath id={`day${i}`}><rect x={x - 5} y={y + 8 - 16 * fill} width={10} height={16 * fill + 1} /></clipPath>
              <g clipPath={`url(#day${i})`}><Frame x={x} y={y} w={9} fill={theme.art[i % 3 === 0 ? 1 : 0]!} /></g>
            </EnterG>
          )
        })}
      </svg>
      <Lead>That adds up to about</Lead>
      <Big text={String(shown)} className="mt-2 h-20 w-38 tall:mt-4 tall:h-32 tall:w-70" />
      <Lead delay={0.35} className="mt-2 tall:mt-4">{inDays ? 'days' : shown === 1 ? 'hour' : 'hours'} of watching</Lead>
      <div className="mt-auto max-w-44 tall:mt-5 tall:max-w-none">
        <Body>{weeks >= 1.5 ? `As a job, that’s ${weeks.toFixed(1)} weeks of 40 hours.` : `Your longest sitting ran for about ${duration(stats.watching!.longest.estimatedMs)}.`} {cells === Math.ceil(units) && `Every frame is ${inDays ? '24 hours' : 'an hour'}.`}</Body>
        <Note className="mt-1 tall:mt-2">An estimate from the time between one video and the next. TikTok doesn’t export how long you watched.</Note>
      </div>
    </div>
  )
}

export function Month({ stats, theme }: SlideProps) {
  const { months } = stats.timelines.watch!
  const peak = peakMonth(stats)
  // A long history keeps its twelve best-known months: the year that ends with the last one, or the peak's own year.
  const last = Math.min(Math.max(peak.month + 6, months[0]!.month + 11), months.at(-1)!.month)
  const shown = months.length > 12 ? months.filter((m) => m.month > last - 12 && m.month <= last) : months
  const id = useGradientId()
  // Two drawings, one hidden. A gradient inside a hidden drawing can't be used, so each has its own.
  const slot = 300 / shown.length, w = Math.min(slot * 0.82, 30)
  const severalYears = Math.floor(shown[0]!.month / 12) !== Math.floor(shown.at(-1)!.month / 12)
  return (
    <div className={pad}>
      <Lead>Your biggest month was</Lead>
      <Big text={monthLabel(peak.month)} className="mt-2 h-15 w-84 tall:mt-4 tall:h-30 tall:w-86" />
      <Body className="mt-2 max-w-60 tall:mt-5 tall:max-w-none">{num(peak.count)} videos{severalYears ? ` in ${monthLabel(peak.month, true)}` : ''}, which is {percent(peak.count / stats.timelines.watch!.total)} of everything you watched.{shown.some((m) => m.partial) && ' Outlined months are only partly covered by your export.'}</Body>
      <svg viewBox="0 0 300 92" preserveAspectRatio="xMidYMax meet" className="mt-auto w-full tall:hidden" style={{ maxHeight: '48%' }} aria-hidden="true"><Towers height={74} /></svg>
      <svg viewBox="0 0 300 250" preserveAspectRatio="xMidYMax meet" className="mt-auto hidden w-full tall:block" style={{ maxHeight: '58%' }} aria-hidden="true"><Towers height={222} big /></svg>
    </div>
  )
  function Towers({ height, big = false }: { height: number; big?: boolean }) {
    const fill = big ? `${id}b` : id
    const gap = big ? 2.4 : 1.4, block = big ? 15 : 8, base = height + 4
    return (
      <>
        <defs><Gradient id={fill} stops={['var(--color-butter)', 'var(--color-tang)']} /></defs>
        {shown.map((m, i) => {
          const h = (m.count / peak.count) * height, x = slot * (i + 0.5), n = Math.max(m.count ? 1 : 0, Math.round(h / block)), best = m.month === peak.month
          return (
            <Fragment key={m.month}>
              {Array.from({ length: n }, (_, k) => {
                const part = h / n
                return (
                  <EnterG key={k} from={{ y: -90, opacity: 0 }} delay={0.3 + i * 0.04 + k * 0.035} transition={spring}>
                    <rect x={x - w / 2} y={base - part * (k + 1)} width={w} height={Math.max(part - gap, 1)} rx={2.4} fill={m.partial && !best ? 'none' : best ? `url(#${fill})` : theme.soft} stroke={m.partial ? (best ? theme.art[0] : theme.ink) : 'none'} strokeOpacity={0.55} strokeWidth={m.partial && !best ? 0.9 : 0} />
                  </EnterG>
                )
              })}
              <text x={x} y={base + (big ? 13 : 9)} textAnchor="middle" fontSize={big ? 9.5 : 6.4} fontWeight={best ? 800 : 550} fill={theme.ink}>{monthShort(m.month)}</text>
            </Fragment>
          )
        })}
      </>
    )
  }
}

export function Weekday({ stats, theme }: SlideProps) {
  const averages = stats.timelines.watch!.weekdayAverage
  const best = peakWeekday(stats), max = averages[best]!
  return (
    <div className={`${pad} flex-row items-stretch gap-6 tall:flex-col`}>
      <div className="flex w-28 flex-col tall:w-auto">
        <Lead>{WEEKDAYS[best]}s belong to TikTok</Lead>
        <Body className="mt-3 tall:mt-5">On average {num(max)} videos. A {WEEKDAYS[averages.indexOf(Math.min(...averages))]}, your lightest day, gets {num(Math.min(...averages))}.</Body>
        <Note className="mt-auto tall:mt-2">The longer the name, the more you watched.</Note>
      </div>
      <div className="flex min-h-0 flex-1 flex-col justify-between gap-1.25 tall:mt-4 tall:gap-2.5">
        {WEEKDAYS.map((name, i) => (
          <Enter key={name} from={{ x: '-110%' }} delay={0.15 + i * 0.07} transition={spring} className="flex min-h-0 flex-1 items-center gap-2" style={{ color: i === best ? theme.art[0] : theme.ink }}>
            <Stretch text={name} maxDistortion={9} className="h-full shrink-0" style={{ width: `${Math.max(12, (averages[i]! / max) * 84)}%` }} />
            <span className="fs-18 tall:fs-40 font-[700]" style={{ color: theme.ink }}>{num(averages[i]!)}</span>
          </Enter>
        ))}
      </div>
    </div>
  )
}

export function Hour({ stats, theme }: SlideProps) {
  const { byHour, total } = stats.timelines.watch!
  const best = peakHour(stats), max = byHour[best]!
  const mood = best < 5 ? 'when you should be asleep' : best < 9 ? 'before the day begins' : best < 12 ? 'in the middle of the morning' : best < 17 ? 'in the middle of the day' : best < 21 ? 'once the day is done' : 'when you mean to go to bed'
  return (
    <div className={pad}>
      <svg viewBox="-100 -100 200 200" className="absolute right-[2%] top-1/2 h-[92%] -translate-y-1/2 tall:left-1/2 tall:right-auto tall:top-auto tall:bottom-[6%] tall:h-auto tall:w-[82%] tall:-translate-x-1/2 tall:translate-y-0" aria-hidden="true" style={{ overflow: 'visible' }}>
        {byHour.map((n, h) => {
          const length = 6 + (n / max) * 50
          return (
            <g key={h} transform={`rotate(${h * 15})`}>
              <EnterG from={{ scale: 0 }} delay={0.2 + h * 0.03} transition={spring} style={{ transformOrigin: '0px -34px', transformBox: 'view-box' as never }}>
                <rect x={-3.9} y={-34 - length} width={7.8} height={length} rx={2.2} fill={h === best ? theme.art[2] : h < 6 || h > 20 ? theme.art[0] : theme.art[1]} />
              </EnterG>
            </g>
          )
        })}
        {[0, 6, 12, 18].map((h) => {
          const a = (h * 15 - 90) * (Math.PI / 180)
          return <text key={h} x={Math.cos(a) * 24} y={Math.sin(a) * 25 + 2.4} textAnchor="middle" fontSize={7} fontWeight={700} fill={theme.ink}>{hourLabel(h)}</text>
        })}
      </svg>
      <div className="relative flex h-full w-42 flex-col tall:h-auto tall:w-auto">
        <Lead>You’re most active {mood}</Lead>
        <Big text={hourLabel(best)} className="mt-4 h-19 w-40 tall:mt-4 tall:h-24 tall:w-74" />
        <Body className="mt-4 tall:mt-5">{num(max)} videos between {hourLabel(best)} and {hourLabel((best + 1) % 24)}. That’s {percent(max / total)} of them all in one hour of the day.</Body>
        <Note className="mt-auto tall:hidden">In {stats.timeZone.replace(/_/g, ' ')} time</Note>
      </div>
    </div>
  )
}

export function Streak({ stats, theme }: SlideProps) {
  const { streak, coveredDays } = stats.timelines.watch!
  const links = Math.min(streak.length, 60)
  const every = streak.length >= coveredDays
  return (
    <div className={pad}>
      <Chain className="inset-x-0 bottom-[3%] h-[33%] tall:hidden" w={400} h={72} waves={2.5} />
      <Chain className="inset-x-0 bottom-[6%] hidden h-[44%] tall:block" w={180} h={150} waves={1.5} />
      <div className="flex items-end gap-5 tall:block">
        <div><Lead>Your longest run</Lead><CountBig value={streak.length} format={num} className="mt-2 h-22 w-44 tall:mt-4 tall:h-46 tall:w-80" /></div>
        <div className="pb-2 tall:mt-4 tall:pb-0">
          <Lead delay={0.35}>days in a row</Lead>
          <Body className="mt-2 max-w-38 tall:mt-4 tall:max-w-none">{every ? 'You didn’t miss a single day in this export.' : `From ${dayLabel(streak.from)} to ${dayLabel(streak.to)}, at least one video every day.`}</Body>
        </div>
      </div>
    </div>
  )
  function Chain({ className, w, h, waves }: { className: string; w: number; h: number; waves: number }) {
    const size = Math.min(26, (w / links) * 2.6)
    return (
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet" className={`absolute w-full ${className}`} aria-hidden="true" style={{ overflow: 'visible' }}>
        {Array.from({ length: links }, (_, i) => {
          const p = (i + 0.5) / links, a = p * Math.PI * 2 * waves
          return (
            <EnterG key={i} from={{ scale: 0 }} delay={0.3 + p * 1.1} transition={snappy}>
              <Frame x={p * w} y={h / 2 + Math.sin(a) * h * 0.26} w={size} rotate={Math.cos(a) * 38} fill={theme.art[i % theme.art.length]!} />
            </EnterG>
          )
        })}
      </svg>
    )
  }
}

