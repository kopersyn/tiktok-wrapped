import { mulberry } from '../lib/random'

/**
 * Made-up exports in TikTok's own file format, for tests and the sample mode. They go through the same parser as a real
 * file. Nothing here is ever merged into an import.
 */
export interface FixtureOptions {
  seed?: number
  from?: string
  to?: string
  videosPerDay?: number
  schema?: 'modern' | 'legacy'
  /** Links with a creator's name, and captions. Most real exports have neither. */
  rich?: boolean
}

type Row = Record<string, string>

const CREATORS = ['sample.kitchen', 'sample.trails', 'sample.ceramics', 'sample.cats', 'sample.synths', 'sample.gardens', 'sample.maths', 'sample.bikes', 'sample.thrift', 'sample.films']
const TAGS = ['cooking', 'hiking', 'ceramics', 'catsoftiktok', 'synth', 'gardening', 'learnontiktok', 'cycling', 'thrifted', 'filmtok']
const SEARCHES = ['pasta recipes', 'how to fix a bike chain', 'ceramics for beginners', 'lisbon food', 'cat zoomies', 'film photography', 'synth patches', 'balcony garden', 'capsule wardrobe', 'sourdough', 'trail shoes', 'why do cats knead']
const COMMENTS = ['this is so good 😭', 'need the recipe', '😭😭😭', 'the cat at the end', 'wait what', 'saving this for later 🔥', 'how is this free', 'ok this one got me 😭']
const METHODS = ['chat_head', 'copy_link', 'whatsapp', 'chat_head', 'chat_head']

const HOURS = [5, 3.4, 1.6, 0.6, 0.2, 0.2, 0.6, 1.8, 2.2, 1.6, 1.4, 1.8, 3, 2.6, 1.8, 1.8, 2.2, 3, 3.8, 4.6, 5.6, 7, 8.6, 7.4]
const WEEK = [0.9, 0.8, 0.85, 0.9, 1.05, 1.35, 1.6]
const SEASON = [1.1, 0.9, 0.8, 0.75, 0.8, 1, 1.3, 1.25, 0.9, 1, 1.55, 1.4]

export function generateExport(options: FixtureOptions = {}) {
  const { seed = 7, from = '2026-01-01', to = '2026-12-14', videosPerDay = 78, schema = 'modern', rich = false } = options
  const random = mulberry(seed)
  const pick = <T,>(items: readonly T[]) => items[Math.floor(random() * items.length)]!
  // Squaring favours the front of a list, which makes clear winners.
  const skewed = <T,>(items: readonly T[]) => items[Math.floor(random() ** 2 * items.length)]!
  const weighted = (weights: number[]) => {
    let at = random() * weights.reduce((a, b) => a + b)
    return weights.findIndex((w) => (at -= w) < 0)
  }
  const stamp = (ms: number) => new Date(ms).toISOString().slice(0, 19).replace('T', ' ')
  const idFor = (created: number) => ((BigInt(Math.floor(created / 1000)) << 32n) | BigInt(Math.floor(random() * 2 ** 32))).toString()
  const link = (id: string, topic: number) => rich ? `https://www.tiktok.com/@${CREATORS[topic]}/video/${id}/` : `https://www.tiktokv.com/share/video/${id}/`

  const watch: Row[] = [], like: Row[] = [], favorite: Row[] = [], search: Row[] = [], comment: Row[] = [], share: Row[] = [], following: Row[] = [], follower: Row[] = []
  const start = Date.parse(`${from}T00:00:00Z`), end = Date.parse(`${to}T00:00:00Z`)
  const comfort = idFor(Date.UTC(2021, 4, 9))
  for (let day = start; day <= end; day += 86_400_000) {
    const date = new Date(day)
    if (random() < 0.03) continue
    const binge = random() < 0.012 ? 4 : 1
    let left = Math.round(videosPerDay * WEEK[(date.getUTCDay() + 6) % 7]! * SEASON[date.getUTCMonth()]! * (0.5 + random()) * binge)
    while (left > 0) {
      let t = day + weighted(HOURS) * 3_600_000 + Math.floor(random() * 3_600_000)
      const inSession = Math.min(left, 3 + Math.floor(random() ** 2 * 60 * binge))
      left -= inSession
      for (let i = 0; i < inSession; i++) {
        t += 3000 + Math.floor(-Math.log(1 - random() * 0.999) * 22_000)
        const topic = CREATORS.indexOf(skewed(CREATORS))
        const id = random() < 0.0006 ? comfort : idFor(t - Math.floor(-Math.log(1 - random() * 0.9999) * 9 * 86_400_000) - 60_000)
        const row: Row = { Date: stamp(t), Link: link(id, topic) }
        if (rich) row.Title = `sample clip #${TAGS[topic]} #fyp`
        watch.push(row)
        if (random() < 0.055) like.push({ date: stamp(t + 4000), link: link(id, topic) })
        if (random() < 0.011) favorite.push({ Date: stamp(t + 6000), Link: link(id, topic) })
        if (random() < 0.006) comment.push({ date: stamp(t + 9000), comment: pick(COMMENTS), photo: 'N/A', url: '' })
        if (random() < 0.008) share.push({ Date: stamp(t + 9000), SharedContent: 'video', Link: link(id, topic), Method: pick(METHODS) })
      }
    }
    if (random() < 0.7) search.push({ Date: stamp(day + weighted(HOURS) * 3_600_000 + Math.floor(random() * 3_600_000)), SearchTerm: skewed(SEARCHES) })
    if (random() < 0.12) following.push({ Date: stamp(day + 60_000_000), UserName: `sample_${following.length}` })
    if (random() < 0.06) follower.push({ Date: stamp(day + 50_000_000), UserName: `sample_fan_${follower.length}` })
  }
  // TikTok lists the newest entry first.
  for (const list of [watch, like, favorite, search, comment, share, following, follower]) list.reverse()

  const profile = { ProfileMap: { userName: 'sample_account', emailAddress: 'not-read@example.com', telephoneNumber: '+10000000000', birthDate: '01-Jan-2000' } }
  if (schema === 'legacy') {
    return {
      Activity: {
        'Video Browsing History': { VideoList: watch },
        'Like List': { ItemFavoriteList: like },
        'Favorite Videos': { FavoriteVideoList: favorite },
        'Search History': { SearchList: search },
        'Share History': { ShareHistoryList: share },
        'Following List': { Following: following },
        'Follower List': { FansList: follower },
        'Login History': { LoginHistoryList: [{ Date: stamp(start), IP: '192.0.2.1' }] },
      },
      Comment: { Comments: { CommentsList: comment } },
      'Direct Messages': { 'Chat History': { ChatHistory: { 'Chat History with sample:': [{ Date: stamp(start), From: 'sample', Content: 'private' }] } } },
      Profile: { 'Profile Information': profile },
      Video: { Videos: { VideoList: null } },
    }
  }
  return {
    'Profile And Settings': { 'Profile Info': profile, Following: { Following: following }, Follower: { FansList: follower }, 'Block List': { BlockList: null } },
    'Your Activity': {
      'Watch History': { VideoList: watch },
      Searches: { SearchList: search },
      'Share History': { ShareHistoryList: share },
      'Login History': { LoginHistoryList: [{ Date: stamp(start), IP: '192.0.2.1' }] },
    },
    'Likes and Favorites': {
      'Like List': { ItemFavoriteList: like },
      'Favorite Videos': { FavoriteVideoList: favorite },
      'Favorite Sounds': { FavoriteSoundList: null },
    },
    Comment: { Comments: { CommentsList: comment } },
    'Direct Message': { 'Direct Messages': { ChatHistory: { 'Chat History with sample:': [{ Date: stamp(start), From: 'sample', Content: 'private' }] } } },
    Post: { Posts: { VideoList: null } },
  }
}
