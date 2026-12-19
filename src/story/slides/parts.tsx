import type { ReactNode } from 'react'
import type { Stats } from '../../lib/stats/compute'
import { Stretch } from '../../ui/Stretch'
import { Enter, useCountUp } from '../../ui/motion'
import type { Slide, Story } from '../buildStory'
import type { Theme } from '../themes'

export interface SlideProps { slide: Slide; story: Story; stats: Stats; theme: Theme }

/** The sentence that leads into a slide. */
export function Lead({ children, delay = 0.05, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  return <Enter from={{ opacity: 0, x: -30 }} delay={delay} className={`narrow fs-44 tall:fs-85 ${className}`}>{children}</Enter>
}
export function Body({ children, delay = 0.7, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  return <Enter from={{ opacity: 0 }} delay={delay} className={`fs-19 tall:fs-43 leading-[1.35] font-[550] ${className}`}>{children}</Enter>
}
export function Note({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <Enter from={{ opacity: 0 }} delay={1} className={`fs-14 tall:fs-33 leading-[1.35] ${className}`}>{children}</Enter>
}
/** The slide's one big thing. Unrolls from its left edge. */
export function Big({ text, live, className, delay = 0.15, align }: { text: string; live?: string; className: string; delay?: number; align?: 'start' | 'middle' | 'end' }) {
  return (
    <Enter from={{ clipPath: 'inset(-5% 100% -5% 0%)' }} to={{ clipPath: 'inset(-5% -5% -5% -5%)' }} delay={delay} transition={{ duration: 0.9, ease: [0.2, 0.9, 0.2, 1] }} className={className}>
      <Stretch text={text} live={live} align={align} className="size-full" />
    </Enter>
  )
}
export function CountBig({ value, format, className, align }: { value: number; format: (n: number) => string; className: string; align?: 'start' | 'middle' | 'end' }) {
  const shown = useCountUp(value)
  return <Big text={format(value)} live={format(shown)} className={className} align={align} />
}
export const pad = 'absolute inset-0 px-6 py-5 tall:px-7 tall:pt-16 tall:pb-14 flex flex-col'
