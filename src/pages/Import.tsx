import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { dayLabel, listOf, num, plural } from '../lib/format'
import { CATEGORY_LABEL, nounFor, type Category, type Dataset } from '../lib/model/types'
import { browserZone, dayOf, makeLocal } from '../lib/stats/time'
import { Link, go } from '../state/router'
import { useStore } from '../state/store'
import type { Skipped } from '../story/buildStory'
import { ClearAll } from '../ui/ClearAll'
import { DropZone } from '../ui/DropZone'
import { Credit } from '../ui/Credit'
import { Nav, SampleBar } from '../ui/Nav'
import { PeriodPicker } from '../ui/PeriodPicker'
import { LockIcon } from '../ui/Privacy'

export function Import() {
  const { dataset } = useStore()
  return (
    <main className="min-h-dvh bg-lilac pb-20">
      <SampleBar />
      <Nav />
      {dataset ? <Found dataset={dataset} /> : <Drop />}
      <footer className="px-5 pt-12 sm:px-10"><Credit /></footer>
    </main>
  )
}

function Drop() {
  const { loadSample, cleared } = useStore()
  return (
    <div className="px-5 sm:px-10">
      {cleared && <p role="status" className={`mt-4 flex items-center gap-2.5 rounded-2xl p-4 font-[650] ${cleared === 'failed' ? 'bg-flare' : 'bg-mint'}`}><LockIcon />{cleared === 'failed' ? 'Your data is closed, but this browser wouldn’t delete the saved copy. Clear this site’s data in your browser settings.' : 'All data cleared. Nothing from your file is left on this page or saved in this browser.'}</p>}
      <h1 className="narrow mb-8 mt-6 max-w-[14ch] text-[clamp(3rem,8vw,6.5rem)]">Bring your TikTok file</h1>
      <DropZone />
      <p className="mt-8 text-[1.0625rem] leading-relaxed">No file yet? <a href="#/" onClick={() => setTimeout(() => document.getElementById('how')?.scrollIntoView(), 80)} className="link">See how to get it</a>, or <button className="link" onClick={async () => { await loadSample(); go('wrapped') }}>look around with sample data</button>.</p>
    </div>
  )
}

const MAIN: Category[] = ['watch', 'like', 'favorite', 'search', 'comment', 'share', 'following', 'follower', 'repost', 'live', 'post']

function Found({ dataset }: { dataset: Dataset }) {
  const { saved, setSaved, timeZone, setTimeZone, story, extent } = useStore()
  const [problem, setProblem] = useState('')
  const local = makeLocal(timeZone)
  const present = MAIN.filter((c) => dataset.report[c].state === 'present')
  const empty = MAIN.filter((c) => dataset.report[c].state === 'empty'), absent = MAIN.filter((c) => dataset.report[c].state === 'absent')
  const notes = MAIN.flatMap((c) => {
    const r = dataset.report[c], parts: string[] = []
    if (r.duplicates) parts.push(`${plural(r.duplicates, 'exact repeat')} removed`)
    if (r.undated) parts.push(`${num(r.undated)} without a date, which can’t be placed in time`)
    if (r.malformed) parts.push(`${num(r.malformed)} that couldn’t be read`)
    return parts.length ? [`${CATEGORY_LABEL[c]}: ${parts.join(', ')}.`] : []
  })
  const usable = !!extent && present.length > 0
  const max = Math.max(1, ...present.map((c) => dataset.report[c].kept))
  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="px-5 sm:px-10">
        <div className="mt-6 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <h1 className="narrow max-w-[14ch] text-[clamp(3rem,8vw,6.5rem)]">{usable ? 'Here’s what’s in your file' : 'This file has no activity in it'}</h1>
          {usable ? (
            <div className="flex flex-col gap-4 lg:items-end">
              <PeriodPicker />
              <button onClick={() => go('wrapped')} className="btn bg-flare text-grape">Play your Wrapped</button>
            </div>
          ) : <p className="max-w-[44ch] text-lg">The sections are there, but they’re empty. Ask TikTok for a new export with all data, and check that your watch history isn’t switched off.</p>}
        </div>

        {present.length > 0 && (
          <ul className="mt-12 flex flex-col gap-1.5">
            {present.map((c, i) => {
              const r = dataset.report[c]
              return (
                <li key={c} className="relative flex min-h-16 flex-wrap items-center justify-between gap-x-6 gap-y-0.5 px-4 py-3">
                  <motion.span aria-hidden="true" initial={{ width: 0 }} animate={{ width: `${Math.max(0.5, (r.kept / max) * 100)}%` }} transition={{ type: 'spring', stiffness: 70, damping: 18, delay: i * 0.05 }} className="absolute inset-y-0 left-0 rounded-xl bg-haze" />
                  <span className="regular relative text-xl sm:text-2xl">{num(r.kept)} <span className="font-sans text-[1.0625rem] font-[600]">{nounFor(c, r.kept)}</span></span>
                  <span className="relative text-[0.95rem]">{r.first !== null ? `${dayLabel(dayOf(local(r.first)), true)} to ${dayLabel(dayOf(local(r.last!)), true)}` : 'No dates'}</span>
                </li>
              )
            })}
          </ul>
        )}

        <div className="mt-12 grid gap-10 text-[1.0625rem] leading-relaxed md:grid-cols-2 xl:grid-cols-3">
          {empty.length > 0 && <Info title="Empty in your file">{empty.map((c) => CATEGORY_LABEL[c]).join(', ')}. TikTok lists these, with nothing in them.</Info>}
          {absent.length > 0 && <Info title="Not in your file">{absent.map((c) => CATEGORY_LABEL[c]).join(', ')}. They’re unknown, so they’re left out and not counted as zero.</Info>}
          {story && story.skipped.length > 0 && <Info title="Slides you won’t see"><ul className="flex flex-col gap-2">{grouped(story.skipped).map(([reason, titles]) => <li key={reason}><b>{listOf(titles)}.</b> {reason}</li>)}</ul></Info>}
          {dataset.untouched.length > 0 && <Info title="Seen and not read">{dataset.untouched.join(', ')}.</Info>}
          {(notes.length > 0 || dataset.warnings.length > 0) && <Info title="Cleaned up"><ul className="flex flex-col gap-2">{[...dataset.warnings, ...notes].map((n) => <li key={n}>{n}</li>)}</ul></Info>}
          <Info title="Time zone">
            <label htmlFor="zone">TikTok saves times in UTC. Yours are shown in</label>
            <select id="zone" value={timeZone} onChange={(e) => setTimeZone(e.target.value)} className="mt-2 block h-12 w-full max-w-72 rounded-xl border-2 border-grape bg-white px-3">
              {[...new Set([browserZone(), timeZone, 'UTC', ...Intl.supportedValuesOf('timeZone')])].map((z) => <option key={z} value={z}>{z.replace(/_/g, ' ')}</option>)}
            </select>
          </Info>
          <Info title="Keep or clear">
            {!dataset.isSample && !saved && <p className="mb-3">Your file is only in this page’s memory. Close the tab and it’s gone.</p>}
            {!dataset.isSample && (
              <label className="flex items-start gap-3"><input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked).then(() => setProblem(''), () => setProblem('This browser didn’t allow saving. A private window often causes that.'))} className="mt-1 size-5 shrink-0 accent-violet" />Keep this in my browser, so it’s here next time. Anyone who uses this browser could open it.</label>
            )}
            {problem && <p role="alert" className="mt-2 font-[650]">{problem}</p>}
            <div className="mt-4 flex flex-wrap gap-3"><ClearAll className="btn bg-grape text-white" /></div>
            <p className="mt-3 text-[0.95rem]">Clearing also lets you open another file.</p>
          </Info>
        </div>
        <p className="mt-12 text-[0.95rem]">From {dataset.sources.join(', ')}. <Link to="stats" className="link">Go to statistics</Link></p>
      </motion.div>
    </AnimatePresence>
  )
}
/** One reason often explains several slides. */
const grouped = (skipped: Skipped[]) => {
  const reasons = new Map<string, string[]>()
  for (const { title, reason } of skipped) reasons.set(reason, [...(reasons.get(reason) ?? []), reasons.has(reason) ? title.toLowerCase() : title])
  return [...reasons]
}

const Info = ({ title, children }: { title: string; children: React.ReactNode }) => <section><h2 className="regular text-2xl">{title}</h2><div className="mt-2 max-w-[48ch]">{children}</div></section>
