import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, go } from '../state/router'
import { useStore } from '../state/store'
import { ClearAll } from '../ui/ClearAll'
import { Credit } from '../ui/Credit'
import { DropZone } from '../ui/DropZone'
import { Logo } from '../ui/Frame'
import { LockIcon, ShieldIcon, Vault } from '../ui/Privacy'
import { Stretch } from '../ui/Stretch'
import { Guide } from './Guide'

const LETTERS = [...'Wrapped']
const FILLS = [['bg-flare', 'text-butter'], ['bg-tang', 'text-grape'], ['bg-butter', 'text-flare'], ['bg-mint', 'text-violet'], ['bg-grape', 'text-tang'], ['bg-white', 'text-blue'], ['bg-flare', 'text-grape']] as const

/** Seven videos, seven letters. The one you look at widens and its letter with it, the way the feed makes room for one thing at a time. */
function Feed() {
  const still = useReducedMotion()
  const [open, setOpen] = useState(0)
  const [held, setHeld] = useState(false)
  useEffect(() => {
    if (still || held) return
    const timer = setInterval(() => setOpen((i) => (i + 1) % LETTERS.length), 1700)
    return () => clearInterval(timer)
  }, [still, held])
  return (
    <div className="flex h-[26dvh] min-h-40 gap-1.5 sm:h-[36dvh] sm:gap-3" role="img" aria-label="Wrapped" onPointerLeave={() => setHeld(false)}>
      {LETTERS.map((letter, i) => (
        <motion.div
          key={i} initial={still ? false : { y: '120%', flexGrow: i === 0 ? 3.4 : 1 }} animate={{ y: 0, flexGrow: i === open ? 3.4 : 1 }}
          transition={{ y: { type: 'spring', stiffness: 110, damping: 17, delay: i * 0.06 }, flexGrow: { type: 'spring', stiffness: 120, damping: 20 } }}
          onPointerEnter={() => { setHeld(true); setOpen(i) }}
          className={`min-w-0 basis-0 overflow-hidden rounded-[clamp(0.6rem,1.6vw,1.5rem)] px-[clamp(0.3rem,1.1vw,1.2rem)] py-[clamp(0.6rem,1.6vw,1.5rem)] ${FILLS[i]![0]} ${FILLS[i]![1]}`}
        >
          <Stretch text={letter} maxDistortion={20} className="size-full" />
        </motion.div>
      ))}
    </div>
  )
}

const PROMISES = [
  ['Opened by your browser', 'The ZIP and the JSON inside it are read on your device, by the page you’re looking at.'],
  ['Never uploaded', 'Your TikTok archive doesn’t go to any server. This project doesn’t have one.'],
  ['Never passed on', 'No analytics, ads or outside services. What you watched, your username and your searches aren’t sent to anyone.'],
  ['No account', 'Nothing to register and nothing to log in to, not even TikTok.'],
  ['Kept in memory only', 'Close the tab and your data is gone, unless you choose to keep it in this browser.'],
  ['Cleared when you say so', '“Clear all data” removes your file from this page, and from this browser if you had kept it.'],
]

const toSection = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })

export function Landing() {
  const { loadSample, dataset } = useStore()
  const [busy, setBusy] = useState(false)
  const sample = async () => { setBusy(true); await loadSample(); go('wrapped') }
  return (
    <main className="overflow-x-clip">
      <section className="flex min-h-dvh flex-col bg-linear-150 from-blue to-violet text-white">
        <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-10">
          <span className="flex items-center gap-2"><Logo className="size-10" /><span className="flex flex-col"><span className="regular text-xl">TikTok Wrapped</span><span className="text-[0.95rem] font-[650]">by kopersyn</span></span></span>
          {dataset
            ? <span className="flex items-center gap-4"><Link to="wrapped" className="link">Back to your Wrapped</Link><ClearAll className="min-h-11 rounded-xl border-2 border-current px-3.5 text-[0.95rem] font-[650]" /></span>
            : <button onClick={() => toSection('privacy')} className="flex min-h-11 items-center gap-2 rounded-xl bg-mint px-3.5 font-[700] text-grape"><LockIcon className="size-5" />100% local processing</button>}
        </header>
        <div className="flex flex-1 flex-col justify-end gap-7 px-5 pb-6 sm:gap-9 sm:px-10 sm:pb-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <h1 className="narrow text-[clamp(3.1rem,7.4vw,7rem)]"><span className="block">Your year.</span> <span className="block">Your data.</span> <span className="block">Your story.</span></h1>
            <div className="max-w-[46ch] lg:pb-2">
              <p className="text-lg leading-normal sm:text-xl">Turn your TikTok activity into a personalized year in review. Completely private. Completely yours.</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button onClick={() => toSection('how')} className="btn bg-butter text-grape">Get your TikTok data</button>
                <button onClick={() => toSection('import')} className="btn bg-white text-grape max-sm:px-5">I have my file</button>
                <button onClick={sample} disabled={busy} className="btn bg-white/15 text-white max-sm:px-5">{busy ? 'Opening…' : 'See a sample'}</button>
              </div>
              <p className="mt-5 flex items-center gap-2.5 font-[650] text-mint"><LockIcon />No uploads. No accounts. No tracking.</p>
            </div>
          </div>
          <Feed />
        </div>
      </section>

      <section id="privacy" className="bg-grape text-white">
        <div className="bg-mint px-5 py-8 text-grape sm:px-10 sm:py-12">
          <p className="sr-only">100% local processing</p>
          <div aria-hidden="true" className="flex flex-col gap-3 sm:gap-5">
            <Stretch text="100% LOCAL" className="h-[17vw] max-h-64 w-full" /><Stretch text="PROCESSING" className="h-[17vw] max-h-64 w-full" />
          </div>
        </div>
        <div className="px-5 py-20 sm:px-10 sm:py-28">
          <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
            <div>
              <h2 className="narrow max-w-[12ch] text-[clamp(3rem,7vw,6rem)]">Your data never leaves your device</h2>
              <p className="mt-6 max-w-[48ch] text-lg leading-relaxed sm:text-xl">Your TikTok archive is a diary you never meant to write. So this page comes to your file, and not the other way round. Your TikTok archive stays yours.</p>
            </div>
            <Vault className="mx-auto w-full max-w-104 overflow-visible" />
          </div>
          <ul className="mt-20 grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {PROMISES.map(([title, text]) => (
              <li key={title} className="flex gap-4"><ShieldIcon className="mt-0.5 size-9 text-mint" /><div><h3 className="regular text-2xl">{title}</h3><p className="mt-2 max-w-[40ch] text-[1.0625rem] leading-relaxed">{text}</p></div></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-lilac px-5 py-20 sm:px-10 sm:py-28">
        <h2 className="narrow max-w-[26ch] text-5xl sm:text-7xl">We don’t collect your data. Here’s exactly what that means.</h2>
        <dl className="mt-12 grid gap-x-16 gap-y-10 text-[1.0625rem] leading-relaxed md:grid-cols-2">
          <Fact title="What stays on your device">Everything in your file, and every number, slide and image made from it. The page is also built so your browser blocks it from connecting to other sites.</Fact>
          <Fact title="What loading this page reveals">The site is hosted on GitHub Pages, and <a className="link" href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection" target="_blank" rel="noreferrer">GitHub logs visitors’ IP addresses</a> for security, whether or not you import anything. Requests like these carry ordinary technical details such as your browser type. They never contain anything from your file.</Fact>
          <Fact title="What it reads and what it skips">It uses your watch history, likes, favorites, searches, comments, shares, follows and username. Your messages, login history, email, phone number, birthday, location and payments are in the same file, and they’re left alone.</Fact>
          <Fact title="How to check for yourself">Open your file, then switch off your internet. Your Wrapped, your statistics and your downloads all keep working, because nothing was ever somewhere else.</Fact>
        </dl>
      </section>

      <Guide />

      <section id="import" className="bg-linear-160 from-flare to-tang px-5 py-20 sm:px-10 sm:py-28">
        <h2 className="narrow mb-10 text-[clamp(3rem,7.5vw,6.5rem)]"><span className="block">Got your data?</span> <span className="block">Let’s unwrap your year.</span></h2>
        {dataset ? (
          <div className="flex flex-wrap items-center gap-3 rounded-[2rem] bg-grape p-6 text-white sm:p-10">
            <p className="regular mb-3 w-full text-3xl">{dataset.isSample ? 'The sample is open' : 'Your file is open'}</p>
            <Link to="wrapped" className="btn bg-butter text-grape">Play your Wrapped</Link><ClearAll className="btn bg-white/15" />
          </div>
        ) : <DropZone onDone={() => go('import')} />}
        <footer className="mt-10 flex flex-wrap items-center justify-between gap-x-10 gap-y-2"><p className="max-w-[70ch] text-[0.95rem]">An independent project. Not made, endorsed or sponsored by TikTok or Spotify.</p><Credit /></footer>
      </section>
    </main>
  )
}

const Fact = ({ title, children }: { title: string; children: ReactNode }) => <div className="border-t-4 border-grape pt-5"><dt className="regular text-2xl">{title}</dt><dd className="mt-3 max-w-[56ch]">{children}</dd></div>
