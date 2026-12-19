import JSZip from 'jszip'
import { mkdirSync, writeFileSync } from 'node:fs'
import { generateExport } from '../src/fixtures/generate'

// Synthetic files for trying the import by hand. They land in ./fixtures, which git ignores.
mkdirSync('fixtures', { recursive: true })
const zip = async (name: string, data: unknown) => {
  const z = new JSZip()
  z.file('user_data_tiktok.json', typeof data === 'string' ? data : JSON.stringify(data))
  writeFileSync(`fixtures/${name}.zip`, await z.generateAsync({ type: 'uint8array', compression: 'DEFLATE' }))
}
const modern = generateExport()
await zip('modern', modern)
await zip('rich', generateExport({ rich: true, seed: 3 }))
await zip('short-range', generateExport({ from: '2026-11-20', to: '2026-12-05', videosPerDay: 40 }))
await zip('large', generateExport({ from: '2024-01-01', to: '2026-12-14', videosPerDay: 330, seed: 11 }))
await zip('broken', JSON.stringify(modern).slice(0, 90_000))
writeFileSync('fixtures/legacy.json', JSON.stringify(generateExport({ schema: 'legacy' })))
writeFileSync('fixtures/empty-history.json', JSON.stringify({ 'Your Activity': { 'Watch History': { VideoList: null }, Searches: { SearchList: [] } } }))
writeFileSync('fixtures/searches-only.json', JSON.stringify({ 'Your Activity': { Searches: modern['Your Activity']!.Searches } }))
writeFileSync('fixtures/not-tiktok.json', JSON.stringify([{ ms_played: 3000 }]))
