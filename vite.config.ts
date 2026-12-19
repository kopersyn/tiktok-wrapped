import tailwind from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

/**
 * The privacy promise, enforced by the browser: the built page may only talk to its own origin,
 * so imported data has nowhere to go even if a dependency misbehaved.
 */
const CSP = [
  "default-src 'self'",
  "connect-src 'self' data: blob:",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ')

const contentSecurityPolicy = (): Plugin => ({
  name: 'csp',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' },
  ],
})

/** Where the site will live, such as `/tiktok-wrapped/`. Relative paths, the default, work in any folder. */
const basePath = (value = '') => {
  const path = value.trim().replace(/^\/+|\/+$/g, '')
  return path ? `/${path}/` : './'
}

export default defineConfig({
  base: basePath(process.env.BASE_PATH),
  plugins: [react(), tailwind(), contentSecurityPolicy()],
  worker: { format: 'es' },
  test: { environment: 'node', include: ['tests/**/*.test.ts'], testTimeout: 30000 },
})
