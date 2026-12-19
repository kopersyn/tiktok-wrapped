export const DAY = 86_400_000
const SLOT = 1_800_000

/**
 * Local wall-clock time as if it were UTC, so days and hours are plain integer arithmetic afterwards.
 * Offsets come from Intl, which knows every daylight saving change, and are cached per half hour:
 * asking Intl once per record would take seconds on a big export.
 */
export function makeLocal(timeZone: string): (t: number) => number {
  const format = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
  })
  const cache = new Map<number, number>()
  return (t) => {
    const slot = Math.floor(t / SLOT)
    let offset = cache.get(slot)
    if (offset === undefined) {
      const p: Record<string, number> = {}
      for (const part of format.formatToParts(slot * SLOT)) if (part.type !== 'literal') p[part.type] = Number(part.value)
      offset = Date.UTC(p.year!, p.month! - 1, p.day, p.hour, p.minute, p.second) - slot * SLOT
      cache.set(slot, offset)
    }
    return t + offset
  }
}

export const dayOf = (local: number) => Math.floor(local / DAY)
export const hourOf = (local: number) => Math.floor((local - dayOf(local) * DAY) / 3_600_000)
/** 0 is Monday. Day 0, 1 January 1970, was a Thursday. */
export const weekdayOf = (day: number) => (((day + 3) % 7) + 7) % 7
export const monthOf = (day: number) => { const d = new Date(day * DAY); return d.getUTCFullYear() * 12 + d.getUTCMonth() }
export const yearOf = (day: number) => new Date(day * DAY).getUTCFullYear()
export const dayFrom = (year: number, month: number, date: number) => Math.floor(Date.UTC(year, month, date) / DAY)
export const firstDayOfMonth = (month: number) => dayFrom(Math.floor(month / 12), month % 12, 1)
export const isoDay = (day: number) => new Date(day * DAY).toISOString().slice(0, 10)
export const dayFromIso = (iso: string) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / DAY)

export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const

export const browserZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
