const VIDEO_ID = /\/(?:video|photo|v)\/(\d{15,21})/
const CREATOR = /tiktok\.com\/@([\w.\-]{1,40})/i

export const videoIdFrom = (url: string | undefined) => (url ? VIDEO_ID.exec(url)?.[1] : undefined)
export const creatorFrom = (url: string | undefined) => {
  const name = url ? CREATOR.exec(url)?.[1] : undefined
  return name ? name.toLowerCase() : undefined
}

const EARLIEST = Date.UTC(2014, 0, 1)

/**
 * The top 32 bits of a TikTok video ID hold its creation time in epoch seconds. TikTok does not document this,
 * so every number built on it is presented as derived. BigInt, because the IDs are beyond 2^53.
 */
export function videoCreatedAt(id: string | undefined): number | null {
  if (!id || !/^\d{15,21}$/.test(id)) return null
  const ms = Number(BigInt(id) >> 32n) * 1000
  return ms >= EARLIEST && ms <= Date.now() + 86_400_000 ? ms : null
}
