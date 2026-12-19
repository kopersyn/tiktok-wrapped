import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const sources = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.(tsx?|css)$/.test(f)).map((f) => ({ file: f, text: readFileSync(join('src', f), 'utf8') }))
/** Pages a person can choose to open. Nothing is loaded from them. */
const LINKS = ['https://support.tiktok.com/', 'https://docs.github.com/', 'https://github.com/']

describe('privacy promises', () => {
  it('the app has no code that sends data', () => {
    for (const { file, text } of sources) expect(text, file).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|sendBeacon|new WebSocket|new EventSource|RTCPeerConnection|document\.cookie/)
  })
  it('other sites only appear as links, and links carry no referrer', () => {
    for (const { file, text } of sources) {
      if (file.includes('fixtures')) continue
      for (const [, url] of text.matchAll(/(?:href="|href=\{`|const HELP = ')(https?:\/\/[^"'`]+)/g)) expect(LINKS.some((l) => url!.startsWith(l)), `${file}: ${url}`).toBe(true)
      for (const [tag] of text.matchAll(/<a [^>]*target="_blank"[^>]*>/g)) expect(tag, file).toContain('noreferrer')
      expect(text, file).not.toMatch(/src="https?:|@import ['"]https?:|url\(['"]?https?:/)
    }
  })
  it('the built page is told to refuse connections to other sites', () => {
    const config = readFileSync('vite.config.ts', 'utf8')
    expect(config).toContain(`"default-src 'self'"`)
    expect(config).toContain(`"connect-src 'self' data: blob:"`)
    expect(config).toContain(`"script-src 'self'"`)
  })
})
