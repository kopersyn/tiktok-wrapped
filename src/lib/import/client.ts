import type { Dataset } from '../model/types'
import { ImportError } from './errors'
import type { OnProgress } from './readFiles'
import type { WorkerMessage } from './worker'

/** Runs an import off the main thread, so the page stays alive while a few hundred thousand records are read. */
export function importInWorker(files: File[], onProgress: OnProgress, signal?: AbortSignal): Promise<Dataset> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    const finish = (settle: () => void) => { worker.terminate(); settle() }
    signal?.addEventListener('abort', () => finish(() => reject(new DOMException('Cancelled', 'AbortError'))))
    worker.onmessage = ({ data }: MessageEvent<WorkerMessage>) => {
      if (data.type === 'progress') onProgress(data.progress)
      else if (data.type === 'done') finish(() => resolve(data.dataset))
      else finish(() => reject(new ImportError(data.title, data.fix)))
    }
    worker.onerror = () => finish(() => reject(new ImportError('Your browser ran out of room for this file', 'Close other tabs and try again, or try on a computer.')))
    worker.postMessage(files)
  })
}
