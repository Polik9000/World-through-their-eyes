// Deterministic frame capture of the real WTTE app (maplibre map) at 1080x1920. Usage: node capture.mjs <scene> [lang]
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import fs from 'node:fs'
const REPO = process.env.REPO || '/home/user/World-through-their-eyes'
const WORK = process.env.WORK || '/tmp/w'
const require = createRequire(REPO + '/package.json')
const { chromium } = require('playwright')
const tl = JSON.parse(fs.readFileSync(new URL('./timeline.json', import.meta.url)))
const [key, lang = 'cs'] = process.argv.slice(2)
const sc = tl.scenes[key]; const port = 4300 + Math.floor(Math.random() * 500)
const srv = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], { cwd: REPO, stdio: 'ignore' })
await new Promise(r => setTimeout(r, 3000))
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const ctx = await b.newContext({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 })
await ctx.addInitScript(l => { localStorage.setItem('wtte-intro', '1'); localStorage.setItem('wtte-lang', l) }, lang)
const p = await ctx.newPage(); await p.goto(`http://localhost:${port}/` + sc.hash); await p.waitForTimeout(3500)
if (sc.detail) { const d = p.locator('button:has-text("Detail"), button:has-text("Detail")').first(); if (await d.count()) await d.click() }
await p.waitForFunction(() => window.__maps && window.__maps.length, null, { timeout: 30000 }); await p.waitForTimeout(2500)
await p.addStyleTag({ content: `body *{visibility:hidden} .map,.map *{visibility:visible} .map{position:fixed!important;left:0;top:0;width:540px!important;height:960px!important;z-index:99999} .maplibregl-ctrl,.maplibregl-ctrl-bottom-right{display:none!important}` })
await p.evaluate(() => window.__maps.at(-1).resize()); await p.waitForTimeout(800)
const ease = x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2
const camAt = t => { const k = sc.kf; if (t <= k[0][0]) return k[0].slice(1); for (let i = 0; i < k.length - 1; i++) if (t <= k[i + 1][0]) { const a = k[i], c = k[i + 1], u = ease((t - a[0]) / (c[0] - a[0])); return [1, 2, 3].map(j => a[j] + (c[j] - a[j]) * u) } return k.at(-1).slice(1) }
const out = `${WORK}/fr/${lang}/${key}`; fs.mkdirSync(out, { recursive: true })
const f0 = Math.round(sc.from * tl.fps), f1 = Math.round(sc.to * tl.fps); let prev = '', prevFile = ''
for (let f = f0; f <= f1; f++) {
  const [lo, la, z] = camAt(f / tl.fps), sig = [lo, la, z].map(v => v.toFixed(4)).join(), file = `${out}/${String(f).padStart(5, '0')}.png`
  if (sig === prev) { fs.copyFileSync(prevFile, file); continue }
  await p.evaluate(([c, z]) => new Promise(r => { const m = window.__maps.at(-1); const to = setTimeout(r, 4000); m.once('idle', () => { clearTimeout(to); r() }); m.jumpTo({ center: c, zoom: z }); m.triggerRepaint() }), [[lo, la], z])
  await p.screenshot({ path: file, clip: { x: 0, y: 0, width: 540, height: 960 } }); prev = sig; prevFile = file
}
console.log(key, lang, 'frames', f1 - f0 + 1)
await ctx.close(); await b.close(); srv.kill()
