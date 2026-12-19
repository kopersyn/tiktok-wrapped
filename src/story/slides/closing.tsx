import { hourLabel, monthLabel, num, short } from '../../lib/format'
import { mulberry } from '../../lib/random'
import { WEEKDAYS } from '../../lib/stats/time'
import { Frame, Tunnel } from '../../ui/Frame'
import { Stretch } from '../../ui/Stretch'
import { Enter, EnterG, snappy, spring } from '../../ui/motion'
import { peakHour, peakMonth, peakWeekday, type Story } from '../buildStory'
import type { Stats } from '../../lib/stats/compute'
import { Body, Note, pad, type SlideProps } from './parts'

export function InsightSlide({ slide, theme }: SlideProps) {
  const insight = slide.insight!
  return (
    <div className={pad}>
      <div className="absolute inset-y-0 right-0 w-[46%] tall:inset-x-0 tall:bottom-[5%] tall:top-auto tall:h-[48%] tall:w-full"><Art {...insight} colors={theme.art} soft={theme.soft} /></div>
      <div className="relative flex h-full w-52 flex-col justify-center tall:h-auto tall:w-auto">
        <Enter from={{ opacity: 0, y: 60 }} transition={spring} className="narrow fs-80 tall:fs-145">{insight.headline}</Enter>
        <Body className="mt-4 max-w-46 tall:mt-6 tall:max-w-none" delay={0.4}>{insight.detail}</Body>
        {insight.note && <Note className="mt-2 max-w-46 tall:mt-3 tall:max-w-none">{insight.note}</Note>}
      </div>
    </div>
  )
}

function Art({ art, level = 0.5, labels, colors, soft }: { art: string; level?: number; labels?: [string, string]; colors: string[]; soft: string }) {
  const svg = { viewBox: '-100 -100 200 200', className: 'size-full', 'aria-hidden': true, style: { overflow: 'visible' as const } }
  const random = mulberry(9)
  switch (art) {
    case 'tunnel': return <Tunnel colors={colors} count={10} twist={17} className="size-full scale-110" />
    case 'ladder': return (
      <svg {...svg}>{Array.from({ length: 9 }, (_, i) => (
        <EnterG key={i} from={{ y: 220 }} delay={0.1 + i * 0.07} transition={spring}><Frame x={-52 + i * 13} y={92 - i * 24} w={30} rotate={i % 2 ? 9 : -9} fill={colors[i % colors.length]!} /></EnterG>
      ))}</svg>
    )
    // A hundred videos, of which `level` lit up.
    case 'night': return (
      <svg {...svg}>{Array.from({ length: 100 }, (_, i) => (
        <EnterG key={i} from={{ scale: 0 }} delay={0.1 + ((i % 10) + Math.floor(i / 10)) * 0.04} transition={snappy}><Frame x={-67 + (i % 10) * 15} y={-81 + Math.floor(i / 10) * 18} w={8.8} fill={i < Math.round(level * 100) ? colors[2]! : soft} /></EnterG>
      ))}</svg>
    )
    case 'loop': return (
      <svg {...svg}>{Array.from({ length: 14 }, (_, i) => (
        <EnterG key={i} from={{ scale: 0, rotate: -120 }} delay={i * 0.06} transition={spring}><g transform={`rotate(${(360 / 14) * i})`}><Frame y={-58} w={25} rotate={62} fill={colors[i % colors.length]!} /></g></EnterG>
      ))}</svg>
    )
    case 'burst': return (
      <svg {...svg}>{Array.from({ length: 26 }, (_, i) => {
        const far = 34 + random() * 62, w = 9 + random() * 15
        return <g key={i} transform={`rotate(${(360 / 26) * i})`}><EnterG from={{ y: far, scale: 0 }} delay={0.15 + random() * 0.2} transition={spring}><Frame y={-far} w={w} fill={colors[i % colors.length]!} /></EnterG></g>
      })}<EnterG from={{ scale: 0 }} transition={snappy}><Frame w={34} fill={colors[0]!} /></EnterG></svg>
    )
    // Two frames whose areas stand for the two sides.
    default: {
      const a = Math.sqrt(Math.max(level, 0.02)), b = Math.sqrt(1 - level), k = 76 / Math.max(a, b)
      return (
        <svg {...svg}>
          <EnterG from={{ y: 220 }} delay={0.15} transition={spring}><Frame x={-44} y={70 - (a * k * 16) / 18} w={a * k} fill={colors[1]!} /></EnterG>
          <EnterG from={{ y: 220 }} delay={0.3} transition={spring}><Frame x={40} y={70 - (b * k * 16) / 18} w={b * k} fill={colors[0]!} /></EnterG>
          {labels?.map((text, i) => <text key={text} x={i ? 40 : -44} y={86} textAnchor="middle" fontSize={10} fontWeight={700} fill="currentColor">{text}</text>)}
        </svg>
      )
    }
  }
}

interface Fact { label: string; value: string; background: string; ink: string }

/** The five facts most worth showing, from what there is. Search terms stay out: this is the slide people post. */
export function summaryFacts(stats: Stats, story: Story): Fact[] {
  const facts: Omit<Fact, 'background' | 'ink'>[] = []
  const { watch } = stats.timelines
  const has = (kind: string) => story.slides.some((s) => s.kind === kind)
  if (watch) facts.push({ label: watch.total === 1 ? 'video watched' : 'videos watched', value: num(watch.total) })
  if (stats.watching) {
    const hours = stats.watching.estimatedMs / 3_600_000
    facts.push({ label: 'spent watching, roughly', value: hours >= 48 ? `${num(hours / 24)} days` : hours >= 1.5 ? `${num(hours)} hours` : `${num(hours * 60)} min` })
  }
  if (has('month')) facts.push({ label: 'biggest month', value: monthLabel(peakMonth(stats).month) })
  if (has('weekday')) facts.push({ label: 'favorite day', value: WEEKDAYS[peakWeekday(stats)]! })
  if (has('hour')) facts.push({ label: 'peak hour', value: hourLabel(peakHour(stats)) })
  if (has('streak')) facts.push({ label: 'longest streak', value: `${num(watch!.streak.length)} days` })
  for (const [category, label] of [['like', 'likes given'], ['favorite', 'videos saved'], ['search', 'searches'], ['comment', 'comments'], ['share', 'shares']] as const) {
    const n = stats.totals[category]
    if (facts.length < 5 && n) facts.push({ label, value: short(n) })
  }
  const c = (name: string) => `var(--color-${name})`
  const colors = [[c('flare'), c('grape')], [c('tang'), c('grape')], [c('butter'), c('grape')], [c('mint'), c('grape')], [c('blue'), c('white')], [c('violet'), c('white')]] as const
  return facts.slice(0, 6).map((fact, i) => ({ ...fact, background: colors[i]![0], ink: colors[i]![1] }))
}

export function Summary({ stats, story }: SlideProps) {
  const facts = summaryFacts(stats, story)
  return (
    <div className="absolute inset-0 flex tall:flex-col">
      <Enter from={{ opacity: 0 }} className="flex w-24 shrink-0 flex-col justify-between p-4 tall:h-38 tall:w-auto tall:flex-row tall:items-end tall:px-7 tall:pt-12 tall:pb-5">
        <div className="narrow fs-40 pt-1.5 tall:fs-75 tall:pt-0">{story.name && <Stretch text={`@${story.name}`} maxDistortion={1.2} className="mb-1.5 h-4 w-16 tall:mb-2.5 tall:h-7 tall:w-48" />}TikTok Wrapped</div>
        <Stretch text={story.title} className="h-9 w-16 tall:h-13 tall:w-30" />
      </Enter>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {facts.map((fact, i) => (
          <Enter key={fact.label} from={{ x: '100%' }} delay={0.15 + i * 0.1} transition={{ type: 'spring', stiffness: 120, damping: 20 }} className="flex min-h-0 flex-1 items-center gap-4 px-4 py-1.25 tall:flex-col tall:items-stretch tall:justify-center tall:gap-1.5 tall:px-7 tall:py-2.5" style={{ background: fact.background, color: fact.ink, marginBottom: -1 }}>
            <div className="fs-17 w-13 shrink-0 font-[650] leading-tight tall:fs-37 tall:w-auto">{fact.label}</div>
            <Stretch text={fact.value} maxDistortion={2.2} className="h-full min-h-0 min-w-0 flex-1" />
          </Enter>
        ))}
      </div>
    </div>
  )
}
