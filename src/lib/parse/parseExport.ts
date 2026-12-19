import type { ActivityRecord, Category, Dataset, ExportSchema } from '../model/types'
import { FIELDS, SECTION_TO_CATEGORY, SENSITIVE, keyOf } from './schema'
import { parseTimestamp } from './timestamp'
import { creatorFrom, videoIdFrom } from './video'

type Json = Record<string, unknown>
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)

/** One file's worth of sections, before merging and de-duplicating. */
export interface ParsedExport {
  schema: ExportSchema
  /** A category that is missing here was missing in the file. */
  sections: Partial<Record<Category, { records: ActivityRecord[]; malformed: number }>>
  username?: string
  lifetime: Dataset['lifetime']
  untouched: string[]
}

export const hasSections = (parsed: ParsedExport) => Object.keys(parsed.sections).length > 0

const MAX_DEPTH = 6

export function parseExport(root: unknown): ParsedExport {
  const out: ParsedExport = { schema: 'other-json', sections: {}, lifetime: {}, untouched: [] }
  if (!isObject(root)) return out
  const top = new Set(Object.keys(root).map(keyOf))
  if (top.has('youractivity') || top.has('likesandfavorites') || top.has('profileandsettings')) out.schema = 'modern-json'
  else if (top.has('activity')) out.schema = 'legacy-json'

  const untouched = new Set<string>()
  walk(root, 0)
  out.untouched = [...untouched]
  return out

  function walk(node: Json, depth: number) {
    if (depth > MAX_DEPTH) return
    for (const [rawKey, value] of Object.entries(node)) {
      const key = keyOf(rawKey)
      const sensitive = SENSITIVE[key]
      if (sensitive) {
        if (!isBlank(value)) untouched.add(sensitive)
        continue
      }
      const category = SECTION_TO_CATEGORY.get(key)
      if (category) {
        const entries = entriesOf(value, category)
        if (entries) {
          addSection(category, entries)
          continue
        }
      }
      if (key === 'profilemap' || ((key === 'profileinfo' || key === 'profileinformation') && isObject(value) && !('ProfileMap' in value))) {
        // Only the handle is read. Email, phone and birth date sit right beside it and stay there.
        if (isObject(value)) out.username ??= pick(value, ['username']) || undefined
        continue
      }
      if (key === 'activitysummarymap' && isObject(value)) {
        out.lifetime = {
          watchedToEnd: count(value.videosWatchedToTheEndSinceAccountRegistration),
          commented: count(value.videosCommentedOnSinceAccountRegistration),
          shared: count(value.videosSharedSinceAccountRegistration),
        }
        continue
      }
      if (isObject(value)) walk(value, depth + 1)
    }
  }

  function addSection(category: Category, entries: unknown[]) {
    const section = (out.sections[category] ??= { records: [], malformed: 0 })
    for (const entry of entries) {
      const record = isObject(entry) ? toRecord(category, entry) : null
      if (record) section.records.push(record)
      else section.malformed++
    }
  }
}

/** Finds the list in a section: the array itself, a wrapped array, a null list (TikTok's way to say "none") or a map. */
function entriesOf(value: unknown, category: Category): unknown[] | null {
  if (Array.isArray(value)) return value
  if (value === null) return []
  if (!isObject(value)) return null
  if (category === 'live') {
    const map = Object.entries(value).find(([key]) => keyOf(key) === 'watchlivemap')?.[1]
    // TikTok writes a placeholder under "-1" when there is nothing to list.
    if (isObject(map)) return Object.entries(map).filter(([id, v]) => !(id === '-1' && isObject(v) && !v.Link)).map(([, v]) => v)
    if (map === null) return []
  }
  const values = Object.entries(value)
  if (values.length === 0) return []
  // Another section nested under the same name ("Comment" > "Comments") is left to the walk.
  if (values.some(([key, v]) => SECTION_TO_CATEGORY.has(keyOf(key)) && isObject(v))) return null
  const arrays = values.filter(([, v]) => Array.isArray(v))
  if (arrays.length > 0) return arrays.flatMap(([, v]) => v as unknown[])
  return values.some(([key, v]) => v === null && /list$|^following$/i.test(key)) ? [] : null
}

function toRecord(category: Category, entry: Json): ActivityRecord | null {
  const fields = new Map<string, unknown>()
  for (const [key, value] of Object.entries(entry)) fields.set(keyOf(key), value)
  const get = (names: readonly string[]) => {
    for (const name of names) {
      const value = fields.get(name)
      if (typeof value === 'string' && value.trim()) return value.trim()
      if (typeof value === 'number') return String(value)
    }
    return undefined
  }
  const record: ActivityRecord = { t: null }
  for (const name of FIELDS.date) {
    if (!fields.has(name)) continue
    record.t = parseTimestamp(fields.get(name))
    if (record.t !== null) break
  }

  const link = get(FIELDS.link)
  if (category === 'search') record.text = get(FIELDS.term)
  else if (category === 'comment') record.text = get(FIELDS.comment)
  else if (category === 'following' || category === 'follower') record.creator = get(FIELDS.user)
  else if (category === 'post') {
    // Links to your own posts are signed download URLs. They are credentials, so they are not kept.
    record.text = get(FIELDS.title)
  } else {
    if (link) {
      record.url = link
      record.videoId = videoIdFrom(link)
    }
    const creator = creatorFrom(link) ?? get(FIELDS.creator)?.replace(/^@/, '').toLowerCase()
    if (creator && category !== 'favoriteSound' && category !== 'favoriteHashtag' && category !== 'favoriteEffect') record.creator = creator
    const text = [get(FIELDS.title), get(FIELDS.caption)].filter((part, i, all) => part && all.indexOf(part) === i).join('\n')
    if (text && category !== 'share') record.text = text
    if (category === 'share') record.method = get(FIELDS.method)
  }
  // Optional keys that stayed undefined only cost memory in a list of hundreds of thousands.
  for (const key of Object.keys(record) as (keyof ActivityRecord)[]) if (record[key] === undefined) delete record[key]
  const hasContent = record.t !== null || record.url || record.text || record.creator
  return hasContent ? record : null
}

function pick(node: Json, names: string[]): string {
  for (const [key, value] of Object.entries(node)) {
    if (names.includes(keyOf(key)) && typeof value === 'string' && value.trim() && value !== 'None') return value.trim().replace(/^@/, '')
  }
  return ''
}

function count(value: unknown): number | undefined {
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() ? Number(value) : NaN
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

function isBlank(value: unknown): boolean {
  if (value === null || value === undefined || value === '') return true
  if (Array.isArray(value)) return value.length === 0
  return isObject(value) ? Object.values(value).every(isBlank) : false
}

