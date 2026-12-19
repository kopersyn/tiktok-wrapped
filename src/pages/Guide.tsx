import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { useStill } from '../ui/motion'

const HELP = 'https://support.tiktok.com/en/account-and-privacy/personalized-ads-and-data/requesting-your-data'

const ink = 'var(--color-grape)', lit = 'var(--color-butter)', dim = 'rgb(255 255 255 / .2)'
const Bar = ({ x, y, w, h = 5 }: { x: number; y: number; w: number; h?: number }) => <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={dim} />
const Label = ({ x, y, size = 8, anchor, fill = ink, children }: { x: number; y: number; size?: number; anchor?: 'middle'; fill?: string; children: string }) => <text x={x} y={y} fontSize={size} fontWeight={750} textAnchor={anchor} fill={fill}>{children}</text>

/** The thing to tap. It pops once when the step scrolls into view. */
function Tap({ children }: { children: ReactNode }) {
  const still = useStill()
  return <motion.g initial={still ? false : { scale: 0.6, opacity: 0 }} whileInView={{ scale: 1, opacity: 1 }} viewport={{ once: true, amount: 0.8 }} transition={{ type: 'spring', stiffness: 300, damping: 16, delay: 0.25 }}>{children}</motion.g>
}
const Menu = ({ target, at }: { target: string; at: number }) => (
  <>
    <Bar x={28} y={14} w={34} />
    {[0, 1, 2, 3, 4].map((i) => i !== at && <g key={i}><circle cx={15} cy={42 + i * 23} r={4} fill={dim} /><Bar x={24} y={39.5 + i * 23} w={[38, 46, 32, 42, 36][i]!} /></g>)}
    <Tap><rect x={4} y={32 + at * 23} width={82} height={20} rx={6} fill={lit} /><Label x={45} y={44.8 + at * 23} size={7.6} anchor="middle">{target}</Label></Tap>
  </>
)
const ProfilePage = () => <><circle cx={45} cy={38} r={13} fill={dim} /><Bar x={27} y={57} w={36} />{[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={8 + (i % 3) * 25.5} y={72 + Math.floor(i / 3) * 32} width={23} height={29} rx={4} fill={dim} />)}</>

const STEPS: [title: string, text: string, screen: ReactNode][] = [
  ['Open your Profile', 'Open TikTok and tap Profile in the bottom corner.', <><ProfilePage /><Tap><rect x={50} y={139} width={36} height={16} rx={6} fill={lit} /><Label x={68} y={149.8} size={8} anchor="middle">Profile</Label></Tap></>],
  ['Tap the menu ☰', 'It’s the three lines in the top corner.', <><ProfilePage /><Tap><rect x={64} y={7} width={20} height={20} rx={6} fill={lit} /><path d="M69 13h10M69 17h10M69 21h10" stroke={ink} strokeWidth={2} strokeLinecap="round" /></Tap></>],
  ['Open Settings and privacy', 'You’ll find it in the menu that slides in.', <Menu target="Settings and privacy" at={3} />],
  ['Select Account', 'It’s near the top of the settings.', <Menu target="Account" at={0} />],
  ['Select Download your data', 'TikTok opens a page for requesting a file.', <Menu target="Download your data" at={2} />],
  ['Select all data', 'Tick every category. Anything you leave out can’t be in your Wrapped.', <><Bar x={22} y={14} w={46} /><Tap>{[0, 1, 2, 3, 4].map((i) => <g key={i}><rect x={10} y={33 + i * 22} width={14} height={14} rx={4} fill={lit} /><path d={`M13.5 ${40.5 + i * 22}l2.6 2.8 4.6-5.6`} fill="none" stroke={ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></g>)}</Tap>{[38, 46, 30, 42, 34].map((w, i) => <Bar key={i} x={31} y={37.5 + i * 22} w={w} />)}</>],
  ['Choose JSON', 'Under file format, pick JSON and not TXT.', <><Bar x={22} y={14} w={46} /><rect x={8} y={44} width={74} height={30} rx={8} fill={dim} /><Label x={18} y={62.5} size={10} fill="#fff">TXT</Label><circle cx={69} cy={59} r={5} fill="none" stroke="#fff" strokeWidth={1.6} /><Tap><rect x={8} y={82} width={74} height={30} rx={8} fill={lit} /><Label x={18} y={100.5} size={10}>JSON</Label><circle cx={69} cy={97} r={5} fill="none" stroke={ink} strokeWidth={1.6} /><circle cx={69} cy={97} r={2.6} fill={ink} /></Tap></>],
  ['Tap Request data', 'That’s it. TikTok takes it from here.', <><Bar x={22} y={14} w={46} />{[52, 64, 40].map((w, i) => <Bar key={w} x={10} y={36 + i * 13} w={w} />)}<Tap><rect x={8} y={120} width={74} height={24} rx={8} fill={lit} /><Label x={45} y={135} anchor="middle">Request data</Label></Tap></>],
  ['Wait until it’s ready', 'TikTok prepares the file. This usually takes a few minutes.', <><circle cx={45} cy={72} r={27} fill="none" stroke={dim} strokeWidth={7} /><Tap><path d="M45 45a27 27 0 1 1-25.7 18.7" fill="none" stroke={lit} strokeWidth={7} strokeLinecap="round" /><path d="M45 58v15l9 6" fill="none" stroke={lit} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" /></Tap><Label x={45} y={122} anchor="middle" fill="#fff">A few minutes</Label></>],
  ['Download the ZIP', 'Go back to Download your data and save the file. Leave it zipped.', <><rect x={24} y={36} width={42} height={54} rx={7} fill={dim} /><Label x={45} y={67} size={13} anchor="middle" fill="#fff">ZIP</Label><Tap><rect x={8} y={110} width={74} height={24} rx={8} fill={lit} /><Label x={45} y={125} anchor="middle">Download</Label></Tap></>],
]

const NOTES = [
  ['It’s usually quick', 'Most files are ready in a few minutes. TikTok says it can take a few days, so check back later if yours isn’t there yet.'],
  ['Don’t wait too long', 'Once it’s ready, TikTok only offers the download for a limited time, up to 4 days. After that, request it again.'],
  ['The latest days may be missing', 'Activity from the last day or two may not be in the file.'],
]

export function Guide() {
  return (
    <section id="how" className="bg-butter px-5 py-20 sm:px-10 sm:py-28">
      <h2 className="narrow max-w-[14ch] text-5xl sm:text-7xl">How to get your TikTok data</h2>
      <p className="mt-6 max-w-[52ch] text-lg leading-relaxed">You ask for it in the TikTok app. It usually takes a few minutes from start to finish.</p>
      <ol className="mt-12 grid gap-x-6 gap-y-8 sm:grid-cols-2 sm:gap-y-14 lg:grid-cols-5">
        {STEPS.map(([title, text, screen], i) => (
          <li key={title} className="flex items-center gap-5 lg:flex-col lg:items-start">
            <svg viewBox="0 0 90 160" className="w-28 shrink-0 rounded-[1rem] bg-grape sm:w-32 lg:w-full lg:max-w-56 lg:rounded-[1.75rem]" aria-hidden="true">{screen}</svg>
            <div>
              <h3 className="regular text-[1.375rem]"><span className="mb-2 block text-4xl text-violet">{i + 1}</span>{title}</h3>
              <p className="mt-2 max-w-[34ch] leading-relaxed">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <dl className="mt-16 grid gap-8 rounded-[2rem] bg-grape p-6 leading-relaxed text-white sm:p-10 lg:grid-cols-3">
        {NOTES.map(([title, text]) => <div key={title}><dt className="regular text-2xl text-butter">{title}</dt><dd className="mt-2 max-w-[42ch]">{text}</dd></div>)}
      </dl>
      <p className="mt-8 max-w-[64ch] leading-relaxed">The drawings are simplified, and TikTok sometimes moves its menus. If something looks different, <a className="link" href={HELP} target="_blank" rel="noreferrer">TikTok’s own help page</a> has the current steps.</p>
    </section>
  )
}
