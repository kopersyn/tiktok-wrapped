import { motion } from 'framer-motion'
import { useRef, useState, type DragEvent } from 'react'
import { plural } from '../lib/format'
import { importInWorker } from '../lib/import/client'
import { ImportError } from '../lib/import/errors'
import type { ImportProgress } from '../lib/import/readFiles'
import { useStore } from '../state/store'
import { LocalPromise } from './Privacy'

type Status = { is: 'idle' } | { is: 'busy'; progress: ImportProgress; names: string } | { is: 'failed'; title: string; fix: string }
const PHASE = { reading: 'Opening the file', unpacking: 'Unpacking', parsing: 'Reading your activity', organising: 'Putting it in order' }

/** Takes a file by drop or by button, reads it in a worker, and calls `onDone` once it is open. */
export function DropZone({ onDone, className = '' }: { onDone?(): void; className?: string }) {
  const { load } = useStore()
  const [status, setStatus] = useState<Status>({ is: 'idle' })
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const abort = useRef<AbortController | null>(null)

  const start = async (files: File[]) => {
    if (!files.length || status.is === 'busy') return
    abort.current = new AbortController()
    const names = files.length === 1 ? files[0]!.name : plural(files.length, 'file')
    setStatus({ is: 'busy', names, progress: { phase: 'reading', fraction: 0 } })
    try {
      load(await importInWorker(files, (progress) => setStatus({ is: 'busy', names, progress }), abort.current.signal))
      onDone?.()
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') setStatus({ is: 'idle' })
      else if (error instanceof ImportError) setStatus({ is: 'failed', title: error.title, fix: error.fix })
      else setStatus({ is: 'failed', title: 'This file couldn’t be read', fix: 'Download it from TikTok again and retry.' })
    }
  }
  const onDrop = (event: DragEvent) => { event.preventDefault(); setOver(false); void start([...event.dataTransfer.files]) }

  return (
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={onDrop}
        className={`relative flex pt-52 sm:min-h-[min(34rem,70dvh)] flex-col justify-end overflow-hidden rounded-[2rem] px-6 pb-6 transition-colors duration-300 sm:p-10 ${status.is === 'failed' ? 'bg-flare text-grape' : over ? 'bg-violet text-white' : 'bg-blue text-white'} ${className}`}
      >
        <Stack open={over} fraction={status.is === 'busy' ? status.progress.fraction : null} />
        <div className="relative max-w-[34rem]" aria-live="polite">
          {status.is === 'busy' ? (
            <>
              <p className="narrow text-5xl sm:text-6xl">{PHASE[status.progress.phase]}</p>
              <p className="mt-3 truncate text-lg">{status.names}, {Math.round(status.progress.fraction * 100)}%</p>
              <button onClick={() => abort.current?.abort()} className="btn mt-6 bg-white/15">Cancel</button>
            </>
          ) : (
            <>
              <p className="narrow text-5xl break-words sm:text-6xl">{status.is === 'failed' ? status.title : over ? 'Let go' : 'Drop the ZIP here'}</p>
              <p className="mt-3 text-lg leading-normal">{status.is === 'failed' ? status.fix : 'No need to unpack it. JSON and TXT files work too, and you can add several exports at once. Overlaps are only counted once.'}</p>
              <button onClick={() => input.current?.click()} className={`btn mt-6 ${status.is === 'failed' ? 'bg-grape text-white' : 'bg-butter text-grape'}`}>{status.is === 'failed' ? 'Choose another file' : 'Choose a file'}</button>
              <LocalPromise className="mt-6" />
            </>
          )}
          <input ref={input} type="file" multiple accept=".zip,.json,.txt,application/zip,application/json,text/plain" className="sr-only" tabIndex={-1} aria-label="TikTok data file" onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ''; void start(files) }} />
        </div>
      </div>
  )
}

/** A hand of videos that fans out to take the file, and fills up as it is read. */
function Stack({ open, fraction }: { open: boolean; fraction: number | null }) {
  const colors = ['var(--color-violet)', 'var(--color-flare)', 'var(--color-tang)', 'var(--color-butter)', 'var(--color-mint)']
  return (
    <div className="pointer-events-none absolute right-6 top-[-3rem] h-56 opacity-95 sm:right-[8%] sm:top-[10%] sm:h-[80%]" style={{ aspectRatio: '9/16' }} aria-hidden="true">
      {colors.map((color, i) => {
        const lit = fraction === null || fraction * colors.length >= i
        return <motion.div key={color} className="absolute inset-0 rounded-[12%/7%]" style={{ background: color, transformOrigin: '50% 110%' }} initial={false} animate={{ rotate: (i - 3) * (open ? 17 : 9), scale: lit ? 1 - i * 0.07 : 0.2, opacity: lit ? 1 : 0 }} transition={{ type: 'spring', stiffness: 160, damping: 17 }} />
      })}
    </div>
  )
}
