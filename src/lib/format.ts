import { DAY, MONTHS } from './stats/time'

const full = new Intl.NumberFormat('en-US')
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
export const num = (n: number) => full.format(Math.round(n))
export const short = (n: number) => (n < 10_000 ? num(n) : compact.format(n))
export const plural = (n: number, one: string, many = `${one}s`) => `${num(n)} ${Math.round(n) === 1 ? one : many}`
export const percent = (x: number) => (x > 0 && x < 0.01 ? 'under 1%' : `${Math.round(x * 100)}%`)

export const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`
export const clock = (localMs: number) => {
  const minutes = Math.floor((((localMs % DAY) + DAY) % DAY) / 60_000)
  const h = Math.floor(minutes / 60)
  return `${h % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}
export const dayLabel = (day: number, withYear = false) => {
  const d = new Date(day * DAY)
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}${withYear ? `, ${d.getUTCFullYear()}` : ''}`
}
export const monthLabel = (month: number, withYear = false) => `${MONTHS[month % 12]}${withYear ? ` ${Math.floor(month / 12)}` : ''}`
export const monthShort = (month: number) => MONTHS[month % 12]!.slice(0, 3)

export function duration(ms: number): string {
  const minutes = Math.round(ms / 60_000)
  if (minutes < 60) return plural(Math.max(1, minutes), 'minute')
  const h = Math.floor(minutes / 60), m = minutes % 60
  return m ? `${num(h)} h ${m} min` : plural(h, 'hour')
}
export const listOf = (items: string[]) => (items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)
