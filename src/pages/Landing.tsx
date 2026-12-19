import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Link, go } from '../state/router'
import { useStore } from '../state/store'
import { Stretch } from '../ui/Stretch'
import { Logo } from '../ui/Frame'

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
    <div className="flex h-[38dvh] min-h-56 gap-1.5 sm:h-[46dvh] sm:gap-3" role="img" aria-label="Wrapped" onPointerLeave={() => setHeld(false)}>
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

const STEPS = [
  ['Ask TikTok for your data', 'In the app, go to Profile, the ☰ menu, Settings and privacy, Account, then Download your data.'],
  ['Choose all data, as JSON', 'Pick JSON as the file format. TXT works too when your app is in English, but JSON always does.'],
  ['Wait for the notification', 'TikTok says it can take a few days. The file then stays up for 4 days, under Download data.'],
  ['Bring the ZIP here', 'Drop it in as it is. The last day or two may be missing, because TikTok’s file runs a little behind.'],
]

export function Landing() {
  const { loadSample, dataset } = useStore()
  const [busy, setBusy] = useState(false)
  const sample = async () => { setBusy(true); await loadSample(); go('wrapped') }
  return (
    <main className="overflow-x-clip">
      <section className="flex min-h-dvh flex-col bg-linear-150 from-blue to-violet text-white">
        <header className="flex items-center justify-between px-5 py-4 sm:px-10">
          <span className="flex items-center gap-2"><Logo className="size-10" /><span className="regular text-xl">TikTok Wrapped</span></span>
          {dataset && <Link to="wrapped" className="link">Back to your Wrapped</Link>}
        </header>
        <div className="flex flex-1 flex-col justify-end gap-7 px-5 pb-8 sm:gap-10 sm:px-10 sm:pb-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <h1 className="narrow max-w-[15ch] text-[clamp(2.9rem,7.2vw,6.5rem)]">A year of swiping, played back</h1>
            <div className="max-w-[46ch] lg:pb-2">
              <p className="text-lg leading-normal sm:text-xl">Give this page the data file TikTok has on you. It turns the file into a recap made from your own numbers, and the file never leaves your device.</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link to="import" className="btn bg-butter text-grape">Import your TikTok data</Link>
                <button onClick={sample} disabled={busy} className="btn bg-white/15 text-white">{busy ? 'Opening…' : 'See a sample'}</button>
              </div>
            </div>
          </div>
          <Feed />
        </div>
      </section>

      <section id="how" className="bg-butter px-5 py-20 sm:px-10 sm:py-28">
        <h2 className="narrow max-w-[16ch] text-5xl sm:text-7xl">How to get your file from TikTok</h2>
        <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 xl:grid-cols-4">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="flex gap-5 xl:flex-col">
              <span className="flex aspect-9/16 w-16 shrink-0 items-end rounded-xl bg-grape p-2.5 text-butter xl:w-24 xl:rounded-2xl xl:p-3"><Stretch text={String(i + 1)} className="h-9 w-full xl:h-14" maxDistortion={2} /></span>
              <div><h3 className="regular text-2xl">{title}</h3><p className="mt-2 max-w-[38ch] text-[1.0625rem] leading-relaxed">{text}</p></div>
            </li>
          ))}
        </ol>
        <p className="mt-10 max-w-[70ch]">Menus can move. <a className="link" href="https://support.tiktok.com/en/account-and-privacy/personalized-ads-and-data/requesting-your-data" target="_blank" rel="noreferrer">TikTok’s help page</a> has the current steps.</p>
      </section>

      <section className="bg-grape px-5 py-20 text-white sm:px-10 sm:py-28">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
          <div>
            <h2 className="narrow max-w-[13ch] text-5xl sm:text-7xl">Nobody else gets to see this</h2>
            <p className="mt-6 max-w-[52ch] text-lg leading-relaxed">Your file is opened by your own browser. There’s no account, no upload and no tracking, and the page is built so your browser blocks it from contacting other sites. Once your file is open, you can switch off your internet and everything still works.</p>
          </div>
          <dl className="grid content-start gap-8 text-[1.0625rem] leading-relaxed">
            <div><dt className="regular text-2xl text-butter">What it reads</dt><dd className="mt-2">Your watch history, likes, favorites, searches, comments, shares and follows, with their dates. And your username, for the title.</dd></div>
            <div><dt className="regular text-2xl text-mint">What it skips</dt><dd className="mt-2">Direct messages, login history, IP addresses, email, phone, birthday, location, payments and orders.</dd></div>
            <div><dt className="regular text-2xl text-tang">What it keeps</dt><dd className="mt-2">Nothing. Close the tab and it’s gone, unless you choose to keep it in this browser.</dd></div>
          </dl>
        </div>
      </section>

      <section className="flex flex-col items-start gap-8 bg-linear-160 from-flare to-tang px-5 py-20 sm:px-10 sm:py-28">
        <h2 className="narrow max-w-[14ch] text-5xl sm:text-8xl">Already have your file?</h2>
        <Link to="import" className="btn bg-grape text-white">Import your TikTok data</Link>
        <p className="max-w-[70ch] text-[0.95rem]">An independent project. Not made, endorsed or sponsored by TikTok or Spotify.</p>
      </section>
    </main>
  )
}
