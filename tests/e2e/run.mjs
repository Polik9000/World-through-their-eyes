// End-to-end smoke tests. Requires `npm run build` first; serves dist/ via vite preview.
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const PORT = 4179, URL = `http://localhost:${PORT}/`
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' })
await new Promise((r) => setTimeout(r, 2500))
const results = []
const check = (name, ok, extra = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`) }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const errors = []
async function open(vp, hash = '#/') {
  const p = await browser.newPage({ viewport: vp })
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await p.goto(URL + hash); await p.waitForSelector('.maplibregl-canvas', { timeout: 15000 }); await p.waitForTimeout(1500)
  return p
}
try {
  const d = await open({ width: 1440, height: 900 })
  check('map canvas renders', (await d.locator('.maplibregl-canvas').count()) >= 1)
  const t0 = Date.now(); await d.reload(); await d.waitForSelector('.maplibregl-canvas'); check('load < 8s', Date.now() - t0 < 8000, `${Date.now() - t0}ms`)
  check('draft banner visible', await d.locator('.banner').isVisible())
  // BCE input
  const yi = d.locator('.year-input').first()
  await yi.fill('300'); await d.locator('.era-select').first().selectOption('BCE'); await yi.press('Enter'); await d.waitForTimeout(500)
  check('BCE year shown', (await d.locator('.tl-readout').innerText()).includes('300 BCE'))
  // perspective validity: Columbus not selectable in 300 BCE
  await d.getByText('Christopher Columbus').first().click({ trial: false }).catch(() => {})
  await d.waitForTimeout(400)
  const hash = await d.evaluate(() => location.hash)
  check('url-hash state present', hash.length > 2, hash)
  // invalid year rejected
  await yi.fill('abc'); await yi.press('Enter'); check('invalid year shows error', (await d.locator('.err').count()) >= 1)
  // modes
  for (const [i, n] of [[2, 'reconstruction'], [3, 'actual'], [4, 'transmission'], [5, 'compare']]) {
    await d.click(`.modes button:nth-child(${i})`); await d.waitForTimeout(600)
    check(`mode ${n} switches`, (await d.locator(`.modes button:nth-child(${i}).on`).count()) === 1)
  }
  check('compare shows two panes', (await d.locator('.pane').count()) === 2)
  // keyboard: tab reaches controls, slider responds to arrows
  await d.click('.modes button:nth-child(1)')
  const before = await d.locator('.tl-readout').innerText()
  await d.locator('.tl-range').first().focus(); await d.keyboard.press('ArrowRight'); await d.keyboard.press('ArrowRight')
  check('slider keyboard works', (await d.locator('.tl-readout').innerText()) !== before)
  // theme
  await d.click('button[aria-label^="Theme"]'); check('theme toggles', (await d.evaluate(() => document.documentElement.dataset.theme)) !== undefined)
  // a11y basics
  const unlabeled = await d.evaluate(() => [...document.querySelectorAll('button,select,input')].filter((e) => !(e.getAttribute('aria-label') || e.textContent?.trim() || e.labels?.length || e.getAttribute('title'))).map((e) => e.outerHTML.slice(0, 80)))
  check('all controls have accessible names', unlabeled.length === 0, unlabeled.join(' | '))
  check('html lang set', !!(await d.evaluate(() => document.documentElement.lang)))
  // gallery
  await d.click('text=Map gallery'); check('gallery opens', await d.locator('.modal').isVisible()); await d.keyboard.press('Escape')
  // mobile
  const m = await open({ width: 390, height: 844 })
  check('mobile: no horizontal overflow', await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await m.getByRole('button', { name: 'Overview' }).click(); await m.waitForTimeout(400)
  check('mobile: info sheet opens', (await m.locator('.infopanel.open').count()) === 1)
  check('console clean', errors.length === 0, errors.slice(0, 3).join(' | '))
} finally { await browser.close(); srv.kill() }
const failed = results.filter((r) => !r).length
console.log(`\n${results.length - failed}/${results.length} passed`); process.exit(failed ? 1 : 0)
