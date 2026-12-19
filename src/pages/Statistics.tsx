import { useDeferredValue, useMemo, useState, type ReactNode } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { dayLabel, duration, hourLabel, monthLabel, monthShort, num, percent, plural, short } from '../lib/format'
import { generateInsights } from '../lib/insights/engine'
import { CATEGORY_LABEL, CATEGORY_NOUN, type Category } from '../lib/model/types'
import { computeStats, indexOfMax, type Range, type Stats, type Timeline } from '../lib/stats/compute'
import { DAY, WEEKDAYS, dayFrom, dayFromIso, isoDay, monthOf, weekdayOf, yearOf } from '../lib/stats/time'
import { useStore } from '../state/store'
import { Credit } from '../ui/Credit'
import { Nav, SampleBar } from '../ui/Nav'

const MAIN = 'var(--color-violet)', PEAK = 'var(--color-flare)'
const SERIES: Category[] = ['watch', 'like', 'favorite', 'search', 'comment', 'share', 'repost', 'live']
const tick = { fill: 'var(--color-grape)', fontSize: 13 }

export default function Statistics() {
  const { dataset, extent, timeZone, period } = useStore()
  const whole = extent ?? { from: 0, to: 0 }
  const clamp = (r: Range): Range => ({ from: Math.max(r.from, whole.from), to: Math.min(r.to, whole.to) })
  const [range, setRange] = useState<Range>(() => (period === 'all' ? whole : clamp({ from: dayFrom(period, 0, 1), to: dayFrom(period, 11, 31) })))
  const available = SERIES.filter((c) => dataset!.report[c].first !== null)
  const [category, setCategory] = useState<Category>(available[0] ?? 'watch')
  const settled = useDeferredValue(range)
  const stats = useMemo(() => computeStats(dataset!, settled, timeZone), [dataset, settled, timeZone])
  const insights = useMemo(() => generateInsights(stats), [stats])
  const line = stats.timelines[category]
  const unit = CATEGORY_NOUN[category]
  const years: number[] = []
  for (let y = yearOf(whole.to); y >= yearOf(whole.from); y--) years.push(y)
  const presets: [string, Range][] = [
    ['Everything', whole],
    ...years.slice(0, 4).map((y): [string, Range] => [String(y), clamp({ from: dayFrom(y, 0, 1), to: dayFrom(y, 11, 31) })]),
    ['Last 90 days', clamp({ from: whole.to - 89, to: whole.to })], ['Last 30 days', clamp({ from: whole.to - 29, to: whole.to })],
  ]

  return (
    <main className="min-h-dvh bg-lilac pb-24">
      <SampleBar />
      <Nav />
      <div className="px-5 sm:px-10">
        <h1 className="narrow mt-6 text-[clamp(3rem,8vw,6.5rem)]">All your numbers</h1>
        {!extent ? <p className="mt-6 max-w-[50ch] text-lg">Nothing in this export has a date, so there’s nothing to chart.</p> : (
          <>
            <div className="sticky top-0 z-20 -mx-5 mt-6 flex flex-col gap-3 bg-lilac px-5 py-3 sm:-mx-10 sm:px-10 xl:flex-row xl:items-center xl:justify-between">
              <div role="radiogroup" aria-label="What to chart" className="-mx-1 flex gap-1 overflow-x-auto px-1 py-1">
                {available.map((c) => <button key={c} role="radio" aria-checked={category === c} onClick={() => setCategory(c)} className="regular min-h-11 shrink-0 rounded-xl px-3.5 text-[0.95rem] hover:bg-haze aria-checked:bg-grape aria-checked:text-white">{CATEGORY_LABEL[c]}</button>)}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[0.95rem]">
                <select aria-label="Date range" className="h-11 rounded-xl border-2 border-grape bg-white px-2" value={presets.findIndex(([, r]) => r.from === range.from && r.to === range.to)} onChange={(e) => { const p = presets[Number(e.target.value)]; if (p) setRange(p[1]) }}>
                  <option value={-1} disabled>Custom</option>{presets.map(([label], i) => <option key={label} value={i}>{label}</option>)}
                </select>
                {(['from', 'to'] as const).map((end) => (
                  <label key={end} className="flex items-center gap-2">{end}
                    <input type="date" className="h-11 rounded-xl border-2 border-grape bg-white px-2" value={isoDay(range[end])} min={isoDay(end === 'to' ? range.from : whole.from)} max={isoDay(end === 'from' ? range.to : whole.to)}
                      onChange={(e) => { const day = dayFromIso(e.target.value); if (!Number.isNaN(day) && day >= whole.from && day <= whole.to) setRange((r) => { const next = { ...r, [end]: day }; return next.from <= next.to ? next : r }) }} />
                  </label>
                ))}
              </div>
            </div>

            {line ? <Charts line={line} stats={stats} category={category} unit={unit} /> : (
              <p className="regular mt-16 max-w-[26ch] text-3xl">No {unit} between {dayLabel(settled.from, true)} and {dayLabel(settled.to, true)}. Pick a wider range.</p>
            )}
            <Searches stats={stats} />
            <Engagement stats={stats} />
            <People stats={stats} />
            {insights.length > 0 && (
              <Section title="What stands out" text="Worked out from the dates you picked.">
                <ul className="mt-8 grid gap-x-12 gap-y-9 md:grid-cols-2 xl:grid-cols-3">
                  {insights.map((i) => <li key={i.id}><h3 className="regular text-2xl">{i.headline}</h3><p className="mt-2 max-w-[46ch] leading-relaxed">{i.detail}</p>{i.note && <p className="mt-1 max-w-[50ch] text-[0.95rem]">{i.basis === 'estimated' ? 'Estimate. ' : i.basis === 'derived' ? 'Derived. ' : ''}{i.note}</p>}</li>)}
                </ul>
              </Section>
            )}
            <p className="mt-16 max-w-[70ch] text-[0.95rem]">Times are in {timeZone.replace(/_/g, ' ')}. Days before and after your file’s coverage are unknown, not zero.</p>
          </>
        )}
      </div>
      <footer className="px-5 pt-12 sm:px-10"><Credit /></footer>
    </main>
  )
}

function Charts({ line, stats, category, unit }: { line: Timeline; stats: Stats; category: Category; unit: string }) {
  const days = line.lastDay - line.firstDay + 1
  const step = days <= 70 ? 'day' : days <= 750 ? 'week' : 'month'
  const series = useMemo(() => bucket(line, step), [line, step])
  const months = line.months.map((m) => ({ name: line.months.length > 12 ? `${monthShort(m.month)} ’${String(Math.floor(m.month / 12)).slice(2)}` : monthShort(m.month), full: `${monthLabel(m.month, true)}${m.partial ? ', partly covered' : ''}`, value: m.count, partial: m.partial }))
  const weekdays = WEEKDAYS.map((name, i) => ({ name: name.slice(0, 3), full: `Average ${name}`, value: Math.round(line.weekdayAverage[i]! * 10) / 10 }))
  const hours = line.byHour.map((value, h) => ({ name: hourLabel(h), full: `${hourLabel(h)} to ${hourLabel((h + 1) % 24)}`, value }))
  const watching = category === 'watch' ? stats.watching : null
  return (
    <>
      <dl className="mt-8 flex flex-wrap gap-x-12 gap-y-6">
        <Figure big value={num(line.total)} label={unit} />
        <Figure value={`${num(line.activeDays)} of ${num(line.coveredDays)}`} label="days with at least one" />
        <Figure value={short(Math.round((line.total / line.activeDays) * 10) / 10)} label="on a day with any" />
        <Figure value={plural(line.streak.length, 'day')} label={line.streak.length > 1 ? `longest streak, ${dayLabel(line.streak.from)} to ${dayLabel(line.streak.to)}` : 'longest streak'} />
        {watching && <Figure value={`about ${duration(watching.estimatedMs)}`} label={`watching, an estimate over ${plural(watching.sessions, 'sitting')}`} />}
      </dl>

      <Section title="Over time" text={`${unit[0]!.toUpperCase()}${unit.slice(1)} per ${step}. The busiest day was ${dayLabel(line.busiest.day, true)}, with ${num(line.busiest.count)}.${step === 'day' ? '' : ` The first and last ${step} can be incomplete.`}`} table={{ head: [step === 'day' ? 'Day' : step === 'week' ? 'Week of' : 'Month', CATEGORY_LABEL[category]], rows: series.map((s) => [s.full, num(s.value)]) }}>
        <Chart height={300}>
          <AreaChart data={series} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--color-haze)" />
            <XAxis dataKey="name" tick={tick} tickLine={false} axisLine={false} minTickGap={36} />
            <YAxis tick={tick} tickLine={false} axisLine={false} width={52} tickFormatter={short} allowDecimals={false} />
            <Tooltip content={<Tip unit={unit} />} cursor={{ stroke: 'var(--color-grape)' }} />
            <Area dataKey="value" type="monotone" stroke={MAIN} strokeWidth={2} fill={MAIN} fillOpacity={0.1} activeDot={{ r: 5, stroke: 'var(--color-lilac)', strokeWidth: 2 }} animationDuration={500} />
          </AreaChart>
        </Chart>
      </Section>

      <Section title="Calendar" text="One frame for each day. Darker means more, and outlined days have none."><Calendar line={line} unit={unit} /></Section>

      <div className="grid gap-x-14 xl:grid-cols-2">
        {months.length > 1 && <Section title="By month" text={months.some((m) => m.partial) ? 'Lighter months are only partly covered.' : undefined} table={{ head: ['Month', CATEGORY_LABEL[category]], rows: months.map((m) => [m.full, num(m.value)]) }}><Bars data={months} unit={unit} /></Section>}
        <Section title="By day of the week" text="Average per calendar day." table={{ head: ['Day', 'Average'], rows: weekdays.map((d, i) => [WEEKDAYS[i]!, String(d.value)]) }}><Bars data={weekdays} unit={unit} /></Section>
      </div>
      <Section title="By hour" table={{ head: ['Hour', CATEGORY_LABEL[category]], rows: hours.map((h) => [h.full, num(h.value)]) }}><Bars data={hours} unit={unit} /></Section>
      <Section title="The shape of your week" text="Every hour of every weekday. Darker means more."><Week line={line} unit={unit} /></Section>
    </>
  )
}

function bucket(line: Timeline, step: 'day' | 'week' | 'month') {
  const counts = new Map<number, number>()
  const keyOf = (day: number) => (step === 'day' ? day : step === 'week' ? day - weekdayOf(day) : monthOf(day))
  // Every bucket in the span exists, so quiet stretches show as quiet and don't vanish.
  for (let day = line.firstDay; day <= line.lastDay; day++) counts.set(keyOf(day), (counts.get(keyOf(day)) ?? 0) + (line.byDay.get(day) ?? 0))
  return [...counts].map(([key, value]) => step === 'month'
    ? { name: `${monthShort(key)} ’${String(Math.floor(key / 12)).slice(2)}`, full: monthLabel(key, true), value }
    : { name: `${monthShort(monthOf(key))} ${new Date(key * DAY).getUTCDate()}`, full: `${step === 'week' ? 'Week of ' : ''}${dayLabel(key, true)}`, value })
}

interface Point { name: string; full: string; value: number; partial?: boolean }
function Bars({ data, unit }: { data: Point[]; unit: string }) {
  const best = indexOfMax(data.map((d) => d.value))
  return (
    <Chart height={250}>
      <BarChart data={data} margin={{ top: 24, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--color-haze)" />
        <XAxis dataKey="name" tick={tick} tickLine={false} axisLine={false} minTickGap={6} />
        <YAxis tick={tick} tickLine={false} axisLine={false} width={52} tickFormatter={short} />
        <Tooltip content={<Tip unit={unit} />} cursor={{ fill: 'var(--color-haze)', opacity: 0.6 }} />
        <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={24} animationDuration={500}>
          {data.map((d, i) => <Cell key={d.name} fill={i === best ? PEAK : MAIN} fillOpacity={d.partial ? 0.45 : 1} />)}
          <LabelList dataKey="value" content={({ x, y, width, index, value }) => index === best ? <text x={Number(x) + Number(width) / 2} y={Number(y) - 8} textAnchor="middle" fill="var(--color-grape)" fontSize={14} fontWeight={750}>{num(Number(value))}</text> : null} />
        </Bar>
      </BarChart>
    </Chart>
  )
}
const Chart = ({ height, children }: { height: number; children: React.ReactElement }) => <div style={{ height }} className="mt-5"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div>

function Tip({ active, payload, unit }: { active?: boolean; payload?: { payload: Point }[]; unit: string }) {
  const point = payload?.[0]?.payload
  return active && point ? <div className="rounded-xl bg-grape px-3.5 py-2.5 text-white"><div className="text-[0.95rem]">{point.full}</div><div className="regular text-lg">{num(point.value) === String(point.value) || point.value >= 100 ? num(point.value) : point.value} <span className="font-sans text-[0.95rem]">{unit}</span></div></div> : null
}

/** One hue, light to dark. The square root keeps one wild day from washing out all others. */
const shade = (value: number, max: number) => (value === 0 ? 'transparent' : `color-mix(in oklab, var(--color-grape) ${Math.round(Math.max(0, Math.sqrt(value / max) - 0.55) * 200)}%, color-mix(in oklab, var(--color-violet) ${Math.round(Math.min(1, 0.16 + Math.sqrt(value / max) * 1.1) * 100)}%, var(--color-haze)))`)

function Calendar({ line, unit }: { line: Timeline; unit: string }) {
  const [at, setAt] = useState<number | null>(null)
  const years: number[] = []
  for (let y = yearOf(line.lastDay); y >= yearOf(line.firstDay); y--) years.push(y)
  const max = line.busiest.count
  return (
    <div className="mt-4" onPointerLeave={() => setAt(null)}>
      <p className="min-h-7 font-[650]" aria-live="off">{at !== null ? `${WEEKDAYS[weekdayOf(at)]}, ${dayLabel(at, true)}: ${num(line.byDay.get(at) ?? 0)} ${unit}` : 'Point at a day to see its count.'}</p>
      {years.map((year) => {
        const first = dayFrom(year, 0, 1), offset = weekdayOf(first), from = Math.max(first, line.firstDay), to = Math.min(dayFrom(year, 11, 31), line.lastDay)
        const cells = []
        for (let day = from; day <= to; day++) {
          const i = day - first + offset, n = line.byDay.get(day) ?? 0
          cells.push(<rect key={day} data-day={day} x={Math.floor(i / 7) * 14 + 0.5} y={18 + (i % 7) * 20 + 0.5} width={10.5} height={17} rx={2.4} fill={shade(n, max)} stroke={n === 0 || day === at ? 'var(--color-grape)' : 'none'} strokeOpacity={day === at ? 1 : 0.22} strokeWidth={day === at ? 1.6 : 1} />)
        }
        return (
          <div key={year} className="mt-3 overflow-x-auto pb-2">
            <svg viewBox="0 0 744 160" className="w-full min-w-[46rem]" role="img" aria-label={`${unit} per day in ${year}`} onPointerMove={(e) => { const day = (e.target as SVGElement).dataset.day; if (day) setAt(Number(day)) }} onClick={(e) => { const day = (e.target as SVGElement).dataset.day; if (day) setAt(Number(day)) }}>
              {Array.from({ length: 12 }, (_, m) => <text key={m} x={Math.floor((dayFrom(year, m, 1) - first + offset + 6) / 7) * 14} y={11} fontSize={10.5} fontWeight={600} fill="var(--color-grape)">{m === 0 && years.length > 1 ? `${year}` : monthShort(m)}</text>)}
              {cells}
            </svg>
          </div>
        )
      })}
    </div>
  )
}

function Week({ line, unit }: { line: Timeline; unit: string }) {
  const [at, setAt] = useState<[number, number] | null>(null)
  const max = Math.max(...line.week.flat())
  return (
    <div className="mt-4 overflow-x-auto" onPointerLeave={() => setAt(null)}>
      <p className="min-h-7 font-[650]">{at ? `${WEEKDAYS[at[0]]}, ${hourLabel(at[1])} to ${hourLabel((at[1] + 1) % 24)}: ${num(line.week[at[0]]![at[1]]!)} ${unit}` : 'Point at an hour to see its count.'}</p>
      <div className="mt-2 grid min-w-[40rem] grid-cols-[3rem_repeat(24,minmax(0,1fr))] gap-0.5">
        {line.week.map((row, d) => [
          <span key={`l${d}`} className="self-center text-[0.9rem] font-[600]">{WEEKDAYS[d]!.slice(0, 3)}</span>,
          ...row.map((n, h) => <span key={`${d}-${h}`} onPointerEnter={() => setAt([d, h])} className="h-9 rounded-md outline-grape hover:outline-2" style={{ background: shade(n, max), boxShadow: n === 0 ? 'inset 0 0 0 1px rgb(43 10 92 / .18)' : undefined }} />),
        ])}
        <span />{Array.from({ length: 24 }, (_, h) => <span key={h} className="text-[0.8rem]">{h % 3 === 0 ? hourLabel(h) : ''}</span>)}
      </div>
    </div>
  )
}

function Searches({ stats }: { stats: Stats }) {
  const [query, setQuery] = useState('')
  const [all, setAll] = useState(false)
  const { searches } = stats
  if (!searches) return null
  const found = searches.items.filter((s) => s.label.toLowerCase().includes(query.trim().toLowerCase()))
  const line = stats.timelines.search!
  return (
    <Section title="What you searched for" text={`${plural(searches.total, 'search', 'searches')} for ${plural(searches.unique, 'different thing')}, most often around ${hourLabel(indexOfMax(line.byHour))}. The same words in different capitals count as one.`}>
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a search" aria-label="Find a search" className="mt-6 h-12 w-full max-w-sm rounded-xl border-2 border-grape bg-white px-4 placeholder:text-grape/70" />
      {found.length ? <Ranking items={found.slice(0, all ? 500 : 12)} max={searches.items[0]!.count} /> : <p className="mt-6">No search has “{query}” in it.</p>}
      {found.length > 12 && <button className="link mt-4 min-h-11" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show ${found.length > 500 ? 'the first 500' : `all ${num(found.length)}`}`}</button>}
    </Section>
  )
}

function Ranking({ items, max, prefix = '' }: { items: { label: string; count: number }[]; max: number; prefix?: string }) {
  return (
    <ol className="mt-6 grid gap-x-14 gap-y-1 lg:grid-cols-2">
      {items.map((s) => (
        <li key={s.label} className="relative flex min-h-11 items-center justify-between gap-4 px-3 py-1.5">
          <span aria-hidden="true" className="absolute inset-y-0 left-0 rounded-lg bg-haze" style={{ width: `${Math.max(1.5, (s.count / max) * 100)}%` }} />
          <span className="relative min-w-0 truncate font-[600]">{prefix}{s.label}</span><span className="relative font-[700] tabular-nums">{num(s.count)}</span>
        </li>
      ))}
    </ol>
  )
}

function Engagement({ stats }: { stats: Stats }) {
  const rows = (['like', 'favorite', 'comment', 'share', 'repost', 'following', 'follower', 'post'] as Category[]).filter((c) => stats.totals[c] !== null)
  if (!rows.length) return null
  const { comments, shares, likeRate } = stats
  const facts = [
    likeRate && likeRate.likes > 0 && `You liked one in every ${num(likeRate.watched / likeRate.likes)} videos, counted over the days both lists cover.`,
    comments && comments.withText > 0 && `Your comments average ${num(comments.averageLength)} characters.${comments.emoji[0] ? ` ${comments.emoji.slice(0, 3).map((e) => `${e.label} ${num(e.count)}`).join(', ')} are the emoji you use most.` : ''}`,
    shares && shares.methods.length > 0 && `You share mostly by ${shares.methods.slice(0, 3).map((m) => `${m.label.replace(/_/g, ' ')} (${num(m.count)})`).join(', ')}, in TikTok’s own words.`,
    stats.videos && stats.videos.rewatched > 0 && `You came back to ${plural(stats.videos.rewatched, 'video')} after watching something else.`,
    stats.age && `Half the videos you watched were under ${duration2(stats.age.medianMs)} old. That’s read from their IDs.`,
  ].filter(Boolean) as string[]
  return (
    <Section title="How you joined in">
      <dl className="mt-6 flex flex-wrap gap-x-12 gap-y-6">{rows.map((c) => <Figure key={c} value={num(stats.totals[c]!)} label={c === 'following' ? 'accounts followed' : c === 'follower' ? 'followers gained, of those who stayed' : CATEGORY_LABEL[c].toLowerCase()} />)}</dl>
      <ul className="mt-8 flex max-w-[68ch] flex-col gap-2.5 text-[1.0625rem] leading-relaxed">{facts.map((f) => <li key={f}>{f}</li>)}</ul>
    </Section>
  )
}
const duration2 = (ms: number) => (ms < 2 * DAY ? plural(Math.max(1, ms / 3_600_000), 'hour') : ms < 90 * DAY ? plural(ms / DAY, 'day') : plural(ms / (30.4 * DAY), 'month'))

function People({ stats }: { stats: Stats }) {
  const { creators, topics } = stats
  return (
    <div className="grid gap-x-14">
      {creators
        ? <Section title="Creators" text={`Named for ${percent(creators.identified / creators.total)} of the videos you ${creators.source === 'watch' ? 'watched' : creators.source === 'like' ? 'liked' : 'saved'}.`}><Ranking items={creators.items.slice(0, 20)} max={creators.items[0]!.count} prefix="@" /></Section>
        : <Section title="Creators" text="TikTok’s export links to videos by number and usually leaves out who made them. Looking them up would mean telling TikTok what you’re viewing, so this app doesn’t." />}
      {topics && topics.items.length > 0 && <Section title="Topics" text={`From the hashtags on ${plural(topics.videos, 'video')} you ${topics.source}.`}><Ranking items={topics.items.slice(0, 20)} max={topics.items[0]!.count} prefix="#" /></Section>}
    </div>
  )
}

const Figure = ({ value, label, big }: { value: string; label: string; big?: boolean }) => <div className="flex flex-col-reverse justify-end"><dt className="mt-1 max-w-[24ch] leading-snug">{label}</dt><dd className={`regular ${big ? 'text-5xl sm:text-6xl' : 'text-3xl'}`}>{value}</dd></div>

function Section({ title, text, children, table }: { title: string; text?: string; children?: ReactNode; table?: { head: string[]; rows: string[][] } }) {
  const [asTable, setAsTable] = useState(false)
  return (
    <section className="mt-16 min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6"><h2 className="narrow text-4xl sm:text-5xl">{title}</h2>{table && <button className="link min-h-11 text-[0.95rem]" onClick={() => setAsTable(!asTable)}>{asTable ? 'Show chart' : 'Show table'}</button>}</div>
      {text && <p className="mt-2 max-w-[68ch] leading-relaxed">{text}</p>}
      {asTable && table ? (
        <div className="mt-5 max-h-96 max-w-xl overflow-y-auto"><table className="w-full text-left"><thead><tr>{table.head.map((h, i) => <th key={h} className={`sticky top-0 bg-lilac py-2 ${i ? 'text-right' : ''}`}>{h}</th>)}</tr></thead><tbody>{table.rows.map((r) => <tr key={r[0]} className="border-t border-haze"><td className="py-2">{r[0]}</td><td className="py-2 text-right tabular-nums">{r[1]}</td></tr>)}</tbody></table></div>
      ) : children}
    </section>
  )
}
