import { useEffect, useState } from 'react'
import { go } from '../state/router'
import { useStore } from '../state/store'

/** Asks once more in place, because an import that was not saved cannot be brought back. */
export function ClearAll({ className = '' }: { className?: string }) {
  const { dataset, clear } = useStore()
  const [asking, setAsking] = useState(false)
  useEffect(() => {
    if (!asking) return
    const timer = setTimeout(() => setAsking(false), 5000)
    return () => clearTimeout(timer)
  }, [asking])
  if (!dataset) return null
  const press = async () => {
    if (!asking && !dataset.isSample) return setAsking(true)
    await clear()
    go('import')
  }
  return <button onClick={() => void press()} aria-live="polite" className={className}>{dataset.isSample ? 'Close sample' : asking ? 'Yes, clear it all' : 'Clear all data'}</button>
}
