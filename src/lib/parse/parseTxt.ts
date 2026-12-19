import { SECTION_TO_CATEGORY, SENSITIVE, keyOf } from './schema'

export type TxtKind = { type: 'section'; key: string } | { type: 'sensitive'; label: string } | { type: 'unknown' }

/** "Your Activity/Watch History (1).txt" is the section "watchhistory". A trailing _2 is a continued list. */
export function classifyTxt(path: string): TxtKind {
  const name = path.split('/').pop()!.replace(/\.txt$/i, '').replace(/\s*\(\d+\)$|_\d+$/, '')
  const key = keyOf(name)
  if (SECTION_TO_CATEGORY.has(key)) return { type: 'section', key }
  const label = SENSITIVE[key] ?? path.split('/').slice(0, -1).map((part) => SENSITIVE[keyOf(part)]).find(Boolean)
  return label ? { type: 'sensitive', label } : { type: 'unknown' }
}

const DATE_LINE = /^[^:：\n]{1,60}[:：]{1,2}\s*\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/
const FIELD_LINE = /^([\p{L}][\p{L}\p{N} _'()-]{0,40})[:：]{1,2}\s?(.*)$/u

/**
 * The TXT export is a list of "Label: value" lines, where each record opens with its date.
 * Splitting on dates and not on blank lines keeps comments that contain blank lines whole.
 */
export function parseTxtRecords(text: string): Record<string, string>[] {
  const records: Record<string, string>[] = []
  let current: Record<string, string> | null = null
  let lastKey = ''
  for (const line of text.replace(/^\uFEFF/, '').split(/\r\n?|\n/)) {
    if (DATE_LINE.test(line)) {
      current = {}
      records.push(current)
      const at = line.search(/[:：]/)
      current.Date = line.slice(at).replace(/^[:：]+\s*/, '').trim()
      lastKey = ''
      continue
    }
    if (!current || !line.trim()) continue
    const field = FIELD_LINE.exec(line)
    // A comment may well contain "note: …", so only labels that are new to this record open a field.
    if (field && !(field[1]! in current) && !/^https?$/i.test(field[1]!) && !(lastKey && keyOf(lastKey) === 'comment' && !KNOWN.has(keyOf(field[1]!)))) {
      lastKey = field[1]!
      current[lastKey] = field[2]!.trim()
    } else if (lastKey) {
      current[lastKey] += `\n${line.trim()}`
    }
  }
  return records
}

const KNOWN = new Set(['link', 'url', 'photo', 'originalpostlandingpagelink'])
