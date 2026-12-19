import { CATEGORY_LABEL, type Category } from '../../lib/model/types'
import { dayLabel, monthLabel, num, percent, plural } from '../../lib/format'
import { dayOf, makeLocal } from '../../lib/stats/time'
import { Frame } from '../../ui/Frame'
import { Stretch } from '../../ui/Stretch'
import { Enter, EnterG, spring, swift } from '../../ui/motion'
import { Big, Body, CountBig, Lead, Note, pad, type SlideProps } from './parts'

const VERB = { watch: 'watched', like: 'liked', favorite: 'saved' } as const

export function Creators({ stats, theme }: SlideProps) {
  const { items, identified, total, source } = stats.creators!
  const [first, ...rest] = items.slice(0, 5)
  return (
    <div className={pad}>
      <Lead>Nobody kept you watching like</Lead>
      <Enter from={{ opacity: 0, scale: 0.9 }} delay={0.2} className="mt-2 h-15 w-86 tall:mt-5 tall:h-22" style={{ color: theme.art[0] }}><Stretch text={`@${first!.label}`} className="size-full" /></Enter>
      <Body className="mt-2 tall:mt-4" delay={0.4}>You {VERB[source]} {plural(first!.count, 'video')} of theirs.</Body>
      <div className="mt-auto flex flex-col gap-1 [--k:1] tall:gap-4 tall:[--k:2]">
        {rest.map((c, i) => (
          <Enter key={c.label} from={{ opacity: 0, x: 80 }} delay={0.6 + i * 0.1} transition={spring} className="flex items-baseline gap-3">
            <span className="regular min-w-0 truncate" style={{ fontSize: `calc(var(--u) * ${3.4 - i * 0.35} * var(--k, 1))` }}>@{c.label}</span>
            <span className="fs-19 tall:fs-40 font-[600]">{num(c.count)}</span>
          </Enter>
        ))}
      </div>
      {identified < total * 0.95 && <Note className="mt-3">Your export names the creator for {percent(identified / total)} of the videos you {VERB[source]}. The ranking counts those.</Note>}
    </div>
  )
}

export function Topics({ stats }: SlideProps) {
  const { items, videos, source } = stats.topics!
  const top = items.slice(0, 5), max = top[0]!.count
  return (
    <div className={`${pad} flex-row gap-6 tall:flex-col`}>
      <div className="flex w-30 flex-col tall:w-auto">
        <Lead>What you {source === 'liked' ? 'liked' : 'watched'} had a theme: #{top[0]!.label}</Lead>
        <Body className="mt-3 tall:mt-5">It was on {plural(max, 'video')} you {source}.</Body>
        <Note className="mt-auto tall:mt-2">From the hashtags on {plural(videos, 'video')}. Catch-all tags like #fyp don’t count.</Note>
      </div>
      <div className="flex min-h-0 flex-1 items-end gap-2">
        {top.map((t, i) => {
          const part = Math.max(0.08, t.count / max), inside = part >= 0.58
          const label = <span className="narrow fs-38 max-h-full truncate leading-none [writing-mode:vertical-rl] tall:fs-72">#{t.label}</span>
          return (
            <Enter key={t.label} from={{ y: '110%' }} delay={0.2 + i * 0.09} transition={spring} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
              {!inside && <div className="flex min-h-0 flex-1 items-end">{label}</div>}
              <div className="flex w-full shrink-0 flex-col items-center justify-between rounded-[calc(var(--u)*2)] py-2 text-white" style={{ height: `${part * 100}%`, background: ['var(--color-violet)', 'var(--color-blue)', 'var(--color-grape)'][i % 3] }}>
                <div className="min-h-0 flex-1">{inside && label}</div>
                {part > 0.14 && <span className="fs-18 font-[700] tall:fs-40">{num(t.count)}</span>}
              </div>
            </Enter>
          )
        })}
      </div>
    </div>
  )
}

export function Searches({ stats, theme }: SlideProps) {
  const { items, total, unique } = stats.searches!
  const [first, ...rest] = items.slice(0, 5)
  const repeated = first!.count > 1
  return (
    <div className={pad}>
      <Lead>{repeated ? 'The thing you couldn’t stop looking up' : 'You never searched for the same thing twice'}</Lead>
      <Enter from={{ scaleX: 0.2, opacity: 0 }} to={{ scaleX: 1 }} delay={0.15} transition={spring} style={{ background: theme.art[0], transformOrigin: 'left' }} className="mt-3 flex h-12 w-88 items-center gap-3 rounded-[calc(var(--u)*7.5)] px-5 text-white tall:mt-7 tall:h-26 tall:w-86 tall:rounded-[calc(var(--u)*9)] tall:px-6">
        <svg viewBox="0 0 24 24" className="h-6 shrink-0 tall:h-11" aria-hidden="true"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" strokeWidth="3" /><path d="m15 15 6 6" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
        <Big text={clip(first!.label)} delay={0.5} className="h-5.5 min-w-0 flex-1 tall:h-9" />
      </Enter>
      <Body className="mt-3 tall:mt-6">{repeated ? `${num(first!.count)} times` : 'This was one of them'}. In total you made {plural(total, 'search', 'searches')} for {plural(unique, 'different thing')}.</Body>
      <ol className="mt-auto flex flex-col gap-0.5 tall:gap-4">
        {rest.map((s, i) => (
          <Enter key={s.label} from={{ opacity: 0, y: 30 }} delay={0.8 + i * 0.1} transition={spring} className="flex items-baseline gap-3">
            <span className="regular fs-29 min-w-0 truncate pb-0.5 tall:fs-64">{s.label}</span>
            {repeated && <span className="fs-19 font-[650] tall:fs-40">{num(s.count)}</span>}
          </Enter>
        ))}
      </ol>
    </div>
  )
}
const clip = (text: string) => ([...text].length > 34 ? `${[...text].slice(0, 32).join('').trimEnd()}…` : text)

export function Favorites({ stats, theme }: SlideProps) {
  const timeline = stats.timelines.favorite!
  const local = makeLocal(stats.timeZone)
  const cards = Math.min(timeline.total, 13)
  const peak = timeline.months.reduce((a, b) => (b.count > a.count ? b : a))
  const { first, latest } = stats.favorites!
  return (
    <div className={pad}>
      <svg viewBox="-100 -120 200 140" className="absolute bottom-[-4%] right-[-9%] h-[80%] tall:bottom-[2%] tall:right-auto tall:left-1/2 tall:h-auto tall:w-[112%] tall:-translate-x-1/2" aria-hidden="true" style={{ overflow: 'visible' }}>
        {Array.from({ length: cards }, (_, i) => {
          const angle = cards === 1 ? 0 : -58 + (116 / (cards - 1)) * i
          return (
            <EnterG key={i} from={{ rotate: -80, opacity: 0 }} to={{ rotate: 0 }} delay={0.2 + i * 0.05} transition={spring} style={{ transformOrigin: '0px 20px', transformBox: 'view-box' as never }}>
              <g transform={`rotate(${angle} 0 20)`}><Frame y={-52} w={34} fill={theme.art[i % theme.art.length]!} /></g>
            </EnterG>
          )
        })}
      </svg>
      <div className="relative flex h-full w-38 flex-col tall:h-auto tall:w-auto">
        <Lead>You saved</Lead>
        <CountBig value={timeline.total} format={num} className="mt-2 h-20 w-36 tall:mt-4 tall:h-38 tall:w-80" />
        <Lead delay={0.3} className="mt-2 tall:mt-4">{timeline.total === 1 ? 'video to come back to' : 'videos to come back to'}</Lead>
        <Body className="mt-3 tall:mt-5">
          {timeline.total > 3 && timeline.months.length > 1 ? `${monthLabel(peak.month)} was your month for keeping things, with ${num(peak.count)}. ` : ''}
          {first && latest && first.t !== latest.t ? `The first was on ${dayLabel(dayOf(local(first.t)))}, the last on ${dayLabel(dayOf(local(latest.t)))}.` : ''}
        </Body>
      </div>
    </div>
  )
}

const ACTIONS: { category: Category; one: string; many: string }[] = [
  { category: 'like', one: 'like', many: 'likes' }, { category: 'favorite', one: 'save', many: 'saves' }, { category: 'comment', one: 'comment', many: 'comments' },
  { category: 'share', one: 'share', many: 'shares' }, { category: 'repost', one: 'repost', many: 'reposts' }, { category: 'following', one: 'new follow', many: 'new follows' },
]
export function Interactions({ stats, theme }: SlideProps) {
  const shown = ACTIONS.flatMap((a) => { const n = stats.totals[a.category]; return n ? [{ ...a, n }] : [] }).sort((a, b) => b.n - a.n).slice(0, 4)
  const zero = ACTIONS.slice(0, 5).filter((a) => stats.totals[a.category] === 0)
  const max = shown[0]!.n, { likeRate } = stats
  return (
    <div className={pad}>
      <Lead>{max === shown[0]!.n && shown[0]!.category === 'like' ? 'You don’t just watch. You like.' : `You had ${num(max)} ${max === 1 ? shown[0]!.one : shown[0]!.many} in you.`}</Lead>
      <Body className="mt-2 max-w-60 tall:mt-5 tall:max-w-none">
        {likeRate && likeRate.likes > 0 ? `One in ${num(likeRate.watched / likeRate.likes)} videos got a like.` : ''}
        {zero.length > 0 ? ` Your export lists no ${zero.map((z) => z.many).join(' or ')} for this period.` : ''}
      </Body>
      <div className="mt-auto flex items-end gap-4 tall:gap-3">
        {shown.map((a, i) => (
          // The area shows the number, so both sides grow with its square root.
          <div key={a.category} className="flex flex-col gap-1.5 tall:gap-2.5" aria-label={`${CATEGORY_LABEL[a.category]}: ${a.n}`}>
            <Enter from={{ scaleY: 0 }} to={{ scaleY: 1 }} delay={0.2 + i * 0.1} transition={spring} style={{ transformOrigin: 'bottom', ['--s' as string]: Math.sqrt(a.n / max), background: theme.art[i % theme.art.length] }} className="h-[calc(var(--u)*27*var(--s))] w-[calc(var(--u)*15.2*var(--s))] rounded-[calc(var(--u)*3.2*var(--s))] tall:h-[calc(var(--u)*54*var(--s))] tall:w-[calc(var(--u)*30.4*var(--s))]" />
            <Enter from={{ opacity: 0 }} delay={0.5 + i * 0.1} transition={swift}>
              <div className="wide fs-30 tall:fs-50">{num(a.n)}</div>
              <div className="fs-18 mt-0.5 font-[600] tall:fs-38">{a.n === 1 ? a.one : a.many}</div>
            </Enter>
          </div>
        ))}
      </div>
    </div>
  )
}
