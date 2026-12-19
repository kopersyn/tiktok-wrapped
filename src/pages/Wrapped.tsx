import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'
import { go } from '../state/router'
import { useStore } from '../state/store'
import { StorySlide } from '../story/StorySlide'
import { themeOf } from '../story/themes'

const AUTOPLAY = 8000

export default function Wrapped() {
  const { story, stats } = useStore()
  const slides = story!.slides
  const [[index, direction], setAt] = useState<[number, 1 | -1]>([0, 1])
  const [playing, setPlaying] = useState(false)
  const reduced = useReducedMotion()
  const at = Math.min(index, slides.length - 1)
  const slide = slides[at]!, theme = themeOf(slide)
  const last = at === slides.length - 1

  const move = useCallback((step: 1 | -1) => setAt(([i, d]) => { const next = Math.min(Math.max(i + step, 0), slides.length - 1); return next === i ? [i, d] : [next, step] }), [slides.length])
  const jump = (to: number) => setAt(([i]) => [to, to >= i ? 1 : -1])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const onButton = (e.target as HTMLElement).closest?.('button, a')
      if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key) || (e.key === ' ' && !onButton)) move(1)
      else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) move(-1)
      else if (e.key === 'Home') setAt([0, -1])
      else if (e.key === 'End') setAt([slides.length - 1, 1])
      else if (e.key === 'Escape') return go('import')
      else return
      e.preventDefault()
      setPlaying(false)
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [move, slides.length])

  useEffect(() => {
    if (!playing) return
    if (last) { setPlaying(false); return }
    const timer = setTimeout(() => move(1), AUTOPLAY)
    return () => clearTimeout(timer)
  }, [playing, at, last, move])

  // One swipe on a trackpad sends dozens of wheel events, with a tail. One slide each, please.
  const wheel = useRef({ last: 0, locked: 0 })
  const onWheel = (e: React.WheelEvent) => {
    const now = performance.now(), delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX
    const tail = now - wheel.current.last < 120
    wheel.current.last = now
    if (Math.abs(delta) < 12 || now < wheel.current.locked || (tail && now < wheel.current.locked + 250)) return
    wheel.current.locked = now + 700
    setPlaying(false)
    move(delta > 0 ? 1 : -1)
  }
  const touch = useRef<{ x: number; y: number; id: number } | null>(null)
  const onUp = (e: React.PointerEvent) => {
    const from = touch.current
    touch.current = null
    if (!from || from.id !== e.pointerId) return
    const dx = e.clientX - from.x, dy = e.clientY - from.y
    setPlaying(false)
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 40) move((Math.abs(dx) > Math.abs(dy) ? dx : dy) < 0 ? 1 : -1)
    else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) move(e.clientX < innerWidth * 0.3 ? -1 : 1)
  }

  return (
    <main className="fixed inset-0 touch-none overflow-hidden overscroll-none bg-grape select-none" aria-roledescription="carousel" aria-label={`TikTok Wrapped ${story!.title}`}>
      <div className="absolute inset-0" onWheel={onWheel} onPointerDown={(e) => { if (e.button === 0) touch.current = { x: e.clientX, y: e.clientY, id: e.pointerId } }} onPointerUp={onUp} onPointerCancel={() => { touch.current = null }}>
        <AnimatePresence custom={direction} initial={false}>
          {/* The next slide arrives as a video: a 9:16 frame from below that opens to fill the screen. */}
          <motion.section
            key={slide.id} custom={direction} className="absolute inset-0" aria-roledescription="slide" aria-label={`${at + 1} of ${slides.length}: ${slide.title}`}
            variants={reduced ? { enter: { opacity: 0 }, here: { opacity: 1 }, gone: { opacity: 0 } } : {
              enter: (d: number) => ({ clipPath: d > 0 ? 'inset(70% 36% -60% 36% round 60px)' : 'inset(-60% 36% 70% 36% round 60px)', zIndex: 2 }),
              here: { clipPath: 'inset(0% 0% 0% 0% round 0px)', scale: 1, zIndex: 2 },
              gone: { scale: 0.86, zIndex: 1 },
            }}
            initial="enter" animate="here" exit="gone" transition={{ duration: reduced ? 0.2 : 0.65, ease: [0.6, 0, 0.1, 1] }}
          >
            {/* The last slide makes room for its buttons. */}
            <div className={`absolute inset-x-0 top-0 ${slide.kind === 'summary' ? 'bottom-22 bg-grape landscape:top-17' : 'bottom-0'}`}><StorySlide slide={slide} story={story!} stats={stats!} /></div>
            {slide.kind === 'summary' && <><div className="absolute inset-x-0 top-0 hidden h-17 bg-grape landscape:block" /><div className="absolute inset-x-0 bottom-0 h-22 bg-grape" /></>}
          </motion.section>
        </AnimatePresence>
      </div>

      <div className="pointer-events-none absolute inset-0 z-10 transition-colors duration-500" style={{ color: theme.ink }}>
        <nav aria-label="Slides" className="pointer-events-auto absolute right-0 top-1/2 flex -translate-y-1/2 flex-col rounded-full sm:right-1" style={slide.kind === 'summary' ? { background: 'var(--color-grape)', color: 'var(--color-white)' } : undefined}>
          {slides.map((s, i) => (
            <button key={s.id} onClick={() => { setPlaying(false); jump(i) }} aria-label={`Slide ${i + 1}: ${s.title}`} aria-current={i === at} className="group flex h-[min(1.75rem,4.4vh)] w-6 items-center justify-center sm:w-8">
              <span className={`block w-1.5 rounded-full bg-current transition-all duration-300 group-hover:opacity-100 ${i === at ? 'h-full' : i < at ? 'h-1.5 opacity-90' : 'h-1.5 opacity-40'}`} />
            </button>
          ))}
        </nav>
        <div className="pointer-events-auto absolute right-2 top-2 flex gap-1 rounded-2xl sm:right-4 sm:top-3" style={slide.kind === 'summary' ? { background: 'var(--color-grape)', color: 'var(--color-white)' } : undefined}>
          <Control label={playing ? 'Pause' : last ? 'Play from the start' : 'Play automatically'} onClick={() => { if (last) jump(0); setPlaying((p) => !p) }} d={playing ? 'M8 5v14M16 5v14' : 'M8 5l11 7-11 7z'} />
          <Control label="Share or download" onClick={() => go('share')} d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14" />
          <Control label="Close" onClick={() => go('import')} d="M6 6l12 12M18 6 6 18" />
        </div>
        {last && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4 }} className="pointer-events-auto absolute inset-x-0 bottom-4 flex justify-center gap-2">
            <button onClick={() => go('share')} className="btn bg-butter text-grape">Share it</button>
            <button onClick={() => go('stats')} className="btn bg-white text-grape">See all statistics</button>
          </motion.div>
        )}
        {at === 0 && slides.length > 1 && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8 }} className="absolute bottom-4 left-6 text-[0.95rem] font-[650] sm:left-1/2 sm:-translate-x-1/2"><span className="sm:hidden">Swipe up</span><span className="hidden sm:inline">Scroll, click or press ↓</span></motion.p>
        )}
      </div>
    </main>
  )
}
function Control({ label, d, onClick }: { label: string; d: string; onClick(): void }) {
  return <button aria-label={label} title={label} onClick={onClick} className="flex size-11 items-center justify-center rounded-xl transition-[scale] hover:scale-110"><svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg></button>
}
