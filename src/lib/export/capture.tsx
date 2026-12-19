import { getFontEmbedCSS, toBlob } from 'html-to-image'
import { createRoot } from 'react-dom/client'
import { StorySlide } from '../../story/StorySlide'
import type { Slide, Story } from '../../story/buildStory'
import type { Stats } from '../stats/compute'
import { StillContext } from '../../ui/motion'

export type Shape = 'story' | 'wide'
/** Laid out at a third of the size and drawn at three times the density. */
const SIZE: Record<Shape, [number, number]> = { story: [360, 640], wide: [640, 360] }
export const PIXELS: Record<Shape, string> = { story: '1080 × 1920', wide: '1920 × 1080' }

let fonts: Promise<string> | null = null
/** Embeds only the fonts the node uses, so it gets one with both. */
export function loadFonts(): Promise<string> {
  if (fonts) return fonts
  const node = document.createElement('div')
  node.style.cssText = 'position:fixed;left:-9999px;top:0'
  for (const family of ['Anybody Variable', 'Albert Sans Variable']) {
    const span = document.createElement('span')
    span.style.fontFamily = `'${family}'`
    span.textContent = 'a'
    node.append(span)
  }
  document.body.append(node)
  return (fonts = getFontEmbedCSS(node).catch((error: unknown) => { fonts = null; throw error }).finally(() => node.remove()))
}
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Draws a slide to a PNG in the browser. It is laid out afresh, so it doesn't depend on the window it was seen in. */
export async function slideToPng(slide: Slide, story: Story, stats: Stats, shape: Shape): Promise<Blob> {
  const [width, height] = SIZE[shape]
  const host = document.createElement('div')
  host.setAttribute('aria-hidden', 'true')
  host.inert = true
  host.style.cssText = `position:fixed;left:-10000px;top:0;width:${width}px;height:${height}px`
  const sheet = document.createElement('div')
  sheet.style.cssText = `width:${width}px;height:${height}px`
  host.append(sheet)
  document.body.append(host)
  const root = createRoot(sheet)
  try {
    root.render(<StillContext value={true}><StorySlide slide={slide} story={story} stats={stats} mark /></StillContext>)
    for (let i = 0; i < 40 && !sheet.firstElementChild; i++) await wait(10)
    await document.fonts.ready
    await wait(80)
    const options = { width, height, pixelRatio: 3, fontEmbedCSS: await loadFonts(), skipAutoScale: true }
    // Safari paints the first pass before the embedded fonts are decoded. The second pass has them.
    if (/^((?!chrome|android).)*safari/i.test(navigator.userAgent)) await toBlob(sheet, options)
    const blob = await toBlob(sheet, options)
    if (!blob) throw new Error('The browser returned no image')
    return blob
  } finally {
    root.unmount()
    host.remove()
  }
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export const fileName = (story: Story, slide: Slide, index: number) =>
  `${story.isSample ? 'sample-' : ''}tiktok-wrapped-${story.title.toLowerCase().replace(/\W+/g, '-')}-${String(index + 1).padStart(2, '0')}-${slide.kind}.png`

export async function recapToZip(slides: { slide: Slide; index: number }[], story: Story, stats: Stats, shape: Shape, onProgress: (done: number) => void): Promise<Blob> {
  const { default: JSZip } = await import('jszip')
  const zip = new JSZip()
  for (const [i, { slide, index }] of slides.entries()) {
    zip.file(fileName(story, slide, index), await slideToPng(slide, story, stats, shape))
    onProgress(i + 1)
  }
  return zip.generateAsync({ type: 'blob' })
}
