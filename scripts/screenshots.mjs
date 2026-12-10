// Regenerates docs/screenshots/*.png from the built app (run `npm run build` first). Needs network for the Commons map images.
//   node scripts/screenshots.mjs
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const PORT = 4199, BASE = `http://localhost:${PORT}/`
const OUT = decodeURIComponent(new globalThis.URL('../docs/screenshots/', import.meta.url).pathname)
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' })
for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE)).ok) break } catch { /* wait */ } await new Promise((r) => setTimeout(r, 400)) }
const D = { w: 1440, h: 900 }, M = { w: 390, h: 844 }
const jobs = [
  { name: 'desktop-atlas', vp: D, hash: '#p=latin-europe&y=1491&m=known' },
  { name: 'mobile-atlas', vp: M, hash: '#p=latin-europe&y=1491&m=known' },
  { name: 'desktop-journey', vp: D, hash: '#p=marco-polo&y=1280&m=journey&j=marco-polo-1271-1295&jt=0.5' },
  { name: 'desktop-comparison', vp: D, hash: '#p=han-china&y=100&m=compare&b=rome&yb=100&lk=1&lay=side' },
  { name: 'desktop-map-viewer', vp: D, hash: '#wm=wm-tupaia&wa=tup-otaheite', wait: 14000 },
  { name: 'desktop-scenarios', vp: D, hash: '#sc=t~red-sea-merchant-mariner~70~unspecified~*~&scb=t~roman-reader-pliny~80~literate~*~', wait: 3500 },
  { name: 'mobile-scenarios', vp: M, hash: '#sc=t~red-sea-merchant-mariner~70~unspecified~*~', wait: 3500 },
  { name: 'desktop-transmission-chain', vp: D, hash: '#ch=tupaia-to-endeavour&chs=1', wait: 3000 },
  { name: 'mobile-transmission-chain', vp: M, hash: '#ch=megasthenes-to-strabo&chs=3', wait: 3000 },
  { name: 'desktop-evidence-inspection', vp: D, hash: '#p=greek&y=-300&m=known&f=palibothra', wait: 3500 },
]
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
for (const j of jobs) {
  const ctx = await b.newContext({ viewport: { width: j.vp.w, height: j.vp.h }, deviceScaleFactor: 1 })
  await ctx.addInitScript(() => localStorage.setItem('wtte-intro', '1'))
  const p = await ctx.newPage(); const errs = []
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()))
  await p.goto(BASE + j.hash); await p.waitForTimeout(j.wait ?? 3000)
  await p.screenshot({ path: `${OUT}${j.name}.png` })
  console.log(j.name, errs.length ? errs.slice(0, 2) : 'ok')
  await ctx.close()
}
await b.close(); srv.kill()
