import type { Dataset } from './model/types'

/** Saving is off until the person switches it on. One record, in this browser only. */
const NAME = 'tiktok-wrapped', STORE = 'import', KEY = 'current'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode)
      const request = work(tx.objectStore(STORE))
      tx.oncomplete = () => resolve(request.result)
      tx.onerror = tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}
export const saveDataset = (dataset: Dataset) => run('readwrite', (s) => s.put(dataset, KEY))
export async function loadDataset(): Promise<Dataset | null> {
  // Opening would create the database, so visitors who never saved anything get none.
  if (indexedDB.databases && !(await indexedDB.databases()).some((d) => d.name === NAME)) return null
  const saved = await run('readonly', (s) => s.get(KEY) as IDBRequest<Dataset | undefined>)
  return saved?.version === 1 ? saved : null
}
export const forgetDataset = () => new Promise<void>((resolve, reject) => {
  const request = indexedDB.deleteDatabase(NAME)
  request.onsuccess = () => resolve()
  request.onerror = () => reject(request.error)
})
