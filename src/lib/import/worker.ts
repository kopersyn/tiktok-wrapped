import { ImportError } from './errors'
import { importFiles, type ImportProgress } from './readFiles'
import type { Dataset } from '../model/types'

export type WorkerMessage =
  | { type: 'progress'; progress: ImportProgress }
  | { type: 'done'; dataset: Dataset }
  | { type: 'error'; title: string; fix: string }

const post = (message: WorkerMessage) => (self as unknown as DedicatedWorkerGlobalScope).postMessage(message)

self.onmessage = async (event: MessageEvent<File[]>) => {
  try {
    const files = event.data.map((file) => ({ name: file.name, size: file.size, bytes: () => file.arrayBuffer() }))
    const dataset = await importFiles(files, (progress) => post({ type: 'progress', progress }))
    post({ type: 'done', dataset })
  } catch (error) {
    if (error instanceof ImportError) post({ type: 'error', title: error.title, fix: error.fix })
    else post({ type: 'error', title: 'This file couldn’t be read', fix: error instanceof Error ? error.message : 'Download it from TikTok again.' })
  }
}
