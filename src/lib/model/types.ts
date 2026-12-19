/** The normalised model every layer above the parser works with. */

export const CATEGORIES = [
  'watch', 'like', 'favorite', 'search', 'comment', 'share', 'repost',
  'following', 'follower', 'live', 'post', 'favoriteSound', 'favoriteHashtag', 'favoriteEffect',
] as const
export type Category = (typeof CATEGORIES)[number]

export interface ActivityRecord {
  /** Epoch milliseconds (UTC). `null` when the export gave no usable date: counted, never placed on a timeline. */
  t: number | null
  videoId?: string
  url?: string
  /** Handle without "@". Only set when the export itself names it, in a link or a field. */
  creator?: string
  /** Search term, comment, or the title and caption of a video. */
  text?: string
  /** How something was shared, as TikTok words it. */
  method?: string
}

/**
 * absent: the export has no such section, so nothing is known.
 * empty: the section is there and has no entries, which is a real zero.
 */
export type CategoryState = 'present' | 'empty' | 'absent'

export interface CategoryReport {
  state: CategoryState
  /** Entries in the file, before anything was dropped. */
  rawCount: number
  kept: number
  duplicates: number
  /** Kept, but without a usable date. */
  undated: number
  /** Entries that were not records at all. */
  malformed: number
  first: number | null
  last: number | null
}

export interface Profile {
  username?: string
}

export type ExportSchema = 'modern-json' | 'legacy-json' | 'other-json' | 'txt'

export interface Dataset {
  version: 1
  records: Record<Category, ActivityRecord[]>
  report: Record<Category, CategoryReport>
  profile: Profile
  /** TikTok's own lifetime counters, when the export has them. */
  lifetime: { watchedToEnd?: number; commented?: number; shared?: number }
  schemas: ExportSchema[]
  sources: string[]
  warnings: string[]
  /** Sensitive sections that were seen and deliberately not read. */
  untouched: string[]
  /** Generated demo data. Labelled everywhere it is shown, and never merged with an import. */
  isSample: boolean
}

/** What one entry is, for sentences that count them. */
export const CATEGORY_NOUN: Record<Category, string> = {
  watch: 'videos watched', like: 'likes', favorite: 'videos saved', search: 'searches', comment: 'comments', share: 'shares',
  repost: 'reposts', following: 'accounts followed', follower: 'followers', live: 'LIVEs watched', post: 'posts',
  favoriteSound: 'sounds saved', favoriteHashtag: 'hashtags saved', favoriteEffect: 'effects saved',
}

export const nounFor = (category: Category, n: number) =>
  n === 1 ? CATEGORY_NOUN[category].replace(/^searches/, 'search').replace(/^(\w+)s\b/, '$1') : CATEGORY_NOUN[category]

export const CATEGORY_LABEL: Record<Category, string> = {
  watch: 'Watch history', like: 'Likes', favorite: 'Favorite videos', search: 'Searches', comment: 'Comments',
  share: 'Shares', repost: 'Reposts', following: 'Following', follower: 'Followers', live: 'LIVEs watched',
  post: 'Your posts', favoriteSound: 'Favorite sounds', favoriteHashtag: 'Favorite hashtags',
  favoriteEffect: 'Favorite effects',
}
