import { motion } from 'framer-motion'
import { Frame } from './Frame'
import { useStill } from './motion'

const SHIELD = 'M0-92C24-74 52-66 78-64V-8C78 42 46 76 0 94C-46 76-78 42-78-8V-64C-52-66-24-74 0-92Z'

export const LockIcon = ({ className = 'size-6' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} aria-hidden="true">
    <path d="M7.5 11V7.5a4.5 4.5 0 0 1 9 0V11" fill="none" stroke="currentColor" strokeWidth="2.8" />
    <rect x="4" y="10" width="16" height="12" rx="3" fill="currentColor" />
  </svg>
)
export const ShieldIcon = ({ className = 'size-6' }: { className?: string }) => (
  <svg viewBox="-100 -100 200 200" className={`shrink-0 ${className}`} aria-hidden="true">
    <path d={SHIELD} fill="currentColor" stroke="currentColor" strokeWidth="10" strokeLinejoin="round" />
    <path d="M-34 0-8 27 38-27" fill="none" stroke="var(--color-grape)" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const INSIDE = [
  [-50, -34, 26, -14, 'flare'], [46, -36, 24, 12, 'tang'], [-46, 22, 22, 10, 'butter'], [46, 20, 25, -12, 'violet'], [0, 64, 20, 6, 'blue'], [0, -62, 20, -5, 'white'],
] as const

/** Your videos, inside a shield, behind a lock. They move a little and never get out. */
export function Vault({ className }: { className?: string }) {
  const still = useStill()
  return (
    <svg viewBox="-100 -100 200 200" className={className} role="img" aria-label="A locked shield with your videos inside">
      <path d={SHIELD} fill="var(--color-mint)" stroke="var(--color-mint)" strokeWidth="10" strokeLinejoin="round" />
      <path d={SHIELD} fill="var(--color-grape)" transform="scale(.88)" />
      {INSIDE.map(([x, y, w, rotate, color], i) => (
        <motion.g key={color} animate={still ? undefined : { y: [0, i % 2 ? 4 : -4, 0] }} transition={{ duration: 5 + i * 0.7, repeat: Infinity, ease: 'easeInOut' }}>
          <Frame x={x} y={y} w={w * 0.78} rotate={rotate} fill={`var(--color-${color})`} />
        </motion.g>
      ))}
      <motion.path
        d="M-19 0V-17a19 19 0 0 1 38 0V0" fill="none" stroke="var(--color-mint)" strokeWidth="10"
        initial={still ? false : { y: -15 }} whileInView={{ y: 0 }} viewport={{ once: true, amount: 0.7 }} transition={{ type: 'spring', stiffness: 420, damping: 18, delay: 0.5 }}
      />
      <rect x="-33" y="-8" width="66" height="50" rx="11" fill="var(--color-mint)" />
      <circle cy="12" r="6.5" fill="var(--color-grape)" /><rect x="-3" y="13" width="6" height="15" rx="3" fill="var(--color-grape)" />
    </svg>
  )
}

/** Said wherever a file is asked for. */
export const LocalPromise = ({ className = '' }: { className?: string }) => (
  <p className={`flex items-center gap-2.5 font-[650] ${className}`}><LockIcon />Your files are processed locally. Nothing gets uploaded.</p>
)
