import type { Category } from '../model/types'

/** "Favorite Videos", "favourite_videos" and "FavoriteVideos" are one key. */
export const keyOf = (key: string) => key.toLowerCase().replace(/favourite/g, 'favorite').replace(/[^\p{L}\p{N}]/gu, '')

/**
 * Sections are found by name at any depth instead of by a fixed path, because TikTok has moved them between
 * releases ("Activity" > "Video Browsing History" became "Your Activity" > "Watch History").
 */
export const SECTIONS: Record<Category, string[]> = {
  watch: ['watchhistory', 'videobrowsinghistory', 'browsinghistory', 'videowatchhistory'],
  like: ['likelist', 'likes', 'likedvideos'],
  favorite: ['favoritevideos', 'favoritevideo'],
  search: ['searches', 'searchhistory'],
  comment: ['comments', 'commentslist'],
  share: ['sharehistory'],
  repost: ['reposts', 'repost'],
  following: ['following', 'followinglist'],
  follower: ['follower', 'followers', 'followerlist'],
  live: ['watchlivehistory'],
  post: ['posts', 'videos'],
  favoriteSound: ['favoritesounds'],
  favoriteHashtag: ['favoritehashtags'],
  favoriteEffect: ['favoriteeffects'],
}

export const SECTION_TO_CATEGORY = new Map<string, Category>(
  Object.entries(SECTIONS).flatMap(([category, names]) => names.map((name) => [name, category as Category] as const)),
)

/** Read nothing below these. The label is what people see in the import report. */
export const SENSITIVE: Record<string, string> = {
  directmessage: 'Direct messages', directmessages: 'Direct messages', chathistory: 'Direct messages',
  groupchat: 'Direct messages',
  takochathistory: 'AI chat history', loginhistory: 'Login history and IP addresses',
  status: 'Device and advertising IDs', mostrecentlocationdata: 'Location', locationreview: 'Location reviews',
  locationreviews: 'Location reviews',
  adsanddata: 'Ads data', adinterests: 'Ads data', offtiktokactivity: 'Ads data',
  tiktokshop: 'Shop orders and addresses', tiktokshopping: 'Shop orders and addresses',
  autofill: 'Autofill details', incomeandwallet: 'Wallet and transactions', incomewallet: 'Wallet and transactions',
  transactionhistory: 'Wallet and transactions', purchases: 'Purchases', purchasehistory: 'Purchases',
  blocklist: 'Block list', block: 'Block list',
}

export const FIELDS = {
  date: ['date', 'datetime', 'time', 'timestamp', 'watchtime', 'createtime'],
  link: ['link', 'url', 'videolink', 'videolandingpagelink', 'originalpostlandingpagelink', 'effectlink'],
  term: ['searchterm', 'query', 'term', 'keyword'],
  comment: ['comment', 'commentcontent', 'content', 'text'],
  title: ['title', 'posttitle'],
  caption: ['caption', 'description', 'desc'],
  user: ['username', 'user'],
  creator: ['author', 'creator', 'authorname', 'creatorusername', 'authorusername'],
  method: ['method'],
} as const
