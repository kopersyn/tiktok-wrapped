import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'

const FAMILY = "'Anybody Variable'"
const SIZE = 100
const STOPS = [64, 80, 100, 125, 150]
/** At its narrowest and heaviest the typeface lets letters touch. A little air keeps them apart. */
const SPACING = "0.014em"

interface Metrics { widths: number[]; ascent: number; descent: number }
const cache = new Map<string, Metrics>()
let probe: HTMLSpanElement | null = null
let pen: CanvasRenderingContext2D | null = null

function measure(text: string): Metrics {
  const known = cache.get(text)
  if (known) return known
  if (!probe) {
    probe = document.createElement('span')
    probe.setAttribute('aria-hidden', 'true')
    probe.style.cssText = `position:fixed;left:-9999px;top:0;visibility:hidden;white-space:pre;font:900 ${SIZE}px ${FAMILY};letter-spacing:${SPACING}`
    document.body.append(probe)
    pen = document.createElement('canvas').getContext('2d')!
  }
  probe.textContent = text
  const widths = STOPS.map((wdth) => {
    probe!.style.fontVariationSettings = `'wdth' ${wdth}`
    return probe!.getBoundingClientRect().width
  })
  pen!.font = `900 ${SIZE}px ${FAMILY}`
  const box = pen!.measureText(text)
  const metrics = { widths, ascent: box.actualBoundingBoxAscent, descent: Math.max(0, box.actualBoundingBoxDescent) }
  cache.set(text, metrics)
  return metrics
}

/** The width on the font's own axis that comes closest to the wanted shape. Scaling only covers what is left. */
function fit(metrics: Metrics, aspect: number): { wdth: number; width: number } {
  const wanted = aspect * (metrics.ascent + metrics.descent)
  const { widths } = metrics
  if (wanted <= widths[0]!) return { wdth: STOPS[0]!, width: widths[0]! }
  for (let i = 1; i < STOPS.length; i++) {
    if (wanted <= widths[i]!) {
      const part = (wanted - widths[i - 1]!) / (widths[i]! - widths[i - 1]! || 1)
      return { wdth: STOPS[i - 1]! + part * (STOPS[i]! - STOPS[i - 1]!), width: wanted }
    }
  }
  return { wdth: STOPS.at(-1)!, width: widths.at(-1)! }
}

interface Props {
  text: string
  className?: string
  style?: CSSProperties
  /** Shown in place of `text` while a number counts up. It keeps the final size. */
  live?: string
  /** How far letters may be pulled out of shape, as a factor. Past it, the text keeps its shape and stops short of the box. */
  maxDistortion?: number
  align?: 'start' | 'middle' | 'end'
}

/** Text that fills its box exactly, edge to edge and top to bottom. The box comes from the parent or the class. */
export function Stretch({ text, live, className, style, maxDistortion = 1.6, align = 'start' }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState<{ w: number; h: number } | null>(null)
  useLayoutEffect(() => {
    const node = ref.current!
    // offsetWidth ignores transforms, so an entrance animation that scales a parent does not upset the fit.
    const read = () => setBox((old) => (old?.w === node.offsetWidth && old.h === node.offsetHeight ? old : { w: node.offsetWidth, h: node.offsetHeight }))
    read()
    const observer = new ResizeObserver(read)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  let content = null
  if (box && box.w > 0 && box.h > 0 && text) {
    const metrics = measure(text)
    const { wdth, width } = fit(metrics, box.w / box.h)
    const height = metrics.ascent + metrics.descent
    let sx = box.w / width, sy = box.h / height
    if (sx / sy > maxDistortion) sx = sy * maxDistortion
    if (sy / sx > maxDistortion) sy = sx * maxDistortion
    const x = align === 'start' ? 0 : align === 'middle' ? (box.w - width * sx) / 2 : box.w - width * sx
    content = (
      <svg width={box.w} height={box.h} viewBox={`0 0 ${box.w} ${box.h}`} aria-hidden="true" style={{ display: 'block', overflow: 'visible' }}>
        <text
          transform={`translate(${x} ${(box.h - height * sy) / 2 + metrics.ascent * sy}) scale(${sx} ${sy})`}
          textLength={width} lengthAdjust="spacingAndGlyphs" fill="currentColor"
          style={{ fontFamily: FAMILY, fontWeight: 900, fontSize: SIZE, fontVariationSettings: `'wdth' ${wdth.toFixed(1)}`, letterSpacing: SPACING, whiteSpace: 'pre' }}
        >{live ?? text}</text>
      </svg>
    )
  }
  return <div ref={ref} className={className} style={style}><span className="sr-only">{text}</span>{content}</div>
}
