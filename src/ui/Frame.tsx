import { motion } from 'framer-motion'
import { useId } from 'react'
import { EnterG, useStill } from './motion'

/** The one shape of this product: a video, 9 by 16. `w` sets the size, and x and y are its centre. */
export function Frame({ x = 0, y = 0, w, h = (w * 16) / 9, rotate = 0, fill, opacity }: { x?: number; y?: number; w: number; h?: number; rotate?: number; fill: string; opacity?: number }) {
  return <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={Math.min(w, h) * 0.18} fill={fill} opacity={opacity} transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined} />
}

export function Gradient({ id, stops, angle = 90 }: { id: string; stops: string[]; angle?: number }) {
  return (
    <linearGradient id={id} gradientTransform={`rotate(${angle} .5 .5)`}>
      {stops.map((color, i) => <stop key={i} offset={i / (stops.length - 1)} stopColor={color} />)}
    </linearGradient>
  )
}
export const useGradientId = () => `g${useId().replace(/[^\w-]/g, '')}`

/** Videos inside videos. Turns slowly for as long as it is on screen. */
export function Tunnel({ colors, className, count = 8, twist = 11, spin = true }: { colors: string[]; className?: string; count?: number; twist?: number; spin?: boolean }) {
  const still = useStill()
  return (
    <svg viewBox="-100 -100 200 200" className={className} aria-hidden="true" style={{ overflow: 'visible' }}>
      <motion.g animate={still || !spin ? undefined : { rotate: 360 }} transition={{ duration: 120, repeat: Infinity, ease: 'linear' }}>
        {Array.from({ length: count }, (_, i) => {
          const w = 96 * 0.8 ** i
          return (
            <EnterG key={i} from={{ scale: 0, rotate: -90 }} delay={0.06 * (count - i)} transition={{ type: 'spring', stiffness: 70, damping: 15 }}>
              <Frame w={w} rotate={-18 + i * twist} fill={colors[i % colors.length]!} />
            </EnterG>
          )
        })}
      </motion.g>
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="-13 -13 26 26" className={className} aria-hidden="true">
      <Frame w={13} rotate={-24} fill="var(--color-flare)" /><Frame w={10} rotate={-8} fill="var(--color-tang)" /><Frame w={7} rotate={10} fill="var(--color-butter)" />
    </svg>
  )
}
