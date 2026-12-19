export interface Counted { label: string; count: number }

/** "  Pasta  Recipe" and "pasta recipe" are one search. It is shown the way it was typed most often. */
export function countSearches(terms: string[]): Counted[] {
  return countVariants(terms.map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean))
}

/** Tags that ask for reach and say nothing about a video. */
const GENERIC = /^(fy|fyp+|fypシ.*|fypage|foryou.*|foru|4u|viral.*|trend.*|tiktok.*|parati|pourtoi|dlaciebie|dc|xyzbca|xybca|goviral|blowthisup|capcut|duet|stitch|greenscreen|explore|virale?|pov)$/iu

export function countHashtags(entries: { id?: string; text?: string }[]): { items: Counted[]; videos: number } {
  const seen = new Set<string>()
  const tags: string[] = []
  let videos = 0
  for (const { id, text } of entries) {
    if (!text || (id && seen.has(id))) continue
    if (id) seen.add(id)
    const found = new Set([...text.matchAll(/#([\p{L}\p{N}_]{2,40})/gu)].map((m) => m[1]!.toLowerCase()).filter((tag) => !GENERIC.test(tag)))
    if (!found.size) continue
    videos++
    tags.push(...found)
  }
  return { items: countVariants(tags), videos }
}

export function topEmoji(texts: string[]): Counted[] {
  const found: string[] = []
  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  for (const text of texts) {
    if (/\p{Extended_Pictographic}/u.test(text)) {
      for (const { segment } of segmenter.segment(text)) if (/\p{Extended_Pictographic}/u.test(segment)) found.push(segment)
    }
    // TikTok's own emotes are exported as "[laughcry]".
  }
  return countVariants(found)
}

function countVariants(values: string[]): Counted[] {
  const groups = new Map<string, { count: number; spellings: Map<string, number> }>()
  for (const value of values) {
    const key = value.toLocaleLowerCase()
    const group = groups.get(key) ?? { count: 0, spellings: new Map<string, number>() }
    group.count++
    group.spellings.set(value, (group.spellings.get(value) ?? 0) + 1)
    groups.set(key, group)
  }
  return [...groups.values()]
    .map(({ count, spellings }) => ({ count, label: [...spellings].sort((a, b) => b[1] - a[1])[0]![0] }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
}
