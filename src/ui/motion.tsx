import { animate, motion, useReducedMotion, type TargetAndTransition, type Transition } from 'framer-motion'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

/** True while a slide is drawn for a PNG: everything stands in its final place at once. */
export const StillContext = createContext(false)
export function useStill() {
  const still = useContext(StillContext)
  const reduced = useReducedMotion()
  return still || !!reduced
}

export const spring: Transition = { type: 'spring', stiffness: 170, damping: 22 }
export const snappy: Transition = { type: 'spring', stiffness: 320, damping: 26 }
export const swift: Transition = { duration: 0.8, ease: [0.2, 0.9, 0.2, 1] }

interface EnterProps { from: TargetAndTransition; to?: TargetAndTransition; delay?: number; transition?: Transition; className?: string; children?: ReactNode; style?: React.CSSProperties }

const REST: TargetAndTransition = { opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }
function props({ from, to, delay = 0, transition = swift }: EnterProps, still: boolean) {
  const rest: Record<string, unknown> = {}
  for (const key of Object.keys(from)) rest[key] = (REST as Record<string, unknown>)[key]
  return { initial: still ? (false as const) : from, animate: { ...rest, ...to } as TargetAndTransition, transition: still ? { duration: 0 } : { ...transition, delay } }
}

/** Animates from `from` to its natural place, or is simply there when the slide stands still. */
export function Enter(p: EnterProps) {
  return <motion.div className={p.className} style={p.style} {...props(p, useStill())}>{p.children}</motion.div>
}
export function EnterG(p: EnterProps) {
  return <motion.g style={p.style} {...props(p, useStill())}>{p.children}</motion.g>
}

/** Counts to `value`. Starts at 60%, so the number of digits rarely changes on the way. */
export function useCountUp(value: number, delay = 0.2): number {
  const still = useStill()
  const [shown, setShown] = useState(still ? value : Math.round(value * 0.6))
  useEffect(() => {
    if (still) { setShown(value); return }
    const controls = animate(value * 0.6, value, { duration: 1.6, delay, ease: [0.15, 0.85, 0.25, 1], onUpdate: (v) => setShown(Math.round(v)) })
    return () => controls.stop()
  }, [value, still, delay])
  return shown
}
