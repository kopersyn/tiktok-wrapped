import { useState } from 'react'
import { PIXELS, download, fileName, recapToZip, slideToPng, type Shape } from '../lib/export/capture'
import { useStore } from '../state/store'
import { StorySlide } from '../story/StorySlide'
import type { Slide } from '../story/buildStory'
import { Credit } from '../ui/Credit'
import { Nav, SampleBar } from '../ui/Nav'
import { PeriodPicker } from '../ui/PeriodPicker'
import { StillContext } from '../ui/motion'

const canShareFiles = () => typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] })

export default function Share() {
  const { story, stats } = useStore()
  const slides = story!.slides
  const [shape, setShape] = useState<Shape>('story')
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set())
  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null)
  const shareable = canShareFiles()
  const chosen = slides.flatMap((slide, index) => (left.has(slide.id) ? [] : [{ slide, index }]))

  const work = async (label: string, job: () => Promise<string | null>) => {
    setBusy(label)
    setMessage(null)
    try {
      const text = await job()
      if (text) setMessage({ text })
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setMessage({ text: 'The image couldn’t be made. Try again, or use another browser.', bad: true })
    } finally {
      setBusy(null)
    }
  }
  const save = (slide: Slide, index: number) => work(slide.id, async () => {
    download(await slideToPng(slide, story!, stats!, shape), fileName(story!, slide, index))
    return 'Image downloaded.'
  })
  const share = (slide: Slide, index: number) => work(slide.id, async () => {
    const file = new File([await slideToPng(slide, story!, stats!, shape)], fileName(story!, slide, index), { type: 'image/png' })
    await navigator.share({ files: [file] })
    return null
  })
  const saveAll = () => work('all', async () => {
    const zip = await recapToZip(chosen, story!, stats!, shape, (done) => setBusy(`all ${done}`))
    download(zip, `${story!.isSample ? 'sample-' : ''}tiktok-wrapped-${story!.title.toLowerCase().replace(/\W+/g, '-')}.zip`)
    return `${chosen.length === 1 ? '1 image' : `${chosen.length} images`} downloaded in a ZIP.`
  })
  const summary = slides.findIndex((s) => s.kind === 'summary')
  const hero = summary >= 0 ? summary : 0
  const done = busy?.startsWith('all') ? Number(busy.slice(4)) || 0 : null

  return (
    <main className="min-h-dvh bg-linear-170 from-butter to-tang pb-24">
      <SampleBar />
      <Nav />
      <div className="px-5 sm:px-10">
        <div className="mt-6 grid items-end gap-10 lg:grid-cols-[1fr_auto]">
          <div>
            <h1 className="narrow max-w-[12ch] text-[clamp(3rem,8vw,6.5rem)]">Show someone your year</h1>
            <p className="mt-5 max-w-[52ch] text-lg leading-normal">The images are drawn on your device. Nothing is posted until you post it. The summary leaves out your searches, and you can untick any slide before you download.</p>
            <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-4">
              <PeriodPicker />
              <div role="radiogroup" aria-label="Image shape" className="flex gap-2">
                {(['story', 'wide'] as const).map((s) => (
                  <button key={s} role="radio" aria-checked={shape === s} onClick={() => setShape(s)} className="regular min-h-11 rounded-xl border-2 border-current px-4 text-base aria-checked:border-grape aria-checked:bg-grape aria-checked:text-white">{s === 'story' ? 'Tall' : 'Wide'} <span className="font-sans text-[0.95rem] font-[550]">{PIXELS[s]}</span></button>
                ))}
              </div>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              {shareable && <button disabled={!!busy} onClick={() => share(slides[hero]!, hero)} className="btn bg-flare text-grape">Share summary</button>}
              <button disabled={!!busy} onClick={() => save(slides[hero]!, hero)} className="btn bg-grape text-white">{busy === slides[hero]!.id ? 'Drawing…' : 'Download summary'}</button>
              <button disabled={!!busy || !chosen.length} onClick={saveAll} className="btn bg-white/60">{done !== null ? `Drawing ${Math.min(done + 1, chosen.length)} of ${chosen.length}…` : `Download ${chosen.length === slides.length ? 'all' : ''} ${chosen.length} as ZIP`}</button>
            </div>
            <p role="status" className="mt-4 min-h-7 text-[1.0625rem] font-[650]">{message?.text}</p>
          </div>
          <Preview slide={slides[hero]!} shape={shape} className={shape === 'story' ? 'h-[min(70dvh,38rem)]' : 'w-[min(90vw,38rem)]'} />
        </div>
        <ul className={`mt-14 grid gap-x-5 gap-y-9 ${shape === 'story' ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
          {slides.map((slide, index) => {
            const on = !left.has(slide.id)
            return (
              <li key={slide.id} className="min-w-0">
                <Preview slide={slide} shape={shape} className={`w-full transition-opacity ${on ? '' : 'opacity-40'}`} />
                <label className="mt-3 flex items-start gap-2.5 font-[650] leading-snug"><input type="checkbox" checked={on} onChange={() => setLeft((old) => { const next = new Set(old); if (!next.delete(slide.id)) next.add(slide.id); return next })} className="mt-0.5 size-5 shrink-0 accent-grape" /><span className="min-w-0">{slide.title}</span></label>
                <div className="mt-1.5 flex gap-4 pl-7.5">
                  <button disabled={!!busy} onClick={() => save(slide, index)} className="link min-h-9 disabled:opacity-50" aria-label={`Download ${slide.title}`}>{busy === slide.id ? 'Drawing…' : 'Download'}</button>
                  {shareable && <button disabled={!!busy} onClick={() => share(slide, index)} className="link min-h-9 disabled:opacity-50" aria-label={`Share ${slide.title}`}>Share</button>}
                </div>
              </li>
            )
          })}
        </ul>
      </div>
      <footer className="px-5 pt-12 sm:px-10"><Credit /></footer>
    </main>
  )
}

function Preview({ slide, shape, className }: { slide: Slide; shape: Shape; className: string }) {
  const { story, stats } = useStore()
  return <div className={`overflow-hidden rounded-[1.25rem] ${className}`} style={{ aspectRatio: shape === 'story' ? '9/16' : '16/9' }} inert><StillContext value={true}><StorySlide slide={slide} story={story!} stats={stats!} mark /></StillContext></div>
}
