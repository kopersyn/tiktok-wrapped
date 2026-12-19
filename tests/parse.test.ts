import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import { generateExport } from '../src/fixtures/generate'
import { importFiles, type InputFile } from '../src/lib/import/readFiles'
import { parseTxtRecords } from '../src/lib/parse/parseTxt'
import { parseTimestamp } from '../src/lib/parse/timestamp'
import { creatorFrom, videoCreatedAt, videoIdFrom } from '../src/lib/parse/video'

const file = (name: string, content: string | Uint8Array): InputFile => {
  const bytes = typeof content === 'string' ? new TextEncoder().encode(content) : content
  return { name, size: bytes.byteLength, bytes: async () => bytes.slice().buffer as ArrayBuffer }
}
const json = (data: unknown, name = 'user_data_tiktok.json') => file(name, JSON.stringify(data))
const zip = async (files: Record<string, string | Uint8Array>, name = 'TikTok_Data.zip') => {
  const z = new JSZip()
  for (const [path, content] of Object.entries(files)) z.file(path, content)
  return file(name, await z.generateAsync({ type: 'uint8array' }))
}
const watch = (...rows: unknown[]) => ({ 'Your Activity': { 'Watch History': { VideoList: rows } } })
const A = { Date: '2026-03-01 21:04:09', Link: 'https://www.tiktokv.com/share/video/7345678901234567890/' }

describe('timestamps', () => {
  it('reads a date without a zone as UTC', () => {
    expect(parseTimestamp('2026-03-01 21:04:09')).toBe(Date.UTC(2026, 2, 1, 21, 4, 9))
    expect(parseTimestamp('2026-03-01 21:04:09 UTC')).toBe(Date.UTC(2026, 2, 1, 21, 4, 9))
    expect(parseTimestamp('2026-03-01T21:04:09+02:00')).toBe(Date.UTC(2026, 2, 1, 19, 4, 9))
    expect(parseTimestamp(1772399049)).toBe(1772399049000)
  })
  it('refuses what it can’t be sure of', () => {
    for (const bad of ['', 'N/A', null, undefined, '2026-02-31 10:00:00', '03/04/2026', '1970-01-01 00:00:00', '2199-01-01 00:00:00', {}]) expect(parseTimestamp(bad)).toBeNull()
  })
})

describe('video links', () => {
  it('finds the ID, and a creator only when the link names one', () => {
    expect(videoIdFrom(A.Link)).toBe('7345678901234567890')
    expect(creatorFrom(A.Link)).toBeUndefined()
    expect(creatorFrom('https://www.tiktok.com/@Some.One/video/7345678901234567890')).toBe('some.one')
  })
  it('reads the creation time from an ID beyond 2^53', () => {
    const t = Date.UTC(2023, 5, 1, 12)
    expect(videoCreatedAt(((BigInt(t / 1000) << 32n) | 12345n).toString())).toBe(t)
    expect(videoCreatedAt('123')).toBeNull()
  })
})

describe('importing', () => {
  it('gives the same result for the modern and the legacy layout', async () => {
    const options = { from: '2026-01-01', to: '2026-02-01' }
    const modern = await importFiles([json(generateExport(options))])
    const legacy = await importFiles([json(generateExport({ ...options, schema: 'legacy' }))])
    expect(modern.records.watch.length).toBeGreaterThan(500)
    expect(legacy.records).toEqual(modern.records)
    expect(modern.schemas).toEqual(['modern-json'])
    expect(legacy.schemas).toEqual(['legacy-json'])
  })
  it('never lets sensitive data through', async () => {
    const dataset = await importFiles([json(generateExport({ to: '2026-01-10' }))])
    const all = JSON.stringify(dataset)
    for (const secret of ['not-read@example.com', '+10000000000', '01-Jan-2000', '192.0.2.1', 'private']) expect(all).not.toContain(secret)
    expect(dataset.untouched).toEqual(expect.arrayContaining(['Direct messages', 'Login history and IP addresses']))
    expect(dataset.profile).toEqual({ username: 'sample_account' })
  })
  it('opens a ZIP and ignores macOS leftovers', async () => {
    const dataset = await importFiles([await zip({ 'TikTok/user_data_tiktok.json': JSON.stringify(watch(A)), '__MACOSX/._user_data_tiktok.json': 'junk' })])
    expect(dataset.records.watch).toHaveLength(1)
  })
  it('opens a ZIP inside a ZIP, and a ZIP with the wrong extension', async () => {
    const inner = new Uint8Array(await (await zip({ 'user_data_tiktok.json': JSON.stringify(watch(A)) })).bytes())
    expect((await importFiles([await zip({ 'inner.zip': inner })])).records.watch).toHaveLength(1)
    expect((await importFiles([file('download', inner)])).records.watch).toHaveLength(1)
  })
  it('reads the TXT export', async () => {
    const dataset = await importFiles([await zip({
      'TikTok/Your Activity/Watch History.txt': `Date: 2026-03-01 21:04:09 UTC\nLink: ${A.Link}\n\nDate: 2026-03-01 21:05:00 UTC\nLink: ${A.Link}\n\n`,
      'TikTok/Comment/Comments.txt': 'Date: 2026-03-02 10:00:00 UTC\nComment: first line\n\nnote: still the comment\n\nDate: 2026-03-03 10:00:00 UTC\nComment: hi\n',
      'TikTok/Your Activity/Login History.txt': 'Date: 2026-03-01 21:04:09 UTC\nIP: 192.0.2.1\n',
      'TikTok/Likes and Favorites/Favorite Videos.txt': '',
    })])
    expect(dataset.schemas).toEqual(['txt'])
    expect(dataset.records.watch.map((r) => r.t)).toEqual([Date.UTC(2026, 2, 1, 21, 4, 9), Date.UTC(2026, 2, 1, 21, 5)])
    expect(dataset.records.comment[0]!.text).toBe('first line\nnote: still the comment')
    expect(dataset.report.favorite.state).toBe('empty')
    expect(dataset.untouched).toContain('Login history and IP addresses')
    expect(JSON.stringify(dataset)).not.toContain('192.0.2.1')
  })
  it('tells a missing section from an empty one', async () => {
    const { report } = await importFiles([json({ 'Your Activity': { 'Watch History': { VideoList: null }, Searches: { SearchList: [] } } })])
    expect(report.watch.state).toBe('empty')
    expect(report.search.state).toBe('empty')
    expect(report.like.state).toBe('absent')
  })
  it('drops exact repeats, keeps rewatches and counts broken entries', async () => {
    const { records, report } = await importFiles([json(watch(A, A, { ...A, Date: '2026-03-02 08:00:00' }, { ...A, Date: 'garbage' }, null, 'x', {}))])
    expect(records.watch).toHaveLength(3)
    expect(report.watch).toMatchObject({ rawCount: 7, kept: 3, duplicates: 1, undated: 1, malformed: 3 })
  })
  it('merges overlapping exports without counting twice', async () => {
    const B = { ...A, Date: '2026-04-01 08:00:00' }
    const { records } = await importFiles([json(watch(A, B), 'a.json'), json(watch(B, { ...A, Date: '2026-05-01 08:00:00' }), 'b.json')])
    expect(records.watch).toHaveLength(3)
  })
  it('handles comments directly under "Comment", and posts without keeping their signed links', async () => {
    const { records } = await importFiles([json({ Comment: { CommentsList: [{ date: '2026-03-01 10:00:00', comment: 'hey' }] }, Post: { Posts: { VideoList: [{ Date: '2026-03-01 10:00:00', Link: 'https://signed.example/?token=abc', Likes: '3' }] } } })])
    expect(records.comment).toHaveLength(1)
    expect(records.post).toHaveLength(1)
    expect(JSON.stringify(records.post)).not.toContain('token')
  })
  it('reads titles and creators when the export has them', async () => {
    const { records } = await importFiles([json(watch({ ...A, Link: 'https://www.tiktok.com/@someone/video/7345678901234567890', 'Post title': 'Hello', Caption: 'World #cats' }))])
    expect(records.watch[0]).toMatchObject({ creator: 'someone', text: 'Hello\nWorld #cats' })
  })
  it('explains what is wrong with a bad file', async () => {
    const title = async (...files: InputFile[]) => importFiles(files).then(() => 'worked', (e: Error) => e.message)
    expect(await title(file('a.zip', ''))).toBe('a.zip is empty')
    expect(await title(file('a.zip', 'not a zip'))).toContain('can’t be opened as a ZIP')
    expect(await title(file('a.zip', new Uint8Array([0x50, 0x4b, 3, 4, 9, 9])))).toContain('can’t be opened as a ZIP')
    expect(await title(file('user_data.json', '{"Activity": {"Vid'))).toContain('isn’t complete JSON')
    expect(await title(json([{ ms_played: 1 }], 'spotify.json'))).toContain('isn’t a TikTok data export')
    expect(await title(json({ Profile: { 'Profile Information': {} }, Activity: {} }))).toContain('no TikTok activity')
    expect(await title(file('photo.jpg', 'ÿØÿ'))).toContain('isn’t a ZIP, JSON or TXT file')
    expect(await title(await zip({ 'photo.jpg': 'x' }))).toContain('isn’t a TikTok data export')
    expect(await title(file('Historia.txt', 'Data: 2026-03-01 21:04:09 UTC\nLink: https://www.tiktokv.com/share/video/1/'))).toContain('can’t read')
  })
  it('keeps going when one of several files is bad', async () => {
    const dataset = await importFiles([json(watch(A)), file('b.json', '{')])
    expect(dataset.records.watch).toHaveLength(1)
    expect(dataset.warnings[0]).toContain('b.json')
  })
  it('keeps a comment with a colon whole', () => {
    expect(parseTxtRecords('Date: 2026-03-02 10:00:00 UTC\nComment: one\ntwo: three')).toEqual([{ Date: '2026-03-02 10:00:00 UTC', Comment: 'one\ntwo: three' }])
  })
})
