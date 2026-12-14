// Real UI crop (timeline) for the closing card. Usage: node capture-ui.mjs
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import fs from 'node:fs'
const REPO = process.env.REPO || process.cwd(), WORK = process.env.WORK || '/tmp/w'
const { chromium } = createRequire(REPO + '/package.json')('playwright')
const port = 4900 + Math.floor(Math.random() * 90)
const srv = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], { cwd: REPO, stdio: 'ignore' })
await new Promise(r => setTimeout(r, 3000))
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const LANG = process.argv[2] || 'cs'
const ctx = await b.newContext({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 })
await ctx.addInitScript(l => { localStorage.setItem('wtte-intro', '1'); localStorage.setItem('wtte-lang', l) }, LANG)
const p = await ctx.newPage(); await p.goto(`http://localhost:${port}/#p=rome&y=100&m=known`); await p.waitForTimeout(5000)
fs.mkdirSync(WORK + '/ui', { recursive: true })
await p.screenshot({ path: WORK + `/ui/timeline-${LANG}.png`, clip: { x: 0, y: 872, width: 540, height: 88 } })
await b.close(); srv.kill()
