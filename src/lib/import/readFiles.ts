import JSZip from 'jszip'
import { buildDataset } from '../model/normalize'
import type { Dataset } from '../model/types'
import { hasSections, parseExport, type ParsedExport } from '../parse/parseExport'
import { classifyTxt, parseTxtRecords } from '../parse/parseTxt'
import { ImportError, errors } from './errors'

export type ImportPhase = 'reading' | 'unpacking' | 'parsing' | 'organising'
export interface ImportProgress { phase: ImportPhase; fraction: number; detail?: string }
export type OnProgress = (progress: ImportProgress) => void

/** V8 cannot hold a longer string than about 512 MB. */
const MAX_ENTRY = 480 * 1024 * 1024
const MAX_ARCHIVE = 2 * 1024 ** 3
const IGNORED = /(^|\/)(__MACOSX\/|\._|\.DS_Store)/

export interface InputFile { name: string; size: number; bytes(): Promise<ArrayBuffer> }
interface TextFile { path: string; text: string }

/** Files in, dataset out. One bad file among several becomes a warning; if nothing is usable, the first problem is thrown. */
export async function importFiles(files: InputFile[], onProgress: OnProgress = () => {}): Promise<Dataset> {
  const parts: ParsedExport[] = []
  const problems: ImportError[] = []
  const sources: string[] = []
  const untouched: string[] = []
  const looseTxt: TextFile[] = []

  for (const [i, file] of files.entries()) {
    const report: OnProgress = (p) => onProgress({ ...p, fraction: (i + p.fraction) / files.length })
    try {
      const texts = await readFile(file, report)
      report({ phase: 'parsing', fraction: 0.7, detail: file.name })
      await breathe()
      const jsons = texts.filter((t) => isJson(t))
      for (const json of jsons) {
        const parsed = parseExport(parseJson(json))
        if (hasSections(parsed)) parts.push(parsed)
        else if (jsons.length === 1) throw parsed.schema === 'other-json' && !parsed.untouched.length ? errors.notTikTok(file.name) : errors.noData(file.name)
      }
      const txt = texts.filter((t) => !isJson(t))
      if (texts.length === 1 && txt.length === 1 && /\.txt$/i.test(file.name)) looseTxt.push({ path: file.name, text: txt[0]!.text })
      else if (txt.length && !jsons.length) parts.push(parseTxtFiles(txt, file.name, untouched))
      if (jsons.length && !parts.length) throw errors.notTikTok(file.name)
      sources.push(file.name)
    } catch (error) {
      problems.push(error instanceof ImportError ? error : new ImportError(`${file.name} couldn’t be read`, error instanceof Error ? error.message : 'Try downloading it again.'))
    }
  }
  if (looseTxt.length) {
    try {
      parts.push(parseTxtFiles(looseTxt, looseTxt.length === 1 ? looseTxt[0]!.path : 'These TXT files', untouched))
    } catch (error) {
      problems.push(error as ImportError)
    }
  }
  if (parts.length === 0) throw problems[0] ?? new ImportError('No file was chosen', 'Choose the ZIP you downloaded from TikTok.')

  onProgress({ phase: 'organising', fraction: 0.92 })
  await breathe()
  const dataset = buildDataset(parts, { sources, untouched, warnings: problems.map((p) => `${p.title}. ${p.fix}`) })
  onProgress({ phase: 'organising', fraction: 1 })
  return dataset
}

/** Goes by what the file starts with, because phones and browsers rename downloads. */
async function readFile(file: InputFile, onProgress: OnProgress): Promise<TextFile[]> {
  if (file.size === 0) throw errors.empty(file.name)
  if (file.size > MAX_ARCHIVE) throw errors.tooLarge(file.name)
  onProgress({ phase: 'reading', fraction: 0.05, detail: file.name })
  const bytes = await file.bytes()
  const head = new Uint8Array(bytes, 0, Math.min(4, bytes.byteLength))
  if (head[0] === 0x50 && head[1] === 0x4b) return readZip(bytes, file.name, onProgress)
  if (/\.zip$/i.test(file.name)) throw errors.badZip(file.name)
  const start = decode(bytes.slice(0, 512)).trimStart()
  const textual = /^[{[]/.test(start) || /\.(json|txt)$/i.test(file.name)
  if (!textual || /^(<|%PDF)/.test(start)) throw errors.type(file.name)
  if (bytes.byteLength > MAX_ENTRY) throw errors.tooLarge(file.name)
  return [{ path: file.name, text: decode(bytes) }]
}

async function readZip(bytes: ArrayBuffer, name: string, onProgress: OnProgress, nested = false): Promise<TextFile[]> {
  onProgress({ phase: 'unpacking', fraction: 0.15, detail: name })
  const zip = await JSZip.loadAsync(bytes).catch((error: unknown) => {
    throw /encrypt/i.test(String(error)) ? errors.lockedZip(name) : errors.badZip(name)
  })
  const entries = Object.values(zip.files).filter((entry) => !entry.dir && !IGNORED.test(entry.name))
  const json = entries.filter((entry) => /\.json$/i.test(entry.name))
  const exact = json.filter((entry) => /user_data/i.test(entry.name))
  const txt = entries.filter((entry) => /\.txt$/i.test(entry.name))
  const wanted = exact.length ? exact : json.length ? json : txt
  if (!wanted.length) {
    const inner = entries.filter((entry) => /\.zip$/i.test(entry.name))
    if (inner.length && !nested) {
      const all: TextFile[] = []
      for (const entry of inner) all.push(...(await readZip(await entry.async('arraybuffer'), entry.name, onProgress, true)))
      return all
    }
    throw errors.notTikTok(name)
  }
  const texts: TextFile[] = []
  for (const [i, entry] of wanted.entries()) {
    const size = (entry as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize ?? 0
    if (size > MAX_ENTRY) throw errors.tooLarge(entry.name)
    const data = await entry
      .async('uint8array', (meta) => onProgress({ phase: 'unpacking', fraction: 0.15 + (0.5 * (i + meta.percent / 100)) / wanted.length, detail: entry.name }))
      .catch(() => { throw errors.badZip(name) })
    texts.push({ path: entry.name, text: decode(data) })
  }
  return texts
}

function parseTxtFiles(files: TextFile[], name: string, untouched: string[]): ParsedExport {
  const root: Record<string, unknown[]> = {}
  for (const file of files) {
    const kind = classifyTxt(file.path)
    if (kind.type === 'sensitive') untouched.push(kind.label)
    if (kind.type !== 'section') continue
    ;(root[kind.key] ??= []).push(...parseTxtRecords(file.text))
  }
  const parsed = parseExport(root)
  if (!hasSections(parsed)) throw files.some((f) => /tiktok/i.test(f.path + f.text.slice(0, 4000))) ? errors.translatedTxt(name) : errors.notTikTok(name)
  return { ...parsed, schema: 'txt' }
}

const isJson = (file: TextFile) => /\.json$/i.test(file.path) || /^\uFEFF?\s*[{[]/.test(file.text.slice(0, 64))

function parseJson(file: TextFile): unknown {
  try {
    return JSON.parse(file.text.replace(/^\uFEFF/, ''))
  } catch {
    throw errors.badJson(file.path.split('/').pop()!)
  }
}

function decode(bytes: ArrayBuffer | Uint8Array): string {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  const utf16 = view[0] === 0xff && view[1] === 0xfe ? 'utf-16le' : view[0] === 0xfe && view[1] === 0xff ? 'utf-16be' : 'utf-8'
  return new TextDecoder(utf16).decode(view)
}

const breathe = () => new Promise<void>((resolve) => setTimeout(resolve, 0))
