import { useStore, type Period } from '../state/store'

export function PeriodPicker({ className = '' }: { className?: string }) {
  const { years, period, setPeriod } = useStore()
  if (years.length < 1) return null
  const options: [Period, string][] = [...years.map((y): [Period, string] => [y.year, String(y.year)]), ['all', 'All time']]
  return (
    <div role="radiogroup" aria-label="Period" className={`flex flex-wrap gap-2 ${className}`}>
      {options.map(([value, label]) => (
        <button key={value} role="radio" aria-checked={period === value} onClick={() => setPeriod(value)} className="regular min-h-11 rounded-xl border-2 border-current px-4 text-base aria-checked:border-grape aria-checked:bg-grape aria-checked:text-white">{label}</button>
      ))}
    </div>
  )
}
