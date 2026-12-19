const MIN = Date.UTC(2014, 0, 1) // musical.ly, whose accounts became TikTok accounts, launched in 2014
const PLAIN = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s]+(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?\s*(?:UTC|GMT|Z)?$/i
const ZONED = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?[+-]\d{2}:?\d{2}$/

/**
 * TikTok writes "2026-03-01 21:04:09". The TXT export adds "UTC" and the JSON export leaves the zone out,
 * but they hold the same values, so a date without a zone is UTC and never the viewer's local time.
 * Epoch seconds and milliseconds are accepted too. Anything ambiguous or implausible gives null.
 */
export function parseTimestamp(value: unknown, now = Date.now()): number | null {
  const ms = read(value)
  // A day of slack covers clocks that are off.
  return ms !== null && ms >= MIN && ms <= now + 86_400_000 ? ms : null
}

function read(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? (value < 1e11 ? value * 1000 : value) : null
  if (typeof value !== 'string') return null
  const text = value.trim()
  if (/^\d{10}$/.test(text)) return Number(text) * 1000
  if (/^\d{13}$/.test(text)) return Number(text)
  const m = PLAIN.exec(text)
  if (m) {
    const [y, mo, d, h, mi, s] = m.slice(1).map((part) => Number(part ?? 0)) as [number, number, number, number, number, number]
    const ms = Date.UTC(y, mo - 1, d, h, mi, s)
    const back = new Date(ms)
    // Date.UTC rolls 2026-02-31 over into March. That is a malformed date, not a March one.
    const valid = back.getUTCMonth() === mo - 1 && back.getUTCDate() === d && h < 24 && mi < 60 && s < 60
    return valid ? ms : null
  }
  if (ZONED.test(text)) {
    const ms = Date.parse(text)
    return Number.isNaN(ms) ? null : ms
  }
  return null
}
