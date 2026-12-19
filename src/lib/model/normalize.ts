import type { ParsedExport } from '../parse/parseExport'
import type { ActivityRecord, Category, CategoryReport, Dataset } from './types'
import { CATEGORIES } from './types'

/**
 * Merges files into one dataset, sorted by time.
 *
 * A duplicate has the same second and the same content. That happens when two exports overlap, or when TikTok lists an
 * entry twice. Watching a video again later has another timestamp and stays: rewatches are real.
 * Undated records are never called duplicates, since nothing shows that they are.
 */
export function buildDataset(parts: ParsedExport[], meta: { sources: string[]; warnings?: string[]; untouched?: string[]; isSample?: boolean }): Dataset {
  const records = {} as Record<Category, ActivityRecord[]>
  const report = {} as Record<Category, CategoryReport>
  for (const category of CATEGORIES) {
    const sections = parts.flatMap((part) => part.sections[category] ?? [])
    const all: ActivityRecord[] = []
    const seen = new Set<string>()
    let rawCount = 0, duplicates = 0, undated = 0, malformed = 0
    for (const section of sections) {
      rawCount += section.records.length + section.malformed
      malformed += section.malformed
      for (const record of section.records) {
        if (record.t === null) undated++
        else {
          const key = `${record.t}|${record.url ?? ''}|${record.text ?? ''}|${record.creator ?? ''}|${record.method ?? ''}`
          if (seen.has(key)) {
            duplicates++
            continue
          }
          seen.add(key)
        }
        all.push(record)
      }
    }
    all.sort((a, b) => (a.t ?? -1) - (b.t ?? -1))
    records[category] = all
    report[category] = {
      state: sections.length === 0 ? 'absent' : all.length === 0 ? 'empty' : 'present',
      rawCount, kept: all.length, duplicates, undated, malformed,
      first: all[undated]?.t ?? null,
      last: undated < all.length ? all[all.length - 1]!.t : null,
    }
  }
  return {
    version: 1, records, report,
    profile: { username: parts.find((p) => p.username)?.username },
    lifetime: parts.find((p) => p.lifetime.watchedToEnd !== undefined)?.lifetime ?? {},
    schemas: [...new Set(parts.map((p) => p.schema))],
    sources: meta.sources,
    warnings: meta.warnings ?? [],
    untouched: [...new Set([...parts.flatMap((p) => p.untouched), ...(meta.untouched ?? [])])],
    isSample: meta.isSample ?? false,
  }
}
