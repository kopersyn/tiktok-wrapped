import { median } from './compute'

/** Five minutes without a new video ends a session. */
export const SESSION_GAP = 5 * 60_000

export interface Session { from: number; to: number; videos: number; estimatedMs: number }
export interface Watching {
  /** Always an estimate: TikTok exports when a video was opened and never for how long. */
  estimatedMs: number
  sessions: number
  longest: Session
  most: Session
  medianGapMs: number
}

/**
 * Takes the time until the next video as time spent on this one. Where the next video is over five minutes away, nobody
 * knows when the phone was put down, so that video counts for the typical gap. Leaving the app open reads the same as a
 * long video, and quick skips count in full, so this errs both ways. It is shown as "about".
 */
export function estimateWatching(times: number[]): Watching | null {
  if (times.length < 20) return null
  const gaps: number[] = []
  for (let i = 1; i < times.length; i++) {
    const gap = times[i]! - times[i - 1]!
    if (gap <= SESSION_GAP) gaps.push(gap)
  }
  if (gaps.length < 10) return null
  const typical = median(gaps)
  const sessions: Session[] = []
  let start = 0
  for (let i = 1; i <= times.length; i++) {
    if (i < times.length && times[i]! - times[i - 1]! <= SESSION_GAP) continue
    sessions.push({ from: times[start]!, to: times[i - 1]!, videos: i - start, estimatedMs: times[i - 1]! - times[start]! + typical })
    start = i
  }
  return {
    estimatedMs: sessions.reduce((total, s) => total + s.estimatedMs, 0),
    sessions: sessions.length,
    longest: sessions.reduce((a, b) => (b.estimatedMs > a.estimatedMs ? b : a)),
    most: sessions.reduce((a, b) => (b.videos > a.videos ? b : a)),
    medianGapMs: typical,
  }
}
